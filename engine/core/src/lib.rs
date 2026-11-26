//! cs-core's library: the renderer, which builds for every platform, the physics, and the browser's entry points (WebAssembly).
//! Without the `render` feature it is the physics alone (the browser game's physics: build-web.sh's pkg-physics).
#[cfg(feature = "render")]
pub mod render;
pub mod physics;
#[cfg(all(target_arch = "wasm32", feature = "render"))]
pub mod web;
#[cfg(target_arch = "wasm32")]
pub mod web_physics;
