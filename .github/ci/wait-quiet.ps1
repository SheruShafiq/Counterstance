# A job on this PC's runner waits here while the user plays (CLAUDE.md: "Never slow the PC while they play"): the native build
# (Counterstance.exe) or the game in a browser window. It looks again every minute, for up to six hours. The runner already runs at idle
# priority (D:\code\MeProjects\Counterstance-runner\start-hidden.vbs), so this is for the graphics card, which priority doesn't share.
$until = (Get-Date).AddHours(6)
while ((Get-Date) -lt $until) {
  $play = @(Get-Process -ErrorAction SilentlyContinue | Where-Object {
    $_.ProcessName -eq 'Counterstance' -or ($_.ProcessName -match '^(chrome|msedge|firefox|brave)$' -and $_.MainWindowTitle -match 'Counterstance')
  })
  if (-not $play.Count) { Write-Host 'nobody is playing: going ahead'; exit 0 }
  Write-Host "the game is open ($(($play | ForEach-Object ProcessName | Sort-Object -Unique) -join ', ')): waiting"
  Start-Sleep -Seconds 60
}
Write-Host 'still playing after six hours: going ahead'
