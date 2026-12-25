#!/usr/bin/env bash
# Check the commits that rebase merging will put on master, including release PRs.
set -euo pipefail

header='^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^()[:space:]]+\))?!?: [^[:space:]]'
commits=$(git log --format='%h %s' "${1:--1}")
result=0
while read -r sha subject; do
  if [[ ! $subject =~ $header ]]; then
    printf '%s needs a Conventional Commit header, e.g. "fix: keep focus on the input"\n' "$sha" >&2
    result=1
  fi
done <<< "$commits"
exit "$result"
