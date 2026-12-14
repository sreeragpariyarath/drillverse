// Head-on view down a segmented mine lift. All lighting uses the selected sector's accent.
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const ring = repeat(
  24,
  (i) => `<g transform="rotate(${i * 15})">
<path d="M-32 -263L32 -263 27 -211H-27Z" fill="${i % 3 ? "#283951" : "#354b64"}" stroke="#070d19" stroke-width="4"/>
<path d="M-28 -259H28 M-23 -217H23" stroke="#7599ae" stroke-width="2"/>
<path d="M-26 -248H26L24 -224H-24Z" fill="#101c30"/>
${i % 3 === 0 ? '<path d="M-21 -237H21" stroke="currentColor" stroke-width="9"/><path d="M-20 -238H20" stroke="white" stroke-width="2"/>' : '<path d="M-16 -229l7 -14m6 14 7 -14m6 14 7 -14" stroke="#50657a" stroke-width="5"/>'}
</g>`,
);
const side = `<path d="M0 0H403L280 129 235 320 265 504 335 592 394 800H0" fill="#0b1425"/>
<path d="M0 0H364L222 154 180 365 223 500 312 647 337 800H0" fill="url(#steel)"/>
${repeat(8, (i) => `<path d="M0 ${i * 110}l205 -36 50 60 -255 63Z" fill="#090f20" stroke="#364861" stroke-width="5"/>`)}
<path d="M372 -30Q290 340 24 220M400 -30Q299 425 0 272" stroke="#050916" stroke-width="13" fill="none"/>
<path d="M59 0V800M161 0V800" stroke="#050a14" stroke-width="45"/>
<path d="M59 0V800M161 0V800" stroke="url(#steel)" stroke-width="31"/>
<path d="M78 0V800M179 0V800" stroke="currentColor" stroke-width="3"/>
${repeat(
  4,
  (
    i,
  ) => `<g transform="translate(0 ${104 + i * 186})"><path d="M0 0H207L180 49H0Z" fill="url(#steel)" stroke="#080d18" stroke-width="6"/>
<path d="M30 25H160" stroke="#060910" stroke-width="24"/><path d="M38 25H152" stroke="currentColor" stroke-width="10"/>
<path d="M38 24H152" stroke="white" stroke-width="3"/></g>`,
)}
<g transform="translate(194 594)" fill="currentColor" stroke="#060e21" stroke-width="4">
${[-56, -18, 18, 52].map((a, i) => `<g transform="rotate(${a}) scale(${[0.68, 1.1, 0.87, 0.55][i]})"><path d="M0 0L-40 -135 0 -208 38 -135Z"/><path d="M0 0L-40 -135 0 -120Z" fill="#090632" opacity=".65"/><path d="M0 -208L-40 -135 0 -120Z" fill="white" opacity=".68"/><path d="M0 -208V-120L38 -135Z" fill="white" opacity=".22"/></g>`).join("")}</g>`;
export function shaft(motion) {
  return `<svg class="shaft" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
<linearGradient id="steel" x2=".3" y2="1"><stop stop-color="#50667e"/><stop offset=".55" stop-color="#1e3046"/><stop offset="1" stop-color="#101527"/></linearGradient>
<radialGradient id="light"><stop stop-color="currentColor" stop-opacity=".65"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>
<g id="hoop">${ring}</g><g id="wall">${side}</g></defs>
<rect width="1440" height="800" fill="#060e21"/>
<g transform="translate(720 372)">
${repeat(16, (i) => `<path transform="rotate(${i * 22.5})" d="M-24 -190L-96 -840H96L24 -190Z" fill="url(#steel)"/>`)}
<use href="#hoop" transform="scale(1.92)"/><use href="#hoop" transform="scale(1.4)"/><use href="#hoop" opacity=".72"/>
<circle r="350" fill="url(#light)"/><circle r="201" stroke="currentColor" stroke-width="4" stroke-dasharray="87 18" fill="none">${motion ? '<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="65s" repeatCount="indefinite"/>' : ""}</circle>
</g>
<use href="#wall"/><use href="#wall" transform="translate(1440 0) scale(-1 1)"/>
${repeat(55, (i) => `<circle cx="${(i * 307) % 1440}" cy="${(i * i * 79) % 800}" r="${1 + (i % 3)}" fill="currentColor" opacity=".65"/>`)}
</svg>`;
}
