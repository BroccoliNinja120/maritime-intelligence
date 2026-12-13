# Store/rotate the Google OAuth client secret in Secret Manager (hidden prompts; never echoed, never in git).
# Client ID is not secret and goes in VM metadata. Then re-run the VM startup script to pick them up.
param([string]$Project = "maritime-intel-19870", [string]$Zone = "us-west1-b", [string]$Vm = "malloyyo",
      [string]$Secret = "malloyyo-google-client-secret")
$g = "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"
function Plain($s) { [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) }
$cid = Plain (Read-Host "Google client ID" -AsSecureString)
$sec = Plain (Read-Host "Google client secret" -AsSecureString)
$tmp = Join-Path $env:TEMP ("sec_" + [guid]::NewGuid().ToString("N"))
try {
  [IO.File]::WriteAllText($tmp, $sec.Trim())
  & $g secrets versions add $Secret --project $Project --data-file=$tmp
  & $g compute instances add-metadata $Vm --zone $Zone --project $Project --metadata "auth-google-id=$($cid.Trim())"
} finally { Remove-Item $tmp -Force -ErrorAction SilentlyContinue; $sec = $null }
Write-Host "Done. Next: gcloud compute ssh $Vm --zone $Zone --project $Project -- sudo google_metadata_script_runner startup"
