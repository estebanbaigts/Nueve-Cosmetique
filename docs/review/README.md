# Visual review — December 2026

Software rendering (Chromium + SwiftShader, no GPU). Captures at the automatic quality, with motion on a virtual 60 Hz clock (see `docs/KNOWN_LIMITATIONS.md`). Not validated on a real GPU.

- `before-after-desktop.jpg` — 1440×900: opening, matters (milk, oil), reveal, collection (serum, Glow Concentrate), ritual, conclusion, product page. Left: before the rework; right: after.
- `before-after-mobile.jpg` — 390×844: opening, oil, reveal, collection, ritual, conclusion.
- `typography-board.png` — Fraunces + Instrument Sans (before) against Instrument Serif + Instrument Sans (chosen), same phrases, sizes and backgrounds.

Temporal stability at rest (mean difference between two consecutive 60 Hz frames, out of 255 / share of pixels changing by more than 3): before 1.49–1.69 / 11–14 % (animated grain), after 0.003–0.05 / 0–0.05 % on every home scene, desktop and mobile.
