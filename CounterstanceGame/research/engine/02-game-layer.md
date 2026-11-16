# 02 - Game layer, hot reload, deterministic replay

Research date: 2026-11-16. Web only; nothing installed or built.
Marks: CONFIRMED = a primary source was read (URL given). UNCONFIRMED = secondary source, search snippet, or my own reasoning.
Caveat on method: pages were read through a fetch tool that summarises. Where a surprising claim matters, the proof (section 6) re-checks it on the real binary.

---------------------------------------------------------------------------------------------------
## 1. Embedding options (C++ host, Windows x64)

### 1.1 QuickJS-NG (the maintained fork of Bellard's QuickJS)

- CONFIRMED: MIT licence; fork created because the original "went dormant". https://github.com/quickjs-ng/quickjs
- CONFIRMED: actively released. Header on master reads version 0.18.0 and the release page lists v0.18.0 on 01 Nov (year not printed on the page; assets are 2026), v0.17.0 18 Sep, v0.16.2 20 Aug, v0.16.0 31 Jul. About one release every 1-2 months. https://github.com/quickjs-ng/quickjs/releases , https://raw.githubusercontent.com/quickjs-ng/quickjs/master/quickjs.h
- CONFIRMED: CMake build; MSVC is a supported compiler; "Windows is first-class"; every PR tested in 50+ configurations incl. sanitizers; test262 on every change. https://quickjs-ng.github.io/quickjs/diff
- CONFIRMED: interpreter only, no JIT. NG added opcode fusion, inline caches, faster parsing. https://quickjs-ng.github.io/quickjs/diff
- CONFIRMED: size. Bellard's page: "hello world" is 367 KiB of x86 code; full instance life cycle under 300 microseconds. https://bellard.org/quickjs/
- CONFIRMED: ES2025 incl. modules, async generators; passes nearly all of test262. https://bellard.org/quickjs/
- CONFIRMED: GC = reference counting + cycle removal. Bellard's page says this "reduces memory usage and gives deterministic behavior". Embedder controls: `JS_SetGCThreshold`, `JS_GetGCThreshold`, `JS_RunGC(rt)` (run a cycle collection on demand), `JS_SetMemoryLimit`, `JS_SetMaxStackSize`, `JS_SetInterruptHandler` (gets the context since 0.18), `JS_ComputeMemoryUsage`. So you can call `JS_RunGC` at a chosen point each frame and set the threshold high so it never fires mid-tick. https://raw.githubusercontent.com/quickjs-ng/quickjs/master/quickjs.h
- CONFIRMED: native boundary. External ArrayBuffers are supported: `JS_NewArrayBuffer(ctx, buf, len, max_len, realloc_func, opaque, is_shared)`; with `realloc_func` NULL the memory is not managed by QuickJS at all. That means host-owned arrays (positions, health, cooldowns) can be seen from JS with no copy. Also `JS_NewCFunction2/3`, `JS_NewCClosure`, and cheap typed C protos (`JS_CFUNC_f_f`, `JS_CFUNC_f_f_f`). https://raw.githubusercontent.com/quickjs-ng/quickjs/master/quickjs.h
- CONFIRMED: bytecode can be precompiled and loaded (`JS_WriteObject` / `JS_ReadObject` + `JS_EvalFunction`), but the header warns the bytecode reader is for trusted input only. https://raw.githubusercontent.com/quickjs-ng/quickjs/master/quickjs.h
- CONFIRMED: NG added V8-style stack-trace API: `Error.captureStackTrace`, `Error.prepareStackTrace`, `Error.stackTraceLimit`. That is the hook for source-map-translated stack traces. Also WeakRef and FinalizationRegistry (ban these in game code). https://quickjs-ng.github.io/quickjs/diff
- CONFIRMED: debugger. Upstream QuickJS has no debugger. A VS Code debugger exists but needs koush's fork of the original QuickJS (TCP, VS Code Debug Adapter protocol); for NG an open pull request #1421 "Add Debugging Interface" (step, breakpoints, call stack, locals) existed; merge status NOT checked. puerts' own README says QuickJS has no debugging while V8 and Node do. https://github.com/koush/vscode-quickjs-debug , https://github.com/quickjs-ng/quickjs/pull/1421 (seen via search result only), https://github.com/Tencent/puerts
- CONFIRMED (community benchmark, read): speed. Octane-style suite (Richards, DeltaBlue, Crypto, RayTrace, EarleyBoyer, RegExp, Splay, NavierStokes), score higher is better. Windows row: V8 44521, Node 38960, JavaScriptCore 43208, Hermes 976, QuickJS 589, QuickJS-NG 511, Duktape 369. So V8 JIT is about 75-90x faster than QuickJS(-NG) on Windows, 35-70x on Ubuntu/Mac arm64. Hardware not stated; no jitless V8 row. https://dev.to/ahaoboy/js-engine-benchmark-2025-7-8-163b
- CONFIRMED (secondary, search snippet of Bellard's bench page, which now returns 404): on older bench-v8 numbers V8 JIT is about 38x (Richards) to 86x (DeltaBlue) faster than QuickJS, while V8 `--jitless` is roughly level with QuickJS (Richards 1036 vs 777, DeltaBlue 1143 vs 761). So QuickJS is a "good interpreter", not a slow engine; the cost is not having a JIT. https://bellard.org/quickjs/bench.html (unreachable at fetch time)
- CONFIRMED: Bellard says his 2026-06-04 release is 42% faster than the previous release on bench-v8 (https://bellard.org/quickjs/). QuickJS-NG v0.16.0 changelog lists mixed int/float arithmetic and fast-array reads inlined in the interpreter, a register-based regex engine port, an arena allocator, mimalloc in release builds (https://github.com/quickjs-ng/quickjs/releases). NG's own score was slightly below Bellard's QuickJS on Windows in the table above, so test both.
- UNCONFIRMED (my estimate, to be measured): a typed-array-heavy tick runs 30-100x slower than C++ in QuickJS. Budget: about 2-3 ms per tick buys roughly 100-150k simple operations, i.e. a few hundred entities at a few hundred operations each. Heavy per-entity work (collision, IK, steering over many neighbours) must stay in C++.
- UNCONFIRMED: no shipped commercial game on QuickJS was found. (QuickJS is used inside puerts as the light backend; Figma and Shopify use it in sandboxes.)

### 1.2 V8

- CONFIRMED: build path is `gn` + `ninja v8_monolith`, static library, ICU data file next to the exe, `-DV8_COMPRESS_POINTERS -DV8_ENABLE_SANDBOX` must match the build flags. Hello-world doc last tested on V8 13.1; doc notes the sample "might segfault during startup" as of Nov 2024. The page has no Windows steps. https://v8.dev/docs/embed
- CONFIRMED (forum, not Google): MSVC cl.exe is not tested upstream any more; community says use clang-cl; a clang-cl-built V8 lib can link into MSVC code, but V8 uses Chromium's libc++, which clashes with the Windows STL (unsolved in the thread). No V8 team member answered. https://groups.google.com/g/v8-users/c/5mWdq6ebhLo (Oct 2024). Other threads: "use_custom_libcxx=false" is best-effort and little tested; builds with it failed for several users (https://groups.google.com/g/v8-users/c/aVnVmDKkt8Q, via search results).
- CONFIRMED: a maintained prebuilt exists as a community repo: kassane/libv8 (MIT) builds `v8_monolith.lib` zips for Windows x64 and arm64 with a weekly bot that bumps to the newest V8 tag (patches described as "V8 14.9-specific"). The Windows jobs are allowed to fail without failing the workflow, the README does not name the compiler/libc++, and its Releases list was empty when fetched. Treat as a starting point, not a supported product. https://github.com/kassane/libv8
- CONFIRMED: other routes to prebuilt V8 exist inside products (puerts ships V8/QuickJS/Node backends with NuGet/Unity packages such as `Puerts.V8.Complete`: https://github.com/Tencent/puerts). I did not verify their V8 versions or whether the C++ headers are usable standalone. (ClearScript, Javet, rusty_v8 also ship V8 builds; not read.)
- UNCONFIRMED: binary size. Forum posts report anything from tens of MB (stripped, size-optimised) to hundreds of MB (`v8_monolith.lib` with debug info; one says nearly 1 GB). Stripped, a V8 DLL/exe contribution is typically 15-30 MB. No clean current primary number was found.
- CONFIRMED: debugger. V8 Inspector speaks the Chrome DevTools Protocol; embedder passes JSON messages to `session->dispatchProtocolMessage` and implements `sendResponse` / `sendNotification`. The page does not explain how to connect VS Code or Chrome (you add a WebSocket server yourself). https://v8.dev/docs/inspector
- CONFIRMED: GC. Minor GC (Scavenger) is parallel; major GC marks concurrently and sweeps concurrently; the main-thread pause is the marking-finalise step. V8 also posts idle-time GC tasks the embedder may run in spare time (page example: ~16.6 ms frame). No pause numbers are given by V8. https://v8.dev/blog/trash-talk . You cannot turn GC off; you bound it by allocating little. Flags seen in the flag file: `concurrent_marking` (default true), `parallel_scavenge` (true), `gc_interval` ("garbage collect after <n> allocations"), `expose_gc`, `max_semi_space_size`, `min_semi_space_size`, `single_threaded` (only seen as an implication target). Their effect on pause length was not measured. https://raw.githubusercontent.com/v8/v8/main/src/flags/flag-definitions.h
- CONFIRMED: `--jitless` flag exists ("Disable runtime allocation of executable memory") and so does `concurrent_recompilation` (optimise hot functions on a background thread). https://raw.githubusercontent.com/v8/v8/main/src/flags/flag-definitions.h (first 100k chars only)
- UNCONFIRMED (search snippet of a V8 design doc, not opened): native calls. V8 "Fast API calls" avoid argument boxing and are ~30-40% faster than a normal API callback in micro-benchmarks, with limits: no JS-heap allocation, no re-entry into JS, and for zero-argument functions the normal call is faster. Absolute ns per call: not found for V8 or QuickJS. Design rule that holds for every engine: fewer than a couple of hundred boundary crossings per tick; entity data crosses as shared typed-array views (zero calls), events cross as one packed buffer per tick.
- Shipped uses: Chrome/Node/Deno (not games). Cocos Creator's native runtime uses V8 for JS bindings (https://docs.cocos.com/creator/manual/en/advanced-topics/jsb-optimizations.html, CONFIRMED docs, no named shipped title read). puerts for Unreal/Unity (Tencent) offers V8 backend; no named shipped game found in my search (UNCONFIRMED).

### 1.3 JavaScriptCore (Safari/Bun engine)

- CONFIRMED (weak): no official standalone Windows embedding path. Search results are 2009-era WebKit mailing-list threads; the CMake has a Windows port (`PlatformWin.cmake`), and a third-party Rust crate says it uses pre-built "bun-webkit" static binaries on Windows. I would not choose this: building WebKit's JSC on Windows is a project in itself. https://webkit.googlesource.com/WebKit/+/9bca742407c2a68c4aeeb12e7ff744f8ec653b91/Source/JavaScriptCore/PlatformWin.cmake , https://lib.rs/crates/otter-jsc-sys
- UNCONFIRMED: "Bun (JSC) is 8.77x slower than native on a libsodium wasm test" - irrelevant to JS speed; skip.

### 1.4 Hermes

- CONFIRMED: MIT; optional baseline JIT; designed around ahead-of-time bytecode (memory-mapped); embedding API is JSI (C++); Static Hermes (typed) "in development and not ready for use" per README; build wants Clang, Windows steps are in a separate doc not read. Hades GC named, not described. Debugger not mentioned in README. https://github.com/facebook/hermes
- Verdict: built for React Native. Little reason to pick it over QuickJS-NG for a C++ game host. UNCONFIRMED whether it builds cleanly standalone on Windows today.

### 1.5 Luau (Roblox's Lua dialect)

- CONFIRMED: very tuned interpreter, "noticeably faster than Lua 5.x"; core loop and builtins about 16 KB on x64; optional JIT for x64/arm64 for functions the embedder marks; incremental GC that "never stops the world for a full heap traversal", paced by a PID controller, with per-frame collection requests so GC work can be moved out of script execution; native 3-float vector type; debugging via bytecode patching so breakpoints cost almost nothing; sandboxed by default. https://luau.org/performance , https://luau.org/
- CONFIRMED: gradual type system and an analysis tool chain (linter, type checker). It is Luau typing, not TypeScript. https://luau.org/
- CONFIRMED: MIT; open-sourced by Roblox in Nov 2021 (runtime, compiler, type checker, linter). https://luau.org/2021/11/03/luau-goes-open-source.html (via search)
- UNCONFIRMED: other games using it: one secondary source names Alan Wake 2, Farming Simulator 2025, Second Life, Warframe. Roblox is CONFIRMED (it is theirs).
- Agent angle: models know Lua well, Luau typed syntax less; TypeScriptToLua (TSTL) can emit Lua from TypeScript, but I did not verify its Luau target (UNCONFIRMED).

### 1.6 LuaJIT

- CONFIRMED: upstream status page says older branches get fixes but no new features; old git master is pinned to v2.0; follow versioned branches. https://luajit.org/status.html . The OpenResty fork (2.1) is the one distros package; Debian shows a "2.1-20260620" upstream tag. (via search; https://tracker.debian.org/pkg/luajit)
- Verdict: fastest dynamic option when the JIT is on, but Lua 5.1 only, a single-maintainer-shaped project, and a tracing JIT adds timing jitter. Not recommended.

### 1.7 C# / .NET (hostfxr or NativeAOT)

- CONFIRMED: GC latency control exists. `GCSettings.LatencyMode`: `SustainedLowLatency` suppresses foreground gen-2 collections (only gen0/1 and background gen2), "larger heap, more fragmentation"; `LowLatency` is for short periods only. https://learn.microsoft.com/en-us/dotnet/standard/garbage-collection/latency . (`GC.TryStartNoGCRegion` exists; not read in this pass.)
- CONFIRMED (weak): native -> managed calls are cheap with function pointers and `[UnmanagedCallersOnly]` (no delegate, no marshalling): https://devblogs.microsoft.com/dotnet/?p=29567 . UNCONFIRMED: nanosecond figures.
- UNCONFIRMED (my knowledge): hot reload via collectible `AssemblyLoadContext` or `dotnet watch` MetadataUpdater works but leaks if any reference survives. Runtime ~ tens of MB (trimmable). Debugger: full (VS, Rider, VS Code). Used by Unity (Mono), Godot, Stride, MonoGame.
- Agent angle: C# is a strong agent language, strict types; but the old prototype is JavaScript so it is a port, not a copy.

### 1.8 AngelScript

- CONFIRMED: Hazelight's UnrealEngine-Angelscript is real and shipped: "It Takes Two" and "Split Fiction" were built with most gameplay in AngelScript; one page says Split Fiction has over 1.7 million lines in 16,000+ script files. Also listed: The Talos Principle 2, THE FINALS, Archons. https://angelscript.hazelight.se/ , https://angelscript.hazelight.se/project/resources/ (via search). Hot reload: anecdotal ("near instantaneous" compile + hot reload).
- UNCONFIRMED: standalone embedding cost; language is C++-like, statically typed, ref-counted; agents know it much less than TypeScript. Not a fit unless the state-heavy design is wanted.

### 1.9 WebAssembly (wasmtime) with AssemblyScript / Rust

- CONFIRMED: determinism guide. Wasm is deterministic except: NaN bit patterns (enable `cranelift_nan_canonicalization`), relaxed SIMD (disable or `relaxed_simd_deterministic`), `memory.grow`/`table.grow` can fail non-deterministically (reserve max memory up front), epoch interruption (use fuel instead), and non-deterministic host imports (give it none). https://docs.wasmtime.dev/examples-deterministic-wasm-execution.html
- CONFIRMED: speed vs native. 2026 benchmark (libsodium compiled to wasm): Wasmtime 46 about 2.4x slower than native baseline (1.46x with `wide_arithmetic`); Wasmer 1.3-2.1x; V8's wasm 7.95x. https://00f.net/2026/06/23/webassembly-runtimes-2026/ . Different test than game logic; use as rough only.
- CONFIRMED (forum): wasmtime host calls via the C API were reported ~2 microseconds per import call in one 2025 thread, vs ~10 ns claimed for the Rust API; unresolved (https://bytecodealliance.github.io/zulip-archive/stream/206238-general/topic/High.20Overhead.20for.20Wasm.20Import.20Call.20Despite.20AOT.20Compilation.html, via search).
- Strengths for THIS project (my reasoning, UNCONFIRMED): whole game state lives in one linear memory = snapshot, rollback and state hash are a memcpy and a hash; no host GC; deterministic maths if compiled in. Weaknesses: AssemblyScript is a niche TypeScript-lookalike that is not TypeScript; Rust is slow to compile for 1-second reload; debugging is DWARF-based and poorer; agents write far less AS than TS.

### 1.10 C++ DLL / live patching (Live++, hscpp, hand-rolled DLL swap)

- CONFIRMED: Live++ patches machine code in the running exe, works with MSVC, Clang, LLD, debug and optimised builds, 30-day trial, paid after; used by 100+ companies incl. id, Epic, Remedy, Ubisoft, Valve, Riot. The page does not state limits or price. https://liveplusplus.tech/ . Epic's Live Coding is "significantly faster and more flexible" than the older Hot Reload. https://dev.epicgames.com/documentation/en-us/unreal-engine/using-live-coding-to-recompile-unreal-engine-applications-at-runtime
- CONFIRMED (secondary): two ways to keep state across reloads: serialise/deserialise, or keep the memory and reload code; the second limits changing data layout between versions. https://fooqux.com/article/5301 (Madrigal Games, via search). Casey Muratori says doing this in C++ "is a whole engineering project" (https://hero.handmade.network/forums/code-discussion/t/132/p/765, via search).
- Verdict for this project: C++ gameplay means memory corruption is possible, rebuild time is the C++ link/compile time (seconds to tens of seconds), and agents get no sandbox. Contradicts goal of "cannot corrupt memory". Keep for the engine core only.

### 1.11 Comparison (one line each; ratings are mine, UNCONFIRMED unless cited above)

| Option | Speed for gameplay | GC pause control | Debugger | Size | Embed/build | Fit |
|---|---|---|---|---|---|---|
| QuickJS-NG | interpreter; enough for hundreds of entities if hot data is in host arrays | refcount + explicit `JS_RunGC`; very predictable | needs patch/fork (PR open) | ~0.4-1 MB | easiest (CMake, MSVC) | strong |
| V8 | JIT, ~35-90x faster than QuickJS on an Octane-style suite (1.1) | concurrent, cannot disable; jitter from JIT threads | best (CDP) | 15-30 MB stripped (UNCONF.) | hard on Windows (clang-cl, libc++ clash); community prebuilts | strong but heavy |
| JSC | JIT | concurrent | n/a | n/a | no supported Windows path | no |
| Hermes | interpreter + optional JIT | Hades (concurrent) | CDP in RN (not confirmed) | small | RN-centric | no |
| Luau | fast interpreter | incremental, steppable per frame | good, cheap breakpoints | small | easy | good, not TS |
| LuaJIT | very fast | incremental | weak | tiny | easy | no (maintenance) |
| .NET | JIT, fast | generational + modes | best | 30-70 MB | moderate (hostfxr) | good alt |
| AngelScript | fast-ish | refcount | ok | small | moderate | niche |
| wasmtime | 1.5-2.5x native | none (no GC in module) | weak | ~10-20 MB (UNCONF.) | moderate | interesting for determinism |
| DLL / Live++ | native | n/a | native | n/a | easy | wrong risk profile |


## 2. TypeScript toolchain for an embedded runtime

### 2.1 Compile and bundle

- CONFIRMED: esbuild strips types, does NOT type-check ("run `tsc -noEmit` alongside it"). Reads only a few tsconfig fields (`target`, `useDefineForClassFields`, `experimentalDecorators`, `verbatimModuleSyntax`, `paths`, `strict`...). Compiles each file alone, so `isolatedModules` should be on. Enums, namespaces, const enums, `satisfies` are converted. `declaration` (.d.ts emit) is not supported. https://esbuild.github.io/content-types/#typescript
- CONFIRMED: esbuild homepage benchmark: bundling 10 copies of three.js with minify + source maps: esbuild 0.39 s, Parcel 2 14.91 s, Rollup+Terser 34.10 s, webpack 5 41.21 s. A game layer of tens of thousands of lines is far smaller, so expect tens of ms (UNCONFIRMED for our size - measure in the proof). https://esbuild.github.io/
- CONFIRMED: esbuild has a long-running `context()` with `rebuild()` and `watch()`; rebuilds reuse cached file contents and parsed ASTs. Watch uses polling and a configurable delay (`--watch-delay`). The CLI has no rebuild API; Go and JS APIs have. https://esbuild.github.io/api/#rebuild . The host can start `esbuild --watch` as a child process (or a tiny Node/Go wrapper) and reload when the output bundle file changes.
- UNCONFIRMED: swc (Rust) and Node's own type stripping are the alternatives. For ANY stripper to work, use only "erasable" TypeScript (no `enum`, no `namespace`, no parameter properties); TS 5.8's `--erasableSyntaxOnly` enforces this (not opened this pass).
- Output must match what the engine understands: target ES2022 for QuickJS-NG (ES2025 supported) or V8; bundle to ONE script file (no module loader needed), source map beside it.

### 2.2 Type-check as a separate step

- CONFIRMED: TypeScript 7.0 (the native Go port) shipped 2026-07-08; TS 7.1 beta 2026-10-20. Install is `npm install -D typescript` and the command is `tsc` (the old `tsgo` / `@typescript/native-preview` name was for previews). Claims: "10x faster", builds 8-12x; vscode 125.7 s -> 10.6 s; sentry 139.8 -> 15.7; bluesky 24.3 -> 2.8; playwright 12.8 -> 1.47; tldraw 11.2 -> 1.46 s. Parallel flags `--checkers` (default 4), `--builders`, `--singleThreaded`. `--watch` rebuilt. https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- CONFIRMED: TS 7.0 "does not ship with an API"; a new API is expected in 7.1. Hard errors now for `target: es5`, `downlevelIteration`, `module: amd/umd/system/none`, `moduleResolution: node/classic`; `baseUrl` unsupported; `strict` on by default. (Page does not say whether declaration emit/`--noEmit`/`--incremental` changed; `--noEmit` is the normal check-only use and is assumed to work: UNCONFIRMED, test in the proof.) https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- Practical loop for agents: esbuild (about tens of ms) rebuilds and hot-reloads on every save; `tsc --noEmit` runs separately (a second or two for a small project on TS 7) and reports errors to the agent; the game never waits on the type-checker. UNCONFIRMED timing for a small project.

### 2.3 Source maps and readable stack traces

- CONFIRMED: QuickJS-NG implements V8-style `Error.captureStackTrace`, `Error.prepareStackTrace` and `Error.stackTraceLimit`, so the host can install a `prepareStackTrace` that maps `bundle.js:LINE:COL` to `ts file:line` through the esbuild source map. https://quickjs-ng.github.io/quickjs/diff
- UNCONFIRMED: no library is needed in C++ - decoding Source Map v3 VLQ is ~100 lines (an agent can write it) or decode in JS at the same hook (the `source-map` npm package, or a tiny decoder). Do the mapping lazily when an error is logged, not each frame.
- CONFIRMED: V8 side - Inspector/DevTools can load source maps if you give the DevTools a sourceMappingURL; V8's `Error.prepareStackTrace` exists (Node's `--enable-source-maps` is the reference implementation). Not read in detail (UNCONFIRMED).

### 2.4 Typed bindings: make the real C++ API visible to agents

There is no standard "C++ to .d.ts" tool. Three working patterns exist:

1. Declare once, generate both sides.
   - CONFIRMED: Emscripten embind builds the program with an instrumented copy and runs it in Node to write a `.d.ts`: `emcc -lembind file.cpp --emit-tsd interface.d.ts`; `emscripten::val` becomes `any`, pointers become `T | null` unless `nonnull<>`. https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html
   - CONFIRMED: napi-rs (Rust) emits `index.d.ts` from `#[napi]` attributes in the build, with overrides (`ts_type`, `ts_arg_type`) for odd cases; wasm-bindgen emits a `.d.ts` by default; `tsify` fills in custom structs. https://napi.rs/docs/concepts/types-overwrite , https://docs.rs/tsify
2. puerts: its README lists TypeScript declaration generation for host types (which source types it covers - C#, C++, UE - is not stated). https://github.com/Tencent/puerts (CONFIRMED listing, details UNCONFIRMED)
3. Hand-write the `.d.ts`: CONFIRMED that Cocos Creator's SWIG tutorial does exactly this for custom modules ("Add a `my-module.d.ts`... make TS compiler know our binding class"); generated C++ glue is auto, TS declarations are not. https://docs.cocos.com/creator/4.0/manual/en/advanced-topics/jsb/swig/tutorial/ . This is the failure mode to avoid: two things that drift.

Recommendation (my reasoning, UNCONFIRMED): make the engine's script API a small reflected registry. One C++ table (name, args, return, doc string, "pure"/"effectful" flag) is the single source of truth, and a build step writes (a) the QuickJS glue and (b) `engine.d.ts`. A startup check (`engine --emit-dts`) is also a test: the committed `engine.d.ts` must equal the one the binary emits, so a stale file fails CI. Bulk data (entity arrays) is exposed as typed-array "views" with a generated `Components` type so agents see field names and units. Keep the API under ~150 functions so the .d.ts fits in an agent's context in one read.

---------------------------------------------------------------------------------------------------
## 3. Hot reload done well

### 3.1 What the sources say

- CONFIRMED (C++ DLL swap, Exile): the platform exe owns memory and passes a `void*` state to the reloaded DLL each call. What breaks: globals/statics/heap owned by the DLL vanish on unload; threads must be stopped and restarted; stored function pointers and `.rodata` string addresses move; a changed struct size corrupts old data; C++ virtual functions on persistent objects do not work. The author gave up data-layout changes during a reload. https://thenumb.at/Hot-Reloading-in-Exile
- CONFIRMED (Lua, Defold): reload re-executes the file in the live environment; `init()` is NOT re-run; a module that returns a local table is not refreshed for code that already holds a reference to the old table; there is an `on_reload()` hook for re-setup. https://defold.com/manuals/hot-reload/
- CONFIRMED (JS, React Fast Refresh): state survives for function components/hooks; it is reset for class components and for modules that also export non-components; if an edited file is imported from outside the refreshable tree it falls back to a full reload; there is an explicit `// @refresh reset` escape hatch. Lesson: state that lives in closures/classes created by old code is what does not survive. https://reactnative.dev/docs/fast-refresh
- CONFIRMED (secondary): two ways to keep state across a reload: serialise it and read it back, or keep the memory and swap the code; keeping memory limits schema evolution. https://fooqux.com/article/5301 (via search)
- CONFIRMED: Live++ and Unreal Live Coding patch machine code in place (no state loss, but C++ layout limits apply). https://liveplusplus.tech/

### 3.2 The pattern that fits this project (my design, UNCONFIRMED as a whole; each part is backed above)

1. All authoritative game state lives OUTSIDE the script closures: in host-owned typed arrays (hot numeric data) plus one plain JSON-able root object for cold data. No class instances with methods, no closures holding state, no generators/async as flow control. Flow is explicit state machines: `{ state: "windup", t: 12 }` so it can be saved, hashed and resumed.
2. Code = functions called by name from the host every tick: `tick(world, inputs, dt)`. Reload = evaluate the new bundle and swap the entry points; the world is untouched. This is Exile's model with JS instead of a DLL, and none of Exile's pitfalls (no addresses, no layouts to move).
3. Fallback when a change affects data shape: serialise the world (host side), tear down the JS runtime, create a new one, run the bundle, load the world through a version-aware `migrate()`. CONFIRMED that a QuickJS runtime life cycle is under 300 microseconds for a tiny script (https://bellard.org/quickjs/); the real cost is parsing the bundle; precompiled bytecode (`JS_WriteObject`, CONFIRMED in quickjs.h) removes most of it. Measure in the proof.
4. A reload ends the current recording segment and starts a new one with a state snapshot as its first frame (section 4.5). So a reload never silently corrupts a recording.
5. Tunables are data, not code: the live-tuning file is JSON/TOML read by the host; changes apply next tick without any reload at all. Code reload is the rarer path.
6. A `@refresh reset` style escape: a hotkey that reloads code AND restores the encounter's start snapshot - the sure way to get a clean test of a change.

### 3.3 Pitfalls to design out

- Module-level `let` or `const` tables built at load time (Defold's stale-table problem). Rule: no module-level mutable state; derived tables are recomputed on load.
- Timers/promises/`setTimeout`: they hold old closures. Ban them in game code; the engine offers `schedule(tick, event_id)` with plain-data events.
- Event subscriptions registered once in `init()`: if `init()` does not re-run, the new handlers are not hooked up. Use an idempotent `registerAll()` run on every reload (Defold's `on_reload` idea).
- A reload during a replay: refuse it (an exact replay needs the recorded bundle).

---------------------------------------------------------------------------------------------------
## 4. Deterministic record and replay

### 4.1 What it requires (checklist with sources)

| Requirement | Source / status |
|---|---|
| Fixed timestep; render time is separate and interpolated | CONFIRMED. "the renderer produces time and the simulation consumes it in discrete dt sized steps"; variable steps change float arithmetic and break replay. https://gafferongames.com/post/fix_your_timestep/ |
| Same initial state + same inputs on the same frames; test by a checksum of the whole state each frame | CONFIRMED. https://gafferongames.com/post/deterministic_lockstep/ |
| All randomness from your own seeded PRNG; the PRNG state is part of the world state | CONFIRMED that `Math.random` cannot be seeded: "it cannot be chosen or reset by the user". https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/random |
| No wall-clock reads in the sim (`Date.now`, `performance.now`, real frame dt) | my rule, UNCONFIRMED as a source; follows from the fixed timestep |
| Input sampled once per tick and stored per tick | design; same as Doom, Trackmania, Celeste TAS (4.4) |
| Floating point: same binary, no fast-math, no FMA contraction, own trig | see 4.2 |
| Single-threaded sim (or provably order-independent jobs) | secondary: Factorio FFF-415 describes a threading determinism bug "exposed by four interacting factors" (via search: https://direct.factorio.com/blog/post/fff-415, not opened) |
| Stable iteration order of every collection | CONFIRMED: Map iterates in insertion order (https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map). Plain-object key order is defined since ES2015 (own) and ES2020 (inherited) but MDN says "best not to rely on property order". Rust rollback crates use `BTreeMap` and an FNV hash for this reason (secondary: https://wallstop.github.io/fortress-rollback/architecture , via search). |
| Per-tick state hash to detect desync | CONFIRMED. Factorio: CRC compared every tick in play; a full-map CRC every tick when replaying a save to hunt determinism bugs ("very slow", found all the bugs so far): https://cf-www.factorio.com/blog/post/fff-47 and https://factorio.com/blog/post/fff-55 (via search). Box2D records "a hash of the body transforms and velocities" on every step: https://box2d.org/posts/2026/06/replay/ . GGRS "SyncTest" re-simulates the last n frames every frame and compares checksums (secondary, https://docs.rs/ggrs). |

### 4.2 Floating point, concretely

- CONFIRMED: Gaffer's verdict: same machine, same build, recorded inputs: exact replay is possible "with some work"; across compilers/architectures/debug vs release: unreliable unless strict IEEE with restricted operations; "by no means settled". https://gafferongames.com/post/floating_point_determinism/
- CONFIRMED: Box2D (shipped; tested on MSVC/Clang/GCC, x64 and ARM): basic arithmetic and `sqrtf` match across platforms; fast-math off ("never use this setting"); FMA contraction off (`-ffp-contract=off`); own trig because `atan2f` differs per platform; CI hash test. https://box2d.org/posts/2024/08/determinism/
- CONFIRMED: MSVC 2022 `/fp:precise` no longer generates FMA contractions by default; `/fp:fast` and `/fp:contract` do; VS 2019 and earlier `/fp:precise` could. https://learn.microsoft.com/en-us/cpp/build/reference/fp-specify-floating-point-behavior
- CONFIRMED: the Windows UCRT picks FMA3 or non-FMA3 implementations of transcendental functions at startup by CPU, so `sin/cos/pow` can differ between computers; `_set_FMA3_enable(0)` (x64 only) selects the non-FMA3 ones. https://learn.microsoft.com/th-th/cpp/c-runtime-library/reference/get-fma3-enable-set-fma3-enable?view=msvc-170 (localised Learn page found by search; text matches the English mirrors)
- CONFIRMED: Factorio's developers (Wube) found `sin`/`cos` differed between Windows, Linux and macOS and wrote custom trig; Microsoft says MSVC is adopting LLVM-libc's correctly rounded math for constant evaluation "soon" (runtime UCRT not promised). https://devblogs.microsoft.com/cppblog/bringing-correctly-rounded-math-to-production-with-llvm-libc/ (published 2026-09-16)

### 4.3 Is JavaScript deterministic enough? (V8 vs QuickJS-NG)

Solid:
- UNCONFIRMED but standard: `+ - * / %` and `Math.sqrt` on doubles are exactly specified (IEEE binary64), so any conforming engine on x64 gives the same bits; JS has no fused multiply-add operator so an engine may not contract `a*b+c`. The fetch tool could not retrieve the spec text; read ECMA-262 "Number::multiply" and "Math.sqrt" to confirm.
- CONFIRMED: Map insertion order; `Math.random` unseedable (links above).
- CONFIRMED: V8 flags `--random-seed` ("Default seed for initializing random generator (0, the default, means to use system random)") and `--hash-seed` ("Fixed seed to use to hash property keys (0 means random)"). https://raw.githubusercontent.com/v8/v8/main/src/flags/flag-definitions.h . `--predictable` exists only as an implication target in the part I read; its description is UNCONFIRMED.

Not guaranteed:
- `Math.sin/cos/tan/exp/log/pow/atan2...` are "implementation-approximated" in the spec (UNCONFIRMED here: spec text not retrieved; widely known). Different engines, and different versions of one engine, may differ in the last bit.
- CONFIRMED: V8 does not call the platform libm for these. `src/base/ieee754.cc` is adapted from fdlibm, and on main (read 2026-11-16) `sin/cos/tan/exp/log/...` are thin wrappers over llvm-libc "shared" math and `pow` forwards to llvm-libc too. So within one V8 build the results do not depend on the CPU or the Windows CRT; across V8 versions they may. https://raw.githubusercontent.com/v8/v8/main/src/base/ieee754.cc (read through the fetch summariser; re-check on the pinned version)
- CONFIRMED (history): V8 once returned different `Math.pow` results for the same inputs depending on whether the call was constant-folded or ran in the runtime; V8 unified `pow` into one implementation (commit "Refactor Float64Pow to use single implementation", reverted once, relanded). https://chromium.googlesource.com/v8/v8/+/595aafeb2102774d13fdefdb3a3019b1c896ee8c%5E%21/ and https://www.freecodecamp.org/news/i-found-a-bug-in-v8s-exponentiation-operator-dcddfa5b8482/ . Lesson: JIT tier differences have bitten before; pin the V8 version and run replay CI in two tiers.
- UNCONFIRMED (the Math table was not in the parts of `quickjs.c` the fetch tool could reach): QuickJS-NG's Math functions call the C library (`sin`, `pow`, ...). On Windows that is the UCRT with CPU-dependent FMA3 paths (CONFIRMED in 4.2). Same machine: fine. User's PC vs a CI box with a different CPU: possible 1-ulp differences.
- Fix that works on ANY engine: at startup replace `Math.sin/cos/tan/atan2/exp/log/pow/...` with host functions backed by your own fdlibm-style or correctly-rounded code, ban `Math.random`, call `_set_FMA3_enable(0)`, compile the host with `/fp:precise` (never `/fp:fast`, never `/fp:contract`).

Breaks in practice (my checklist unless linked): `Date`/`performance.now`; `Math.random`; `WeakRef`/`FinalizationRegistry` (GC timing; QuickJS-NG added both, CONFIRMED https://quickjs-ng.github.io/quickjs/diff); promise/timer/`await` ordering; `Object.keys` order on objects with integer-like keys; sort with an inconsistent comparator; `toLocaleString`/`Intl`; reading `Error.stack`; `JSON.stringify` key order that depends on construction history; reading a typed array out of bounds (gives `undefined`); NaN payloads (JS cannot see them but a host-side hash of a typed array can: canonicalise NaN before hashing); uninitialised host memory exposed as an ArrayBuffer; worker threads.

GC: QuickJS refcounting is deterministic for a given program (Bellard: it "gives deterministic behavior", https://bellard.org/quickjs/). V8 GC timing is not deterministic (concurrent threads) but it is unobservable if WeakRef/FinalizationRegistry are banned.

JIT: V8 tiers are specified to give identical results; the Math.pow incident shows bugs exist. QuickJS has no JIT, so no tier differences at all (a point in its favour).

### 4.4 How shipped games do it, and how replays survive (or do not) code changes

- Doom demos: CONFIRMED that demos desync when engine behaviour differs, and the community answer is "compatibility levels" (complevel), where a newer engine emulates an older one's behaviour. https://doomwiki.org/wiki/Compatibility (via search). The "records only input tics" part is UNCONFIRMED here (widely known).
- Trackmania / TMX: CONFIRMED (secondary) replays hold inputs; physics changes between game versions make old replays incompatible (13,618 United replays not valid on the newest version). https://hn.jakechampion.name/reader/https://donadigo.com/tmx1 (via search)
- CelesteTAS: input-file replays with frame-step and breakpoints in the input file; patches the game's update loop; a PICO-8 Celeste TAS dev reports a version change "breaking determinism" (via search: https://github.com/clementgallet/CelesteTAS).
- Factorio: deterministic lockstep with per-tick CRC (above).
- Box2D v3: replay = initial snapshot + log of API calls + per-step hash; keyframes (full snapshots) are regenerated at load time every 16 steps by default under a memory budget, so seeking = nearest keyframe + simulate forward; rollback "is only deterministic if all your game code is deterministic"; callbacks can break determinism. The post does not say what happens when code changes. https://box2d.org/posts/2026/06/replay/
- Fighting-game rollback (GGPO family): needs save/load of the whole state and a checksum per frame (secondary: GGRS docs, https://docs.rs/ggrs).
- Braid: the GDC talk was behind a login; UNCONFIRMED whether it stores state or inputs. Not used as a reference.

Practical approach for "re-test a changed parry against the user's recorded hands" (design, UNCONFIRMED; built from the sources above):

1. A recording is a list of segments. A segment = { engine version, game-bundle hash, tunables hash, start snapshot, per-tick input log, event log, state hash every tick (or every 8) }. The event log is cheap and semantic: `attack_start(enemy, move, tick)`, `parry_window_open(tick)`, `parry_input(tick)`, `parry_result(success|early|late|miss, tick)`, `damage(...)`.
2. EXACT replay (same bundle, tunables, engine): bit-identical. The hash stream must match, or the tool stops at the first divergent tick and names it. This is the replay-from-any-camera path: it re-simulates, and the camera is just another consumer of the same states.
3. Because the game bundle is a small file, archive it next to the recording (a few hundred KB). Exact replay of an old session then works on the new engine as long as the engine's sim-visible behaviour did not change. The engine bumps a `sim_abi` number when it does; the recording is then "stale" and only re-test mode applies. (This is the script layer's biggest replay advantage: old game code is data, not a rebuild.)
4. RE-TEST mode (code or tunables changed): do not expect the same world. Cut the recording at the beats (each `attack_start`), restore the nearest keyframe before the beat, run the NEW code with the recorded inputs for the next 1-2 seconds, then compare outcome class and tick offsets with the old event log. Output a table: beat, old result, new result, margin in ms. Divergence is limited to one beat so it cannot snowball (the Box2D keyframe idea applied to a code change).
5. Inputs relative to events: also store each press as an offset from the enemy attack's first tick ("pressed 7 ticks before impact"). When the new AI retimes an attack, the re-test can re-aim the press at the new impact time, which tests the parry window against the human's reaction rather than against a stale timeline. Optional; start with plain keyframe replay.
6. Stamp the header and fail loudly on a version mismatch rather than playing a subtly wrong run (generic advice, secondary: https://bugnet.io/blog/qa-testing-for-replay-recording-and-playback).

### 4.5 Recording and hot reload together

A recording segment ends on every code reload and starts again with a fresh snapshot. A live tuning slider move is an input event in the log (`set_tunable(name, value, tick)`), so tuning during a session stays replayable without a new segment.

---------------------------------------------------------------------------------------------------
## 5. Entity / data model that suits agents

### 5.1 What is confirmed

- CONFIRMED: bitECS (small ECS for TS/JS; licence not checked): "~5kb minzipped", structure-of-arrays with typed arrays (or plain arrays), free functions taking the world (`addEntity(world)`, `query(world, [Position, Velocity])`), "Serialization included". The README gives no benchmark and says nothing about determinism or allocation-free queries. https://github.com/NateTheGreatt/bitECS
- CONFIRMED: Anthropic's own guidance for agents: most failures are "Claude said it was done and it wasn't quite, usually because it had no way to check its own work"; the checks that count are deterministic ones ("tests, typecheck, a Stop hook, CI"); keep the always-loaded instruction file short and only what the code cannot tell the agent; a rule that can have no exceptions belongs in a hook, not in prose. https://code.claude.com/docs/en/best-practices . This is the reason to make the determinism rules lint errors and make the replay suite the agent's "check to run".
- CONFIRMED (indirect): GitHub's Octoverse 2025: TypeScript became the most used language on GitHub by monthly contributors in August 2025 (a secondary outlet gives about 2.64 million), passing Python and JavaScript; GitHub ties it to AI tools and typed-language reliability but calls it correlation, not proof. https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1/ . So "agents write TypeScript best" is supported only indirectly; it is a plausible, not a measured, claim.

### 5.2 Recommendation (my design, UNCONFIRMED; chosen to satisfy snapshot, hash, hot reload and short files at once)

1. Two kinds of state, both owned by the host and both snapshot-able:
   - Columns (hot numeric data): fixed-capacity structure-of-arrays, one typed array per field, exposed to TS as views. Entity id = index + generation. Examples: position, velocity, facing, state id, state tick, hp, posture, cooldown ticks. A snapshot is a memcpy; the state hash is a hash over the bytes (canonicalise NaN first). No JS allocation per entity, so no GC pressure and nothing for the collector to pause on.
   - One plain JSON-able "cold" object for the rest (AI plan, scene-script cursor, encounter flags). No classes, no methods, no closures, no Map/Set with object keys, no Date. Serialised with a fixed key order by a host routine (not `JSON.stringify` of whatever order construction left).
2. Behaviour = plain functions over that state in a fixed, explicit `schedule.ts` (the single list of systems in order). No event bus with hidden ordering, no decorators, no inheritance. States are enums plus a tick counter: `{ state: WINDUP, t: 12 }` - never a promise, generator or `await` waiting for the next animation.
3. Data tables (move frame data, parry windows, enemy attack lists) are typed constants in their own files, loaded once; tunables are declared in one `tunables.ts` with `{ default, min, max, unit, doc }`, which also drives the live-tuning UI and the saved text file (`tunables.json`). Changing a tunable emits an input event in the recording (section 4.5).
4. One schema file defines the columns. A generator writes the C++ struct/layout, the TS accessor types, the snapshot/hash code and the `.d.ts` (section 2.4). The agent edits a column in one place.
5. Use a library? Not needed once the host owns the columns; bitECS is a reference for the query shape. Keep the option, but the fewer abstractions the less an agent has to learn.

### 5.3 What keeps the codebase small and legible for a model with limited context

(Reasoning, UNCONFIRMED except where linked.)

- Size and shape: one concept per file, files under about 300-400 lines, folders by game concept (`fight/`, `parry/`, `ai/`, `camera/`, `scene/`, `tuning/`), no cross-file mutable globals. The engine `.d.ts` (generated, under about 150 functions) and `schema.ts` are the map; an agent should be able to work from those two plus the file it edits.
- Rules as machinery, not prose: ESLint `no-restricted-globals` / `no-restricted-syntax` for `Date`, `performance`, `Math.random`, `setTimeout`, `Promise`, `async`, `await`, `yield`, `class`, `WeakRef`, `Map`/`Set` with object keys, in `src/sim/**`; `tsc --noEmit` on TS 7; the replay suite; all run by one command. Wire it as a hook that must pass before the agent may stop (the page above says rules that cannot have exceptions belong in hooks).
- Regression by recording: every parry bug becomes a short recording plus the expected event log. The agent's "check to run" is `replay-suite`, which prints the beat table from section 4.4. This is the loop that lets an agent change the parry window and see, in numbers, what it did to the user's own recorded hands.
- Short instruction file: invariants only (tick rate, units, determinism rules, how to run the check). Do not describe code that the code already shows.
- Units in names: `parryWindowTicks`, `speedMps`, `angleRad`. Ticks, not seconds, inside the sim; seconds only at the tuning-UI edge. Prevents a whole class of silent agent errors.

---------------------------------------------------------------------------------------------------
## 6. Recommendation

### 6.1 The pick

TypeScript, bundled by esbuild to one ES2022 script, run by QuickJS-NG embedded in the C++ host (static, CMake, MSVC), behind a thin `ScriptEngine` interface. Game state in host-owned typed-array columns plus one plain cold object. Fixed tick. Math functions replaced by host-provided deterministic ones; `Math.random`, `Date`, timers, promises banned in sim code by lint. State hash every tick. Recordings = segments (snapshot + input log + event log + hashes) with keyframes. Typecheck with `tsc --noEmit` (TS 7) as a separate step. `engine.d.ts` generated from the C++ registry.

Why this one:
1. It has exactly the hooks the design needs and little else. CONFIRMED in quickjs.h: external ArrayBuffers with no copy, `JS_RunGC`, `JS_SetGCThreshold`, `JS_SetMemoryLimit`, interrupt handler, precompiled bytecode, and (per the NG diff page) V8-style `Error.prepareStackTrace` for source-mapped traces. MIT, CMake, MSVC first-class, a release on 01 Nov (v0.18.0), a 367 KiB hello world.
2. Determinism is easiest to get with it. No JIT, so no tier differences (V8 once returned different `Math.pow` for constant-folded and runtime calls); refcount GC that Bellard describes as giving "deterministic behavior"; a runtime can be torn down and rebuilt in well under a millisecond for a tiny script. The things that still break determinism (Math.*, Math.random, Date, WeakRef, order) are the same on every engine and are handled by the design.
3. The safer alternative on Windows is not safe: V8 builds with Chromium's clang and libc++ by default, a community member says MSVC is no longer tested upstream (no V8 team reply in the thread), linking a clang-cl V8 into MSVC code hit an STL clash nobody solved in the thread, and the prebuilt route is a community repo of unproven status.
4. The cost (QuickJS about 35-90x below V8 JIT, about level with V8 `--jitless`) is real, but it lands where the design already avoids it: hot data is in host arrays, heavy work (collision, IK, queries over many entities) stays in C++, and the script layer does decisions, timing windows and scene flow. And because the bundle is plain JS plus a host API, the engine can be swapped for V8 later without touching game code.

### 6.2 Runner-up

The same TypeScript and the same host interface on V8 (pinned version, built with clang-cl, or the community static monolith), chosen if the 2-day proof shows QuickJS missing the tick budget or if Chrome DevTools debugging is wanted. Cost: tens of MB, a hard Windows build, concurrent GC and JIT threads (unobservable if the rules hold, but they add frame-time jitter), Math across V8 versions.

Closest non-JS alternative, not chosen: C# on .NET via hostfxr (best debugger, JIT speed, `SustainedLowLatency` GC mode, collectible-ALC hot reload). It loses because the old prototype is JavaScript (a port, not a copy), the runtime is big, its `Math.Sin` goes to the CRT (same FMA3 problem), and GC pauses cannot be forbidden, only steered. Luau is the best small embeddable VM after QuickJS (incremental GC, per-frame collection requests, cheap breakpoints) but is not TypeScript. LuaJIT (maintenance mode), JavaScriptCore (no Windows embedding path), Hermes (React Native shaped), C++ DLL swap (memory corruption possible, contradicts a design goal) and Wasm (deterministic and memcpy-snapshots are attractive, but weaker agent fit and debugging) are rejected for now.

### 6.3 Single biggest risk

The speed ceiling: an interpreter at roughly 1/35 to 1/90 of V8's JIT, in the hands of agents who will write allocation-heavy code, against a tick budget that must stay flat for even frame pacing. Everything else on the list is a design rule; this is a measurement.

### 6.4 The 1-2 day proof (build it, nothing else)

Day 1 - speed and reload
1. CMake-build QuickJS-NG with MSVC (`/fp:precise`, no `/fp:fast`, no `/fp:contract`); a small C++ host exe with a fixed 60 Hz loop (also try 120).
2. One TS file bundled by esbuild: 300 entities as typed-array columns; per tick: a state machine per entity, distance checks, cooldown timers, simple steering, 300-600 hit tests, a seeded PRNG, one packed event buffer back to the host. Write it twice: "idiomatic agent style" (objects, `map`, spreads) and "column style".
3. Measure 10 minutes: per-tick p50/p99/max; GC pause with `JS_RunGC` at tick end vs left to the threshold; JS heap size.
   - PASS: column style p99 <= 2 ms and max <= 4 ms at 300 entities; idiomatic style no worse than 3x slower.
   - KILL (go to V8 runner-up): column style p99 > 3 ms.
4. `esbuild --watch` + host file watcher: save a TS file, new behaviour in the running game; world hash unchanged across the reload; target under 300 ms end to end, under 1 s worst case. Also the teardown path (new runtime + restored world) under 100 ms using precompiled bytecode.

Day 2 - determinism and tooling
5. Record 5 minutes of synthetic input (segment with snapshot, input log, event log, per-tick hash). Replay headless at 20x: every tick hash identical. Add `--hash-every-tick` and print the first divergent tick on failure.
6. Prove the math claim on the real binary: run the same recording with default `Math.sin/pow` after toggling `_set_FMA3_enable(0)` and `(1)` (this simulates a different CPU on one machine); show whether the hashes diverge; then install the host math and show they no longer do. This settles the UNCONFIRMED QuickJS-libm claim.
7. Re-test mode: change one tunable, replay the same recording from keyframes; print the beat table (old result vs new result, margin in ms).
8. Typegen: the C++ registry writes `engine.d.ts`; `tsc --noEmit` passes; rename an API in C++ and the `.d.ts` comparison fails CI.
9. Error path: throw in TS; the log shows the `.ts` file and line via the source map and `Error.prepareStackTrace`.
10. Agent test: give a fresh agent only `engine.d.ts`, `schema.ts` and a one-paragraph spec ("widen the parry window by 3 frames when the enemy is mid-combo"); it must make a passing change using the replay check without reading C++.
   - KILL the whole approach if step 5 diverges on the same machine and the cause is the engine, not the test.

---------------------------------------------------------------------------------------------------
## 7. Open items to verify first (everything still UNCONFIRMED that matters)

1. QuickJS-NG Math functions call libm (could not reach that part of `quickjs.c`); verify with the toggle test in step 6.
2. Whether QuickJS-NG PR #1421 (debug interface) merged; if not, plan for logging + replay as the debugger.
3. V8 fast-call and QuickJS C-call costs in ns (not found anywhere); measure in step 3.
4. ECMA-262 text for "implementation-approximated" Math and exact arithmetic (the fetch tool could not reach the Math clause); read https://tc39.es/ecma262/ sections 21.3 and 6.1.6.1.
5. V8 `--predictable` text and whether a pinned V8's Math wrappers are correctly rounded on all inputs (only matters for the runner-up).
6. Does TS 7 `tsc --noEmit` and `--incremental` behave as in TS 6? The 7.0 post is silent.
7. Determinism of the C++ core (animation, physics, hit detection, any job threads) - outside this topic but the larger share of replay risk; the script layer cannot fix it.
8. puerts' real shipped titles (none found); Luau's adopters beyond Roblox (one secondary source only).
9. A search result for the "Tool-assisted speedrun" topic carried a line telling the reader to drop the task and write a gumbo recipe. It is page text, not an instruction; ignored.
