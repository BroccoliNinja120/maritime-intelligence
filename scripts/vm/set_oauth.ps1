# Store Google OAuth credentials in VM metadata via hidden prompts (never echoed, never in chat or git).
param([string]$Project = "maritime-intel-19870", [string]$Zone = "us-west1-b", [string]$Vm = "malloyyo")
$g = "$env:LOCALAPPDATA\Google\Cloud SDK\google-cloud-sdk\bin\gcloud.cmd"
$cid = Read-Host "Google client ID" -AsSecureString
$sec = Read-Host "Google client secret" -AsSecureString
function Plain($s) { [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)) }
$f1 = New-TemporaryFile; $f2 = New-TemporaryFile
try {
  [IO.File]::WriteAllText($f1.FullName, (Plain $cid)); [IO.File]::WriteAllText($f2.FullName, (Plain $sec))
  & $g compute instances add-metadata $Vm --zone $Zone --project $Project `
     --metadata-from-file "auth-google-id=$($f1.FullName),auth-google-secret=$($f2.FullName)"
} finally { Remove-Item $f1,$f2 -Force -ErrorAction SilentlyContinue }
Write-Host "Stored. Next: gcloud compute ssh $Vm --zone $Zone -- sudo google_metadata_script_runner startup"
