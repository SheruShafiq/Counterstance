# Stops only the Chrome processes started by tools/export_vee.sh (their profile folder is named vee-export-profile-*); never the user's own Chrome.
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*vee-export-profile*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
