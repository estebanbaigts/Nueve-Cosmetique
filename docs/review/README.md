# Visual review — December 2026

Software rendering (Chromium + SwiftShader, no GPU). Captures at the automatic quality, with motion on a virtual 60 Hz clock (see `docs/KNOWN_LIMITATIONS.md`). Not validated on a real GPU.

- `before-after-desktop.jpg` — 1440×900: opening, matters (milk, oil), reveal, collection (serum, Glow Concentrate), ritual, conclusion, product page. Left: before the rework; right: after.
- `before-after-mobile.jpg` — 390×844: opening, oil, reveal, collection, ritual, conclusion.
- `typography-board.png` — Fraunces + Instrument Sans (before) against Instrument Serif + Instrument Sans (chosen), same phrases, sizes and backgrounds.

Temporal stability at rest (mean difference between two consecutive 60 Hz frames, out of 255 / share of pixels changing by more than 3): before 1.49–1.69 / 11–14 % (animated grain), after 0.003–0.05 / 0–0.05 % on every home scene, desktop and mobile.

## Finishing pass — 2026-12-18

Software rendering again (Chromium + SwiftShader, **no GPU in the container, no owner's computer connected**: not validated on real hardware). Captures at `?gl=high:1:1`, with motion on the virtual 60 Hz clock (3 s of damping before each capture), same camera, framing, resolution and moment before and after.

- `finish-desktop.jpg` — 1440×900, left before, right after: opening (unchanged on purpose), water, milk, oil, balm, backlit reveal, reveal end, collection (serum, cleanser, glow, moisturizer), ritual, conclusion, product page.
- `finish-mobile.jpg` — 390×844, same pairs: opening, the four matters, reveal end, collection (serum, glow), ritual.

Intermediate states (matter to matter, matter to reveal, the collection rising, the ritual rising) were captured at 0.3 s and 0.9 s after each change of scene: the camera travels from one look to the next while the matter spreads or recedes; the title melts out and sets again; no cut.
