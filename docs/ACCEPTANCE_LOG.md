# Final acceptance log (live v7, main@8ab6a7e)

Rollback points: tag `rollback-live-v6` (c21f7e4), `rollback-live-v2`. Checklist: docs/ACCEPTANCE_CHECKLIST.md.

## Automated, done 2026-12-14
- Server health ok; dataset version 7 compiled; 49/49 benchmarks pass against hosted data.
- Live connector parity vs v6: BAVI-26 window (37 ports, 2.7813, 4.3219, -35.65%, 3.9691, -29.93%) and regional YoY Nov 2026 identical.
- VM e2-micro running. CPU (15-min max, last 3 h): 23-65% in normal use; 125% and 199% peaks while I ran benchmarks/publishes (shared-core burst). Memory not measured (no agent; no SSH to avoid changing project SSH keys). Warm query latency 0.4-1 s.
- Note: unauthenticated GET of any dashboard URL, including a non-existent one, returns 307 (login), so URL probing cannot prove availability; manual check needed.

## Manual, pending (one dashboard at a time)
| Step | Area | Result | Issues found |
|---|---|---|---|
| 1 | Access, navigation, non-admin / map_check | | |
| 2 | Global Maritime Overview | | |
| 3 | Chokepoint Monitoring | | |
| 4 | Port Intelligence | | |
| 5 | Supply Chain Disruptions | | |
| 6 | Phone width pass (all four) | | |

## Issue priority scale
P1 blocks user testing or gives a wrong number; P2 confusing/unprofessional but usable; P3 polish.
