/** The faces the type layer and the bottle labels are drawn with (canvas 2D needs them loaded). */
export function loadFonts(): Promise<unknown> {
  return Promise.all([
    document.fonts.load('400 100px "Instrument Serif"'),
    document.fonts.load('italic 400 100px "Instrument Serif"'),
    document.fonts.load('500 30px "Instrument Sans Variable"'),
    document.fonts.load('400 30px "Instrument Sans Variable"'),
  ]).catch(() => undefined);
}
