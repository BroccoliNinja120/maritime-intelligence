# Windows workaround: `malloyyo login` opens the browser with `cmd /c start "" <url>`, and cmd treats the
# first '&' in the URL as a command separator, so the browser gets a truncated URL ("client_id is required").
# This wrapper runs the login, captures the printed full URL and opens it with ShellExecute instead.
param([string]$Url = "https://maritime-intelligence.duckdns.org")
$out = Join-Path $env:TEMP "yologin.txt"; Remove-Item $out -ErrorAction SilentlyContinue
$proc = Start-Process cmd.exe -ArgumentList "/c malloyyo login $Url > `"$out`" 2>&1" -WindowStyle Hidden -PassThru
$u = $null
for ($i = 0; $i -lt 20 -and -not $u; $i++) { Start-Sleep 1
  if (Test-Path $out) { $m = Select-String $out -Pattern '(https://\S+/api/oauth/authorize\?\S+)'; if ($m) { $u = $m.Matches[0].Groups[1].Value } } }
if ($u) { Start-Process $u }
$proc.WaitForExit(180000) | Out-Null
Get-Content $out | Where-Object { $_ -notmatch 'authorize\?' } | Select-Object -Last 2
