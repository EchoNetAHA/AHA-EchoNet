#!/usr/bin/env bash
set -euo pipefail
readonly branch='refs/heads/test/aha-blind-20261204'
readonly marker='.github/aha-blind-approved-20261204.txt'
[[ "${GITHUB_REPOSITORY:-}" == 'EchoNetAHA/AHA-EchoNet' &&
   "${GITHUB_REF:-}" == "$branch" &&
   "${GITHUB_EVENT_NAME:-}" == 'push' &&
   "${GITHUB_RUN_ATTEMPT:-}" == '1' ]] || { echo 'Unexpected repository, branch, event, or rerun.' >&2; exit 1; }
[[ "${AHA_BEFORE_SHA:-}" =~ ^[0-9a-f]{40}$ &&
   ! "${AHA_BEFORE_SHA}" =~ ^0+$ ]] || { echo 'A previous branch commit is required.' >&2; exit 1; }
git cat-file -e "$AHA_BEFORE_SHA^{commit}"
if git cat-file -e "$AHA_BEFORE_SHA:$marker" 2>/dev/null; then
  echo 'This pilot was already armed; repeat blocked.' >&2
  exit 1
fi
git merge-base --is-ancestor "$AHA_BEFORE_SHA" HEAD
[[ -f "$marker" && "$(cat "$marker")" == 'RUN_AHA_PAIRED_BLIND_60' ]] || { echo 'Explicit single-use marker missing.' >&2; exit 1; }
