-- SYNTHETIC REHEARSAL ONLY. Run with psql -v ON_ERROR_STOP=1 in a disposable
-- local Supabase-compatible database. Not a migration. Never run in production.
-- The fixture bytes are placeholders, NOT proof of real encryption.
BEGIN;
CREATE SCHEMA aha_vault_rehearsal;
REVOKE ALL ON SCHEMA aha_vault_rehearsal FROM PUBLIC, anon, authenticated, service_role;
CREATE TABLE aha_vault_rehearsal.backup (
  owner_id uuid PRIMARY KEY,
  format_version smallint NOT NULL CHECK (format_version = 1),
  envelope bytea NOT NULL CHECK (octet_length(envelope) = 4096)
);
REVOKE ALL ON aha_vault_rehearsal.backup FROM PUBLIC, anon, authenticated, service_role;
ALTER TABLE aha_vault_rehearsal.backup ENABLE ROW LEVEL SECURITY;
ALTER TABLE aha_vault_rehearsal.backup FORCE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA aha_vault_rehearsal TO authenticated;
GRANT SELECT, INSERT, DELETE ON aha_vault_rehearsal.backup TO authenticated;
-- Deliberately no UPDATE, no server-side key, no service-role grant.
CREATE POLICY own_read ON aha_vault_rehearsal.backup FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) AND (SELECT auth.jwt()->>'is_anonymous') = 'false');
CREATE POLICY own_insert ON aha_vault_rehearsal.backup FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()) AND (SELECT auth.jwt()->>'is_anonymous') = 'false');
CREATE POLICY own_delete ON aha_vault_rehearsal.backup FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()) AND (SELECT auth.jwt()->>'is_anonymous') = 'false');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false}',true);
INSERT INTO aha_vault_rehearsal.backup VALUES
  ('11111111-1111-4111-8111-111111111111',1,decode(repeat('ab',4096),'hex'));
DO $test$ BEGIN
  IF (SELECT count(*) FROM aha_vault_rehearsal.backup) <> 1 THEN RAISE EXCEPTION 'own read failed'; END IF;
  BEGIN
    INSERT INTO aha_vault_rehearsal.backup VALUES ('22222222-2222-4222-8222-222222222222',1,decode(repeat('ab',4096),'hex'));
    RAISE EXCEPTION 'foreign insert allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    INSERT INTO aha_vault_rehearsal.backup VALUES ('11111111-1111-4111-8111-111111111111',1,decode(repeat('ab',4096),'hex'));
    RAISE EXCEPTION 'duplicate allowed';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  BEGIN
    UPDATE aha_vault_rehearsal.backup SET envelope=decode(repeat('cd',4096),'hex');
    RAISE EXCEPTION 'update allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $test$;

SELECT set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false}',true);
DO $test$ DECLARE affected integer; BEGIN
  IF (SELECT count(*) FROM aha_vault_rehearsal.backup) <> 0 THEN RAISE EXCEPTION 'cross-account read'; END IF;
  DELETE FROM aha_vault_rehearsal.backup WHERE owner_id='11111111-1111-4111-8111-111111111111';
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>0 THEN RAISE EXCEPTION 'cross-account deletion'; END IF;
  BEGIN
    INSERT INTO aha_vault_rehearsal.backup VALUES ('22222222-2222-4222-8222-222222222222',1,decode('ab','hex'));
    RAISE EXCEPTION 'wrong size accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
  BEGIN
    INSERT INTO aha_vault_rehearsal.backup VALUES ('22222222-2222-4222-8222-222222222222',2,decode(repeat('ab',4096),'hex'));
    RAISE EXCEPTION 'wrong version accepted';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $test$;
INSERT INTO aha_vault_rehearsal.backup VALUES ('22222222-2222-4222-8222-222222222222',1,decode(repeat('cd',4096),'hex'));
DO $test$ BEGIN
  IF (SELECT count(*) FROM aha_vault_rehearsal.backup) <> 1 THEN RAISE EXCEPTION 'second account read failed'; END IF;
END $test$;

SELECT set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":true}',true);
DO $test$ BEGIN
  IF (SELECT count(*) FROM aha_vault_rehearsal.backup) <> 0 THEN RAISE EXCEPTION 'anonymous authenticated read'; END IF;
  BEGIN
    INSERT INTO aha_vault_rehearsal.backup VALUES ('22222222-2222-4222-8222-222222222222',1,decode(repeat('ab',4096),'hex'));
    RAISE EXCEPTION 'anonymous authenticated insert';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $test$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $test$ BEGIN
  BEGIN
    PERFORM count(*) FROM aha_vault_rehearsal.backup;
    RAISE EXCEPTION 'anon read allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $test$;
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","is_anonymous":false}',true);
DO $test$ DECLARE affected integer; BEGIN
  DELETE FROM aha_vault_rehearsal.backup WHERE owner_id='11111111-1111-4111-8111-111111111111';
  GET DIAGNOSTICS affected=ROW_COUNT;
  IF affected<>1 THEN RAISE EXCEPTION 'own delete failed'; END IF;
  IF (SELECT count(*) FROM aha_vault_rehearsal.backup)<>0 THEN RAISE EXCEPTION 'own deletion not verified'; END IF;
END $test$;
RESET ROLE;
SELECT 'synthetic rehearsal assertions completed; rolling back' AS result;
ROLLBACK;
