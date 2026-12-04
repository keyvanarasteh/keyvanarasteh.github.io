#!/bin/sh
# Static checks shared by the pull request check and the publish workflow.
set -eu
node --check assets/app.js
node --check assets/analytics.js
for file in index.html 404.html privacy/index.html about/index.html projects/index.html teaching/index.html \
  assets/style.css assets/keyvan-avatar.jpg assets/og.png; do
  test -s "$file" || { echo "missing: $file" >&2; exit 1; }
done
for font in $(grep -o 'fonts/[a-z-]*\.woff2' assets/style.css); do
  test -s "assets/$font" || { echo "missing: assets/$font" >&2; exit 1; }
done
# Pages must not call a third party before the visitor chooses.
if grep -rnE 'fonts\.(googleapis|gstatic)\.com' assets/style.css ./*.html about projects teaching privacy; then
  echo "remote fonts are not allowed" >&2; exit 1
fi
