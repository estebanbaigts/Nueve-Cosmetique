/** The faces the type layer and the bottle labels are drawn with. */
export function loadFonts(): Promise<unknown> {
  return Promise.all([
    document.fonts.load('300 100px "Fraunces Variable"'),
    document.fonts.load('italic 300 100px "Fraunces Variable"'),
    document.fonts.load('500 30px "Instrument Sans Variable"'),
  ]).catch(() => undefined);
}
