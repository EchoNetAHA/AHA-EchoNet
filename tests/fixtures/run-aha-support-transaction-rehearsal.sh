#!/usr/bin/env bash
set -euo pipefail
# Only the ephemeral GitHub Actions service container is supported.
: "${PG_CONTAINER:?disposable PostgreSQL container required}"
sql(){ docker exec -i "$PG_CONTAINER" psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 -Atq "$@"; }
expect(){ local want="$1" query="$2" actual; actual="$(sql -c "$query")"; [[ "$actual" == "$want" ]] || { echo "FAIL expected $want got $actual"; exit 1; }; }
call(){ sql -c "SELECT synthetic_support.apply('test-a','fixture-a',$1,$2,'$3');"; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
sql < tests/fixtures/aha-anonymous-support-transaction-rehearsal.sql
expect applied "SELECT synthetic_support.apply('test-a','fixture-a',true,0,'op-first')"
expect retry "SELECT synthetic_support.apply('test-a','fixture-a',true,0,'op-first')"
expect conflict "SELECT synthetic_support.apply('test-a','fixture-a',false,0,'op-first')"
expect stale "SELECT synthetic_support.apply('test-a','fixture-a',true,0,'op-stale')"
echo 'PASS initial support, retry, conflict, stale revision'

# Real concurrent sessions; a held row lock ensures the second transition waits.
# Verify blocking explicitly using pg_stat_activity before releasing the first lock.
# First transaction sleeps briefly after applying its transition.
sql >"$tmp/first" <<'SQL' &
SET application_name='synthetic-first';
BEGIN;
SELECT synthetic_support.apply('test-a','fixture-a',false,1,'op-racefirst');
SELECT pg_sleep(3);
COMMIT;
SQL
first=$!
ready=0
for attempt in $(seq 1 100); do
 if [[ "$(sql -c "SELECT count(*) FROM pg_stat_activity WHERE application_name='synthetic-first' AND wait_event='PgSleep'")" == 1 ]]; then ready=1; break; fi
 sleep 0.02
done
[[ "$ready" == 1 ]]
sql >"$tmp/second" <<'SQL' &
SET application_name='synthetic-second';
SELECT synthetic_support.apply('test-a','fixture-a',true,1,'op-racesecond');
SQL
second=$!
blocked=0
for attempt in $(seq 1 100); do
 if [[ "$(sql -c "SELECT count(*) FROM pg_stat_activity WHERE application_name='synthetic-second' AND wait_event_type='Lock'")" == 1 ]]; then blocked=1; break; fi
 sleep 0.02
done
wait "$first"; wait "$second"
[[ "$blocked" == 1 ]]
[[ "$(head -n1 "$tmp/first")" == applied ]]
[[ "$(cat "$tmp/second")" == stale ]]
expect 'f|2' "SELECT active,revision FROM synthetic_support.state WHERE proposal='test-a' AND marker='fixture-a'"
expect retry "SELECT synthetic_support.apply('test-a','fixture-a',true,0,'op-first')"
expect 'f|2' "SELECT active,revision FROM synthetic_support.state WHERE proposal='test-a' AND marker='fixture-a'"
echo 'PASS concurrent lock observed; delayed retry cannot reinstate withdrawn support'

# Two independent proposals and two markers must be counted independently.
expect applied "SELECT synthetic_support.apply('test-b','fixture-a',true,0,'op-other')"
expect applied "SELECT synthetic_support.apply('test-a','fixture-b',true,0,'op-other')"
expect '1|1' "SELECT count(*) FILTER(WHERE proposal='test-a' AND active),count(*) FILTER(WHERE proposal='test-b' AND active) FROM synthetic_support.state"
expect invalid "SELECT synthetic_support.apply('test-a','fixture-a',true,-1,'op-invalid')"
# Rollback both state and dedupe entry together.
sql <<'SQL'
BEGIN;
SELECT synthetic_support.apply('test-a','fixture-a',true,2,'op-rollback');
ROLLBACK;
SQL
expect 'f|2' "SELECT active,revision FROM synthetic_support.state WHERE proposal='test-a' AND marker='fixture-a'"
expect 0 "SELECT count(*) FROM synthetic_support.operation WHERE operation_id='op-rollback'"
expect applied "SELECT synthetic_support.apply('test-a','fixture-a',true,2,'op-rollback')"
expect 't|3' "SELECT active,revision FROM synthetic_support.state WHERE proposal='test-a' AND marker='fixture-a'"
echo 'PASS proposal isolation, invalid command, atomic rollback and retry'
sql -c 'DROP SCHEMA synthetic_support CASCADE'
expect t "SELECT to_regnamespace('synthetic_support') IS NULL"
echo 'PASS disposable rehearsal removed; no hosted database used'
