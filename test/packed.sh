#!/usr/bin/env bash
# Bundle a consumer outside the checkout so package self-resolution cannot mask missing files.
set -euo pipefail
app="$(mktemp -d)"
trap 'rm -rf "$app"' EXIT
npm pack --pack-destination "$app"
cp test/fixture.tsx example/contacts.{tsx,css} "$app"
(
  cd "$app"
  npm init -y >/dev/null
  npm install --ignore-scripts --strict-peer-deps ./*.tgz react@"$REACT" react-dom@"$REACT" \
    @mantine/{core,dates,hooks}@"$MANTINE" @rjsf/{core,utils,mantine,validator-ajv8}@"$RJSF" ajv-errors@3
  node -e "require('node:assert').equal(typeof require('@cerebruminc/mantine-schema-form').MantineSchemaForm, 'function')"
)
npx esbuild "$app/fixture.tsx" --bundle --jsx=automatic --outfile=.fixture/app.js
npx esbuild "$app/contacts.tsx" --bundle --jsx=automatic --outfile=.fixture/contacts.js
npx playwright test
