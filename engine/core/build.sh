#!/usr/bin/env bash
# Builds the native core (cs-core.exe). With NVIDIA's DLSS SDK, the Vulkan headers and libclang in engine/.hosts it builds DLSS in
# and puts NVIDIA's DLL beside the program; without them it builds without DLSS.
#   fetch them:  git clone --depth 1 --branch v310.9.1 https://github.com/NVIDIA/DLSS.git engine/.hosts/dlss-sdk-310.9.1
#                git clone --depth 1 https://github.com/KhronosGroup/Vulkan-Headers.git engine/.hosts/vulkan-headers
#                python -m pip install --target engine/.hosts/libclang-18.1.1 libclang==18.1.1
# The build output goes to %USERPROFILE%/.cargo/target-cs-core: V8's build needs it on the same drive as Cargo's crate cache.
set -eu
cd "$(dirname "$0")"
hosts="$(cd ../.hosts 2>/dev/null && (pwd -W 2>/dev/null || pwd))"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$HOME/.cargo/target-cs-core}"
features=""
if [ -d "$hosts/dlss-sdk-310.9.1/lib" ] && [ -d "$hosts/vulkan-headers/include/vulkan" ] && [ -f "$hosts/libclang-18.1.1/clang/native/libclang.dll" ]; then
  export DLSS_SDK="$hosts/dlss-sdk-310.9.1" VULKAN_SDK="$hosts/vulkan-headers" LIBCLANG_PATH="$hosts/libclang-18.1.1/clang/native"
  features="--features dlss"
fi
cargo build --release $features
if [ -n "$features" ]; then
  # Super Resolution and Ray Reconstruction are one DLL each
  cp -f "$DLSS_SDK/lib/Windows_x86_64/rel/nvngx_dlss.dll" "$DLSS_SDK/lib/Windows_x86_64/rel/nvngx_dlssd.dll" "$CARGO_TARGET_DIR/release/"
  echo "built with DLSS ($(basename "$DLSS_SDK")); nvngx_dlss.dll and nvngx_dlssd.dll copied beside cs-core.exe"
else
  echo "built without DLSS (the SDKs are not in engine/.hosts)"
fi
