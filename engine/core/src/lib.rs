//! cs-core's library: the renderer, which builds for every platform, and the browser's entry point (WebAssembly).
pub mod render;
pub mod physics;
#[cfg(target_arch = "wasm32")]
pub mod web;
