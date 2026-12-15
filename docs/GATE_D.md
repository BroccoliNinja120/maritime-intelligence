> **HISTORICAL DOCUMENT.** Step-by-step deployment gate from 2026-12-13, kept for traceability. It is kept as a record of how the project developed and is not a description of the current system. See README.md for the current architecture and status.

# Gate D – VM provisioning (proposal; nothing executed)
Project maritime-intel-19870, region us-west1, zone us-west1-b. All commands use the full gcloud path or `gcloud` in a new terminal.

1. `gcloud services enable compute.googleapis.com` (free)
2. `gcloud compute addresses create malloyyo-ip --region us-west1` -> record IP. Cost: reserved-unattached $0.01/h until the VM uses it.
3. YOU: set DuckDNS `maritime-intelligence` to that IP (duckdns.org page, your login). I verify with a DNS lookup. (Must precede VM boot or Let's Encrypt validation fails.)
4. Firewall (80, 443 from anywhere; SSH uses the project's default-allow-ssh rule, key-based via gcloud).
5. VM: `gcloud compute instances create malloyyo --zone us-west1-b --machine-type e2-medium --image-family ubuntu-2404-lts-amd64 --image-project ubuntu-os-cloud --boot-disk-size 30GB --boot-disk-type pd-standard --address malloyyo-ip --tags http-server,https-server --metadata app-base-url=https://maritime-intelligence.duckdns.org,app-admin-emails=<your gmail>,malloyyo-commit=37c0e1839a7ebbdd030dddbd8c28f433737b09e2 --metadata-from-file startup-script=scripts/vm/malloyyo-startup.sh`
6. Wait ~8 min (Docker build); check `https://maritime-intelligence.duckdns.org/api/health`.
7. YOU: `scripts/vm/set_oauth.ps1` (hidden prompts) then re-run startup script on the VM; sign in with Google.
8. Publish model, connect Claude (Stage 5/7), then stop the VM, change to e2-micro, start, measure.
Cost while building: ~$0.05/h (e2-medium + disk + IP) ~ $1.2/day.
Teardown: `gcloud compute instances delete malloyyo --zone us-west1-b`, `gcloud compute addresses delete malloyyo-ip --region us-west1`, or delete the project.
