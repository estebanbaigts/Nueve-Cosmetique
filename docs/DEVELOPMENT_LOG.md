# Development log

Chronological record of the work on NUVÉ: what was done, why, which files changed, and how it was verified.

---

## 2026-12-11 — Phase 1: audit and plan

**Done**

- Audited the local clone and the GitHub repository: both empty (no commits, no files).
- Checked the SNEAKER NEXT repository for visual reference: it has no refs, so there was nothing to compare against.
- Checked the toolchain (Node 22.23.5, npm 10.9.9, preinstalled Chromium + Playwright 1.63.0) and network access to asset hosts.
- Checked current package versions and peer-dependency constraints.
- Wrote the audit, risk register, proposed architecture and phased plan (in French, addressed to the owner).

**Decisions**

- Product imagery will be rendered from procedural 3D models (consistent, branded, licence-free) rather than stock photography. To be validated at the Phase 3 gate.
- Commits are authored under the owner's GitHub identity (noreply address), unsigned, with no tool attribution trailers, on `main` only (owner decision).

**Files**

- `docs/PHASE_1_AUDIT.md`

**Verification**

- Commit and push checked on GitHub: author and committer resolve to the owner's account; `main` is the only branch and the default branch.

---

## 2026-12-11 — Phase 2, step 1: project scaffold

**Done**

- Vite 8 + React 19.3 + TypeScript 5.9 (strict, `noUncheckedIndexedAccess`) + React Router 8.
- ESLint 10 (typescript-eslint strict + stylistic, react-hooks, react-refresh), Prettier, EditorConfig.
- Vitest 5 + Testing Library + jsdom; Playwright 1.63 with `desktop` (1440×900) and `mobile` (390×844, touch) projects running against the production build.
- Bilingual foundation (requirement added by the owner during Phase 2): `/fr` and `/en` route prefixes, root redirect to the preferred locale (stored choice, then browser languages, then French), typed message dictionaries, locale-aware price formatting.

**Decisions**

- **TypeScript 5.9.3, not 7.x.** typescript-eslint 8.75 requires `typescript <6.1.0`.
- **ESLint 10, without `eslint-plugin-jsx-a11y`.** ESLint 9 is end-of-life. jsx-a11y has had no release since October 2024 and does not support ESLint 10. Accessibility is instead checked at runtime with axe-core in the E2E suite.
- **Playwright pinned to 1.63.0** to match the preinstalled Chromium.
- **No i18n library.** Two locales, a typed dictionary per locale (`Messages` is derived from the French dictionary, so a missing or extra key in English fails type-checking) and the native `Intl` APIs cover the need.
- **Route segments are shared between locales** (`/fr/shop`, `/en/shop`). Switching language only swaps the prefix. Localised segments (`/fr/boutique`) are noted as a possible improvement.
- **Prices are integers in cents**, formatted with `Intl.NumberFormat` (`54 €` in French, `€54` in English; decimals only when needed).

**Files**

- `package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, `eslint.config.js`, `playwright.config.ts`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `.gitignore`, `index.html`, `public/favicon.svg`
- `src/main.tsx`, `src/app/*`, `src/i18n/*`, `src/pages/HomePage.tsx`, `src/pages/NotFoundPage.tsx`, `src/test/setup.ts`
- `tests/e2e/smoke.spec.ts`

**Verification**

- `npm run lint`: clean.
- `npm run typecheck`: clean.
- `npm test`: 2 files, 11 tests passed.
- `npm run build`: passed. Initial JS: 101.6 kB gzip (React, React DOM, React Router).
- `npm run test:e2e`: 8 tests passed (4 desktop, 4 mobile): root redirect by browser language, language switch persisted, no console errors, unknown locale shows the 404 page.
- Fixed during the step: the 404 page was both statically and lazily imported, which Vite reported as an ineffective dynamic import. It is now imported statically only.
