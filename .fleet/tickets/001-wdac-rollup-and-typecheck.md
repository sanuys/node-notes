# 🎫 Debug / Experiment Ticket: 001-wdac-rollup-and-typecheck

- **Date:** 2026-12-15 15:42
- **Related Task:** `p1-store-shell`
- **Status:** `RESOLVED`

## 1. Hypothesis · What Was Tried (สมมติฐาน · ลองอะไร)
- Initial `npm run typecheck` failed on `src/core/graph/workflowAnalyzer.test.ts` because `tsconfig.json` included `src` without `@types/node`.
- Initial `npx vite build` failed with `ERR_DLOPEN_FAILED` loading `rollup.win32-x64-msvc.node` due to Windows Application Control blocking unsigned native `.node` addons.
- Hypothesis: Excluding `src/**/*.test.ts` from browser `tsconfig.json` and overriding `rollup` with `npm:@rollup/wasm-node@^4.0.0` in `package.json` removes both blockers cleanly.

## 2. Evidence · What Was Found (หลักฐาน · เจออะไร)
- `src/core/graph/workflowAnalyzer.test.ts:1-2` — `Cannot find module 'node:test'` / `'node:assert/strict'` in `tsc --noEmit`.
- `node_modules/@rollup/rollup-win32-x64-msvc/rollup.win32-x64-msvc.node` — blocked by OS Application Control (`ERR_DLOPEN_FAILED`); `esbuild.exe` (`0.25.12`) executes cleanly.
- Additionally, inside the Windows sandbox, Vite's `fs.realpathSync` hits `EPERM` on `src/main.tsx`, whereas running `npm run build` outside the sandbox succeeds cleanly.

## 3. Result (ผลลัพธ์)
- Both blockers resolved (`TC=0`, `TEST=0`, `BUILD=0`).

## 4. Fix → Proof → Next (แก้ยังไง → หลักฐาน → ก้าวถัดไป)
- **Fix:** Added `"exclude": ["src/**/*.test.ts"]` in `tsconfig.json:24` and `"overrides": { "rollup": "npm:@rollup/wasm-node@^4.0.0" }` in `package.json:31-33`, then refreshed `package-lock.json`.
- **Proof:** `npm run typecheck` (`0`), `npm run test:core` (`5/5 pass`), `npm run build` (`1594 modules transformed`, `built in 3.09s`).
- **Next:** Complete Gate 1 & Gate 2 review for `p1-store-shell` and commit Task 1.
