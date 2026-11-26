// On a laptop with two graphics chips (NVIDIA Optimus, AMD's switchable graphics), Windows runs a program on the power-saving one unless
// the program says otherwise: these two exported values are how every game says it, read by NVIDIA's and AMD's drivers when cs-core.exe
// starts (src/main.rs defines them). (2026-11-26: the release "lagging so hard" on an RTX 4060 laptop)
fn main() {
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") && std::env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc") {
        println!("cargo:rustc-link-arg-bin=cs-core=/EXPORT:NvOptimusEnablement");
        println!("cargo:rustc-link-arg-bin=cs-core=/EXPORT:AmdPowerXpressRequestHighPerformance");
    }
}
