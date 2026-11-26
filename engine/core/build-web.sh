#!/usr/bin/env bash
# Builds the core for the browser: WebAssembly plus wasm-bindgen's JavaScript glue.
#   pkg/          the whole core (renderer and physics; served at /engine/core/pkg/, the proofs' and the hosts' pages)
#   pkg-physics/  the physics alone, without the renderer (src/web_physics.rs): what the game loads (js/physworld.js)
# Needs: rustup target add wasm32-unknown-unknown; cargo install wasm-bindgen-cli --version 0.2.130 (it must match Cargo.lock).
#   build-web.sh physics   builds only pkg-physics
set -eu
cd "$(dirname "$0")"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$HOME/.cargo/target-cs-core}"
out="$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/cscore.wasm"
if [ "${1:-}" != "physics" ]; then
  cargo build --lib --release --target wasm32-unknown-unknown
  wasm-bindgen --target web --no-typescript --out-dir pkg "$out"
  ls -la pkg
fi
# (its own target folder: the two builds' features differ, and sharing one rebuilt everything each time)
# for size (it is downloaded with the game): optimised for size, whole-program, one unit, no debug info or names
CARGO_PROFILE_RELEASE_OPT_LEVEL=s CARGO_PROFILE_RELEASE_LTO=fat CARGO_PROFILE_RELEASE_CODEGEN_UNITS=1 CARGO_PROFILE_RELEASE_DEBUG=0 CARGO_PROFILE_RELEASE_PANIC=abort CARGO_TARGET_DIR="$CARGO_TARGET_DIR-physics" cargo build --lib --release --target wasm32-unknown-unknown --no-default-features
wasm-bindgen --target web --no-typescript --out-dir pkg-physics --out-name physics --remove-name-section --remove-producers-section "$CARGO_TARGET_DIR-physics/wasm32-unknown-unknown/release/cscore.wasm"
ls -la pkg-physics
