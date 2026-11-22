@echo off
rem Proof 1 and 2: one scene, on our own engine core and on the hosts it was measured against. Double-click, pick a number.
cd /d "%~dp0"
:menu
echo.
echo   PROOF 1 + 2  -  one scene, our engine core and the others
echo.
echo     1  Our core, native               Rust + wgpu + V8: the game's JavaScript sends scene data, the core draws.
echo                                       U cycles DLSS (off, DLAA, Quality, Balanced, Performance, Ultra), H switches HDR
echo     2  Our core in the browser        the same renderer as WebAssembly, in Chromium's WebGPU
echo     3  three.js in Chromium           the game's path today (Electron 44)
echo     4  Node + Dawn, D3D12             no browser: Chromium's GPU library in plain Node
echo     5  Node + Dawn, Vulkan
echo     6  Deno + wgpu (SDL3 window)      no browser: Deno's WebGPU, which is Rust's wgpu
echo     7  Bun + Electrobun               watch only: its GPU window has no keyboard or mouse
echo     8  Measure: our core against three.js, uncapped and at 120 Hz, then open the table   (about 2 minutes)
echo     9  Measure every host, uncapped, then open the table   (about 3 minutes)
echo.
echo   Play: click the window to take the mouse (Esc gives it back), WASD to move, Shift fast, Space and C up and down,
echo   or a gamepad. The readout top left shows frame times, the graph the last 240 frames; the white bar at the bottom
echo   crosses at a steady speed, so a stutter shows as a jump. Close the window to come back here.
echo.
set n=
set /p n=  Number (Enter to quit): 
if "%n%"=="" goto :eof
if "%n%"=="1" node measure.mjs core --play
if "%n%"=="2" node measure.mjs core-web --play
if "%n%"=="3" node measure.mjs chromium --play
if "%n%"=="4" node measure.mjs node-d3d12 --play
if "%n%"=="5" node measure.mjs node-vulkan --play
if "%n%"=="6" node measure.mjs deno --play
if "%n%"=="7" node measure.mjs electrobun --play
if "%n%"=="8" (node measure.mjs core --uncapped --seconds=15 && node measure.mjs core-web --uncapped --seconds=15 && node measure.mjs chromium --uncapped --seconds=15 && node measure.mjs core --seconds=15 && node measure.mjs core-web --seconds=15 && node measure.mjs chromium --seconds=15 && start "" "results\index.html")
if "%n%"=="9" (node measure.mjs all --uncapped --seconds=15 && start "" "results\index.html")
goto menu
