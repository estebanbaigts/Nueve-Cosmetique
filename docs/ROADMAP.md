# Roadmap

Ordered by value.

1. **Measure on real devices.** Frame time per scene on a mid-range Android phone, an iPhone, and an integrated-GPU laptop; tune the tiers and the adaptive scale from the numbers.
2. **Motion capture for review.** Record short videos of each transition on real hardware (screenshots in software rendering cannot show the motion).
3. **Packshots in CI.** Render the stills in a job with a GPU runner, or check them against the shader version so they cannot drift.
4. **Localised URL segments** (`/fr/boutique`, `/en/shop`) and hreflang tags.
5. **Server-side rendering of the commerce pages** for SEO (titles, descriptions, product structured data with clearly fictional data).
6. **A real checkout integration** (only if the brand stops being fictional): a payment provider's hosted page, never card fields on this site.
7. **Sound** (optional, muted by default): a soft liquid texture under the matter scene.
8. **Custom-modelled packages.** Model the five packages in Blender from the brand's own drawings (threads, real volumes, a guilloché collar), with the same part list; the pipeline takes them unchanged.
9. **Aalto Display.** Add the licensed web file and re-check the opening and the labels.
10. **Lighter first load for the models.** KTX2 is unnecessary (no textures), but the hero model could be split from the others into a first GLB and the four others fetched on idle.
