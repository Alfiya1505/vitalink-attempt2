# VITALINK — Healthcare Supply Intelligence (simulated)
**All data is simulated.** No real hospital integration or clinical use is claimed.

## Run (Windows)
1. Extract the ZIP. 2. Open the folder in VS Code / terminal. 3. `npm install` 4. `npm run dev` 5. Open the localhost URL shown.
`npm run test:engine` runs a dependency-free check of the intelligence engine.

## Modules
Command Centre · Prediction & Risk · Resource Exchange (approve/reject/complete transfers) · Expiry (FEFO) · Procurement (confirm/receive orders) · Resilience Simulator · Decision Desk (rule-based, no LLM).
All modules share `src/engine.js` + `src/store.js`; state persists in localStorage (Simulator → "Reset everything" restores defaults).

## Demo scenarios
1. Insulin: City General is critical (~3 days) → Exchange recommends a transfer from Sunrise → approve + complete.
2. Antibiotic demand: Simulator → Amoxicillin, demand ×2.
3. Expiry: Amoxicillin batch at Lifeline (12 days) is flagged in Expiry.
4. Supplier delay: Simulator → delay slider.

## Decision Desk
Free-text questions are answered by `ask()` in `src/engine.js`: keyword intent + medicine/facility detection, reusing the same analyze/redistribute/expiry/procurement engines. It is rule-based (no LLM); unsupported questions get an explicit message.

## Limitations
Not used: Tailwind, Motion, Lucide.
Verified in the authoring sandbox: `npm run test:engine` (engine, ask(), network geometry), esbuild syntax and import resolution (third-party packages external).
NOT verified: `npm install`, the Vite build, and any React screen in a browser (including typing/Enter/Send in the Decision Desk and the Network map's real rendering). Run `npm install && npm run dev` and report errors.
