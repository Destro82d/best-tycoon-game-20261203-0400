[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/Destro82d/best-tycoon-game-20261203-0400/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/Destro82d/best-tycoon-game-20261203-0400/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

Entry for the [best-tycoon-game bounty on make.fun](https://make.fun/bounty/best-tycoon-game-20261203-0400). Referral: zg3mv6w3

# Golden Mile Tycoon

A plaza-building tycoon game for make.fun's best-tycoon-game bounty. Build stalls, shops, cafés, arcades and a hotel on 12 plots; set ticket prices, hire and assign staff, take loans, run marketing, and ride rush hours, rain slumps, viral days and inspector visits. Customers walk the plaza, queue, spend and rate you — satisfaction feeds tomorrow's footfall. Grow net worth through three goal tiers to $50,000.

- Deterministic seeded simulation (mulberry32); identical seeds replay identically.
- Canvas 2D plaza with 3D-look buildings, animated customers, coin popups, day/night cycle and rain.
- Staff view (hire/fire/assign, wages, queues), profit screen (net-worth chart, per-building profit table, day ledger), day-end closing ledger.
- Static files under `game/`, no network requests, keyboard + mouse.

Run locally: serve `game/` with any static server and open `index.html`. Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
