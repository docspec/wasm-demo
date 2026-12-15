#!/bin/sh
# Builds the docspec-wasm browser package from a pinned DocSpec tag into src/wasm (not committed).
set -eu
TAG=v2.0.0-rc.4

cd "$(dirname "$0")/.."
out=$PWD/src/wasm
[ "$(cat "$out/.tag" 2>/dev/null)" = "$TAG" ] && exit 0

src=node_modules/.cache/docspec-$TAG
[ -d "$src" ] || git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$TAG" \
  https://github.com/docspec/docspec.git "$src"
wasm-pack build --release --target web --out-dir "$out" "$src/crates/docspec-wasm"
echo "$TAG" > "$out/.tag"
