@echo off
rem Proof 1: the same three.js r187 scene on each candidate host for the shell. Double-click, pick a number.
cd /d "%~dp0"
:menu
echo.
echo   PROOF 1  -  one scene, five hosts
echo.
echo     1  Chromium (Electron 44)        the browser path the game takes today
echo     2  Node + Dawn, D3D12            no browser: Chromium's GPU library in plain Node
echo     3  Node + Dawn, Vulkan
echo     4  Deno + wgpu (SDL3 window)     no browser: Deno's WebGPU, which is Rust's wgpu
echo     5  Bun + Electrobun              watch only: its GPU window has no keyboard or mouse
echo     6  Measure all five, uncapped, then open the table   (about 2 minutes)
echo.
echo   Play: click the window to take the mouse (Esc gives it back), WASD to move, Shift fast, Space and C up and down,
echo   or a gamepad. The readout top left shows frame times, the graph the last 240 frames; the white bar at the bottom
echo   crosses at a steady speed, so a stutter shows as a jump. Close the window to come back here.
echo.
set n=
set /p n=  Number (Enter to quit): 
if "%n%"=="" goto :eof
if "%n%"=="1" node measure.mjs chromium --play
if "%n%"=="2" node measure.mjs node-d3d12 --play
if "%n%"=="3" node measure.mjs node-vulkan --play
if "%n%"=="4" node measure.mjs deno --play
if "%n%"=="5" node measure.mjs electrobun --play
if "%n%"=="6" (node measure.mjs all --uncapped --seconds=15 && start "" "results\index.html")
goto menu
