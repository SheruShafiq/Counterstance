#!/usr/bin/env bash
# Builds the core for the browser: WebAssembly plus wasm-bindgen's JavaScript glue, into engine/core/pkg (served at /core/pkg/).
# Needs: rustup target add wasm32-unknown-unknown; cargo install wasm-bindgen-cli --version 0.2.130 (it must match Cargo.lock).
set -eu
cd "$(dirname "$0")"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$HOME/.cargo/target-cs-core}"
cargo build --lib --release --target wasm32-unknown-unknown
wasm-bindgen --target web --no-typescript --out-dir pkg "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/cs_core.wasm"
ls -la pkg
