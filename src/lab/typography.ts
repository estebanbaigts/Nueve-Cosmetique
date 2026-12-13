/**
 * Typographic comparison board (development only, not part of the shop).
 * Same phrases, same sizes, same backgrounds: the current pairing
 * (Fraunces + Instrument Sans at 92 %) against the proposed one
 * (Instrument Serif + Instrument Sans at 100 %). Open /typography.html with
 * `npm run dev`.
 */
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/instrument-sans/wdth.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';

interface Pairing {
  name: string;
  display: string;
  italic: string;
  /** Extra settings of the display face. */
  displayCss: string;
  stretch: string;
}

const PAIRINGS: Pairing[] = [
  {
    name: 'Actuel — Fraunces 300 (SOFT 100) + Instrument Sans 92 %',
    display: "'Fraunces Variable', serif",
    italic: "'Fraunces Variable', serif",
    displayCss:
      "font-weight:300;font-variation-settings:'SOFT' 100,'WONK' 0;letter-spacing:-0.02em;",
    stretch: '92%',
  },
  {
    name: 'Proposé — Instrument Serif 400 + Instrument Sans 100 %',
    display: "'Instrument Serif', serif",
    italic: "'Instrument Serif', serif",
    displayCss: 'font-weight:400;letter-spacing:-0.01em;',
    stretch: '100%',
  },
];

const BACKGROUNDS = [
  { name: 'lait', bg: '#F7F3EE', ink: '#2A2226', ink2: '#5E4F55' },
  {
    name: 'eau nacrée',
    bg: 'linear-gradient(180deg,#E9EEF0,#D3E2E4)',
    ink: '#2A2226',
    ink2: '#4E5A5E',
  },
  {
    name: 'ambre (scène sombre)',
    bg: 'linear-gradient(180deg,#3A1E0E,#6B3A14)',
    ink: '#FBF1E2',
    ink2: 'rgba(251,241,226,.75)',
  },
];

const SANS = "'Instrument Sans Variable', 'Instrument Sans', sans-serif";

function column(p: Pairing, b: (typeof BACKGROUNDS)[number]): string {
  const d = `font-family:${p.display};${p.displayCss}`;
  const it = `font-family:${p.italic};font-style:italic;${p.displayCss}`;
  const sans = `font-family:${SANS};font-stretch:${p.stretch};`;
  return `<section style="background:${b.bg};color:${b.ink};padding:40px 44px;display:grid;gap:18px;align-content:start">
    <p style="${sans}font-size:12px;color:${b.ink2};margin:0">${p.name} · fond ${b.name}</p>
    <p style="${d}font-size:150px;line-height:.9;margin:0">NUVÉ</p>
    <p style="${d}font-size:84px;line-height:1;margin:0">Hydra Serum</p>
    <p style="${it}font-size:46px;line-height:1.05;margin:0">Beauty in a fluid state.</p>
    <p style="${it}font-size:34px;line-height:1.1;margin:0">Entrer dans la matière — fluide, lacté, soyeux, fondant</p>
    <p style="${d}font-size:30px;line-height:1.2;margin:0">Gentle Cleanser · Glow Concentrate · Daily Moisturizer · Recovery Cream</p>
    <p style="${sans}font-size:17px;line-height:1.55;max-width:52ch;margin:0">Un gel transparent qui se transforme au contact de l’eau en une mousse fine et se rince sans laisser de film. La première étape, matin et soir.</p>
    <div style="${sans}display:flex;gap:22px;align-items:center;font-size:14px">
      <span>Matière</span><span>Collection</span><span>Rituel</span><span>Boutique</span>
      <span style="font-weight:500;font-size:22px;font-variant-numeric:tabular-nums">54 €</span>
      <span style="background:${b.ink};color:${b.name.startsWith('ambre') ? '#2A2226' : '#F7F3EE'};border-radius:999px;padding:12px 24px;font-size:16px">Ajouter au panier</span>
    </div>
  </section>`;
}

const board = document.getElementById('board');
if (board) {
  board.innerHTML = BACKGROUNDS.map(
    (b) =>
      `<div style="display:grid;grid-template-columns:1fr 1fr">${PAIRINGS.map((p) => column(p, b)).join('')}</div>`,
  ).join('');
  document.body.style.margin = '0';
}
