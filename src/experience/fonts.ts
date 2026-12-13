declare const __AALTO_DISPLAY__: boolean;

/**
 * Registers Aalto Display when its licensed file is installed
 * (public/fonts/aalto-display.woff2). One upright face, used for every weight.
 */
function loadAalto(): Promise<unknown> {
  if (!__AALTO_DISPLAY__ || typeof FontFace === 'undefined') return Promise.resolve();
  const face = new FontFace(
    'Aalto Display',
    `url(${import.meta.env.BASE_URL}fonts/aalto-display.woff2) format("woff2")`,
    { weight: '100 900', style: 'normal', display: 'swap' },
  );
  document.fonts.add(face);
  return face.load();
}

/** The faces the type layer and the bottle labels are drawn with. */
export function loadFonts(): Promise<unknown> {
  return Promise.all([
    loadAalto().catch(() => undefined),
    document.fonts.load('300 100px "Fraunces Variable"'),
    document.fonts.load('italic 300 100px "Fraunces Variable"'),
    document.fonts.load('500 30px "Instrument Sans Variable"'),
  ]).catch(() => undefined);
}
