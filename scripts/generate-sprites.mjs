import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const spritesDir = path.join(rootDir, 'public', 'sprites');
const iconsDir = path.join(rootDir, 'public', 'icons');

const OL = '#3a2719'; // soft warm umber outline
const OLG = '#29441a'; // soft dark leaf outline

// Helper for isometric diamond centered at (cx, cy) with half-width hw and half-height hh
function isoDiamond(cx, cy, hw, hh) {
  return `${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}`;
}

function isoTileSvg(topInner, sideLeftFill, sideRightFill, extra = '', defs = '') {
  const cx = 128;
  const cy = 70;
  const hw = 108;
  const hh = 54;
  const depth = 24;
  const topPts = isoDiamond(cx, cy, hw, hh);
  return {
    w: 256,
    h: 160,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="160" viewBox="0 0 256 160">
      <defs>
        <filter id="sh" x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#1a3408" flood-opacity="0.28"/>
        </filter>
        <clipPath id="topClip"><polygon points="${topPts}"/></clipPath>
        ${defs}
      </defs>
      <!-- Ambient occlusion base shadow -->
      <polygon points="${cx},${cy - hh + depth + 6} ${cx + hw + 3},${cy + depth + 4} ${cx},${cy + hh + depth + 6} ${cx - hw - 3},${cy + depth + 4}" fill="#1b3709" opacity="0.26"/>
      <g stroke-linejoin="round" stroke-linecap="round">
        <!-- Left bevel side (sunlit slightly) -->
        <polygon points="${cx - hw},${cy} ${cx},${cy + hh} ${cx},${cy + hh + depth} ${cx - hw},${cy + depth}" fill="${sideLeftFill}" stroke="${OL}" stroke-width="2.5"/>
        <!-- Right bevel side (in shadow) -->
        <polygon points="${cx},${cy + hh} ${cx + hw},${cy} ${cx + hw},${cy + depth} ${cx},${cy + hh + depth}" fill="${sideRightFill}" stroke="${OL}" stroke-width="2.5"/>
        <!-- Top isometric face -->
        <polygon points="${topPts}" fill="url(#topGrad)" stroke="${OL}" stroke-width="2.5"/>
        <g clip-path="url(#topClip)">
          ${topInner}
          <!-- Top-left sunlit rim highlight -->
          <path d="M ${cx - hw + 4} ${cy} L ${cx} ${cy - hh + 3} L ${cx + hw - 4} ${cy}" fill="none" stroke="#fff4d1" stroke-width="3" opacity="0.34"/>
        </g>
        <!-- Crisp rim re-stroke -->
        <polygon points="${topPts}" fill="none" stroke="${OL}" stroke-width="2.5"/>
        ${extra}
      </g>
    </svg>`,
  };
}

function furrowLines(color, hiColor, opacity = 0.55) {
  let out = '';
  for (let i = -3; i <= 3; i++) {
    const ox = i * 16;
    const oy = i * 8;
    out += `<path d="M ${cx0 - 68 + ox * 0.6} ${cy0 + 28 + oy * 0.6} L ${cx0 + 68 + ox * 0.6} ${cy0 - 40 + oy * 0.6}" stroke="${color}" stroke-width="5" stroke-linecap="round" opacity="${opacity}"/>`;
    out += `<path d="M ${cx0 - 66 + ox * 0.6} ${cy0 + 25 + oy * 0.6} L ${cx0 + 66 + ox * 0.6} ${cy0 - 43 + oy * 0.6}" stroke="${hiColor}" stroke-width="2" stroke-linecap="round" opacity="${opacity * 0.65}"/>`;
  }
  return out;
}
const cx0 = 128;
const cy0 = 70;

function pebbles(color, hi, seed = 1) {
  const pts = [
    [90, 62, 5, 3], [148, 48, 4, 2.5], [122, 86, 6, 3.2], [166, 76, 4.5, 2.6],
    [104, 44, 3.8, 2.2], [138, 96, 4.2, 2.4], [74, 78, 3.6, 2], [156, 60, 3.2, 2],
    [118, 66, 3.5, 2.1], [86, 90, 4, 2.2], [174, 68, 3, 1.8], [132, 38, 3.4, 2],
  ];
  return pts.map(([x, y, rx, ry], idx) => {
    const dx = ((idx * 17 + seed * 13) % 7) - 3;
    const dy = ((idx * 11 + seed * 7) % 5) - 2;
    return `<ellipse cx="${x + dx}" cy="${y + dy}" rx="${rx}" ry="${ry}" fill="${color}" opacity="0.65"/><ellipse cx="${x + dx - 1}" cy="${y + dy - 1}" rx="${rx * 0.55}" ry="${ry * 0.45}" fill="${hi}" opacity="0.45"/>`;
  }).join('');
}

function groundSprites() {
  return {
    'ground/empty.png': isoTileSvg(
      `${pebbles('#7f603f', '#b59469', 2)}
       <path d="M52,66 Q82,58 106,70 T152,60 T196,74" fill="none" stroke="#85633f" stroke-width="4" opacity="0.3" stroke-linecap="round"/>
       <g opacity="0.72">
         <path d="M74,64 Q70,52 64,46 M74,64 Q76,50 82,44 M74,64 Q80,55 88,52" fill="none" stroke="#5d9e27" stroke-width="3" stroke-linecap="round"/>
         <path d="M168,62 Q165,52 159,47 M168,62 Q172,50 177,45" fill="none" stroke="#64a82a" stroke-width="2.8" stroke-linecap="round"/>
       </g>
       <ellipse cx="110" cy="60" rx="8" ry="4" fill="#a88c66" opacity="0.7"/>
       <ellipse cx="145" cy="82" rx="10" ry="5" fill="#9a7d56" opacity="0.6"/>`,
      '#9c7548',
      '#7d5a34',
      '',
      `<linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c9a574"/><stop offset="55%" stop-color="#b48a57"/><stop offset="100%" stop-color="#9b7040"/></linearGradient>`
    ),
    'ground/dry.png': isoTileSvg(
      `${furrowLines('#6f4321', '#be844f', 0.58)}
       ${pebbles('#5f3718', '#b77f4d', 4)}
       <!-- dry hairline cracks -->
       <path d="M98,52 L106,62 L101,72 M148,58 L158,66 L154,75" fill="none" stroke="#4f2d14" stroke-width="1.8" opacity="0.55" stroke-linecap="round"/>`,
      '#8d562d',
      '#693b1a',
      '',
      `<linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#b77944"/><stop offset="50%" stop-color="#985d2e"/><stop offset="100%" stop-color="#7c4720"/></linearGradient>`
    ),
    'ground/watered.png': isoTileSvg(
      `${furrowLines('#2f190b', '#7b4f2d', 0.72)}
       ${pebbles('#2c1608', '#8c5d37', 5)}
       <!-- glossy wet sheen pools -->
       <ellipse cx="102" cy="58" rx="22" ry="8" fill="#8fd3ff" opacity="0.16" transform="rotate(-14 102 58)"/>
       <ellipse cx="152" cy="78" rx="18" ry="6" fill="#a8e0ff" opacity="0.14" transform="rotate(-14 152 78)"/>
       <path d="M84,68 C100,60 120,62 138,54" fill="none" stroke="#d9f2ff" stroke-width="2.5" opacity="0.24" stroke-linecap="round"/>`,
      '#4f2b14',
      '#351b0b',
      '',
      `<linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#693a1d"/><stop offset="50%" stop-color="#4e2912"/><stop offset="100%" stop-color="#3a1d0b"/></linearGradient>`
    ),
    'ground/cover_green.png': isoTileSvg(
      `<!-- Rich soil edge around lush green cushion -->
       ${furrowLines('#4f2e15', '#87542c', 0.35)}
       <polygon points="128,25 220,70 128,116 36,70" fill="url(#cushion)" stroke="${OLG}" stroke-width="2.4"/>
       <!-- Soft cushion lobes for classic Colheita Feliz look -->
       <ellipse cx="100" cy="60" rx="28" ry="15" fill="#90df3a" opacity="0.55"/>
       <ellipse cx="136" cy="52" rx="24" ry="12" fill="#9eeb44" opacity="0.5"/>
       <ellipse cx="148" cy="78" rx="26" ry="13" fill="#5da620" opacity="0.45"/>
       <ellipse cx="96" cy="76" rx="22" ry="11" fill="#77c62b" opacity="0.4"/>
       <!-- Tiny clover tufts -->
       <g fill="#b8f861" opacity="0.75">
         <circle cx="88" cy="54" r="3.2"/><circle cx="94" cy="56" r="2.8"/>
         <circle cx="142" cy="48" r="2.8"/><circle cx="148" cy="51" r="2.5"/>
         <circle cx="122" cy="72" r="3.4"/><circle cx="128" cy="75" r="2.6"/>
         <circle cx="164" cy="68" r="2.7"/><circle cx="108" cy="84" r="2.6"/>
       </g>`,
      '#69401f',
      '#4d2c14',
      '',
      `<linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#87542b"/><stop offset="100%" stop-color="#603618"/></linearGradient>
       <linearGradient id="cushion" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#98e63d"/><stop offset="52%" stop-color="#6dc224"/><stop offset="100%" stop-color="#4d9816"/></linearGradient>`
    ),
    'ground/weed.png': isoTileSvg(
      `${pebbles('#654322', '#9c7248', 7)}
       <path d="M58,66 Q80,58 106,70 T170,62" fill="none" stroke="#5b3a1c" stroke-width="3" opacity="0.3"/>`,
      '#78522d',
      '#5b3a1b',
      `<!-- Overgrown weeds and brambles popping out of the soil -->
       <g stroke="${OLG}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
         <path d="M74,80 C62,62 56,48 64,38 C72,48 76,62 80,76 Z" fill="#5da824"/>
         <path d="M78,80 C76,58 76,40 86,30 C92,46 90,62 88,78 Z" fill="#77c62d"/>
         <path d="M84,82 C94,64 108,52 118,48 C110,64 102,74 92,84 Z" fill="#4f941d"/>
         <path d="M142,84 C132,68 128,50 136,40 C144,52 148,66 150,82 Z" fill="#6ab926"/>
         <path d="M148,84 C150,62 154,44 166,34 C170,50 164,66 158,84 Z" fill="#84d233"/>
         <path d="M154,86 C166,70 180,60 190,56 C182,72 172,82 162,88 Z" fill="#569e1f"/>
         <path d="M110,94 C102,78 102,64 110,56 C118,68 120,82 118,94 Z" fill="#72c128"/>
         <path d="M116,96 C126,80 134,70 142,66 C138,80 130,90 124,96 Z" fill="#5da521"/>
         <!-- Little yellow dandelion buds -->
         <circle cx="85" cy="30" r="5" fill="#ffd447"/>
         <circle cx="166" cy="35" r="4.5" fill="#ffe169"/>
       </g>`,
      `<linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9e7142"/><stop offset="100%" stop-color="#764d26"/></linearGradient>`
    ),
    'ground/pest.png': isoTileSvg(
      `${furrowLines('#533015', '#8f5a30', 0.45)}
       <!-- Chewed patches -->
       <ellipse cx="110" cy="68" rx="18" ry="9" fill="#3d220e" opacity="0.45"/>
       <ellipse cx="152" cy="74" rx="14" ry="7" fill="#3d220e" opacity="0.4"/>`,
      '#7a4822',
      '#573014',
      `<!-- Plump cartoon garden worms & crawling beetle -->
       <g stroke="${OL}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
         <!-- Pinkish-green fat caterpillar worm on left edge -->
         <circle cx="82" cy="84" r="7" fill="#a2e042"/>
         <circle cx="91" cy="79" r="7.5" fill="#b4ec50"/>
         <circle cx="101" cy="81" r="7.5" fill="#9fd93f"/>
         <circle cx="110" cy="76" r="8" fill="#c0f262"/>
         <circle cx="113" cy="74" r="1.8" fill="#1e1a12" stroke="none"/>
         <circle cx="108" cy="73" r="1.8" fill="#1e1a12" stroke="none"/>
         <path d="M111,68 L115,61 M106,69 L102,62" fill="none" stroke="${OL}" stroke-width="1.8"/>
         <!-- Little amber ladybug/beetle on right edge -->
         <ellipse cx="164" cy="78" rx="11" ry="8" fill="#ea553a"/>
         <path d="M164,70 L164,86" stroke="${OL}" stroke-width="2"/>
         <circle cx="159" cy="76" r="1.8" fill="${OL}" stroke="none"/>
         <circle cx="169" cy="79" r="1.8" fill="${OL}" stroke="none"/>
         <circle cx="174" cy="75" r="4.5" fill="#2e231c"/>
         <!-- Tiny wiggling worm peeking over front rim -->
         <path d="M126,104 C128,94 136,92 138,100" fill="none" stroke="#ff8f8f" stroke-width="6.5" stroke-linecap="round"/>
         <path d="M126,104 C128,94 136,92 138,100" fill="none" stroke="#ffb3b3" stroke-width="2.5" stroke-linecap="round"/>
       </g>`,
      `<linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#996134"/><stop offset="100%" stop-color="#6e3f1d"/></linearGradient>`
    ),
    'ground/withered.png': isoTileSvg(
      `${furrowLines('#3f3023', '#756250', 0.55)}
       ${pebbles('#3b2d21', '#82715d', 9)}
       <path d="M80,68 L108,58 L120,76 L154,60 L176,72" fill="none" stroke="#2d2219" stroke-width="2" opacity="0.55"/>`,
      '#5d4b3a',
      '#403326',
      `<!-- Dry fallen twigs and grayed dead leaves -->
       <g stroke="${OL}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9">
         <path d="M100,82 C108,66 122,58 134,54" fill="none" stroke="#6c5239" stroke-width="3.5"/>
         <ellipse cx="106" cy="70" rx="10" ry="4.5" transform="rotate(-35 106 70)" fill="#8c7552"/>
         <ellipse cx="128" cy="60" rx="9" ry="4" transform="rotate(28 128 60)" fill="#7e6644"/>
         <ellipse cx="144" cy="76" rx="11" ry="4.5" transform="rotate(-12 144 76)" fill="#967c56"/>
       </g>`,
      `<linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c6854"/><stop offset="55%" stop-color="#5d4c3b"/><stop offset="100%" stop-color="#483a2c"/></linearGradient>`
    ),
  };
}

function cropWrapper(inner, defs = '') {
  return {
    w: 220,
    h: 240,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="240" viewBox="0 0 220 240">
      <defs>
        <radialGradient id="gShadow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#1b2b0a" stop-opacity="0.34"/><stop offset="100%" stop-color="#1b2b0a" stop-opacity="0"/></radialGradient>
        <linearGradient id="leafHi" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a8f04a"/><stop offset="55%" stop-color="#62ba20"/><stop offset="100%" stop-color="#3c8a10"/></linearGradient>
        <linearGradient id="leafMid" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#87dc32"/><stop offset="60%" stop-color="#4ca319"/><stop offset="100%" stop-color="#2e6f0c"/></linearGradient>
        <linearGradient id="leafDead" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a69168"/><stop offset="100%" stop-color="#685537"/></linearGradient>
        ${defs}
      </defs>
      <g stroke-linejoin="round" stroke-linecap="round">
        ${inner}
      </g>
    </svg>`,
  };
}

function sproutStage(scale = 1, twin = true) {
  return `<ellipse cx="110" cy="196" rx="${34 * scale}" ry="${12 * scale}" fill="url(#gShadow)"/>
    <g transform="translate(110 194) scale(${scale})">
      <path d="M-2,0 Q-2,-22 -4,-34" fill="none" stroke="${OLG}" stroke-width="5.5"/>
      <path d="M-2,0 Q-2,-22 -4,-34" fill="none" stroke="#66bd23" stroke-width="2.8"/>
      <path d="M-4,-28 C-20,-42 -36,-34 -34,-20 C-20,-18 -10,-20 -4,-28 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M-3,-26 C12,-46 34,-38 30,-22 C18,-18 6,-20 -3,-26 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      ${twin ? `<g transform="translate(-32, 6) scale(0.72)">
        <path d="M0,0 Q2,-18 0,-28" fill="none" stroke="${OLG}" stroke-width="5"/>
        <path d="M0,0 Q2,-18 0,-28" fill="none" stroke="#72c72a" stroke-width="2.4"/>
        <path d="M0,-24 C-18,-36 -30,-24 -26,-14 C-14,-14 -6,-18 0,-24 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
        <path d="M0,-24 C16,-36 28,-24 24,-14 C12,-14 6,-18 0,-24 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      </g>
      <g transform="translate(34, 4) scale(0.68)">
        <path d="M0,0 Q-2,-18 0,-28" fill="none" stroke="${OLG}" stroke-width="5"/>
        <path d="M0,0 Q-2,-18 0,-28" fill="none" stroke="#72c72a" stroke-width="2.4"/>
        <path d="M0,-24 C-18,-36 -30,-24 -26,-14 C-14,-14 -6,-18 0,-24 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
        <path d="M0,-24 C16,-36 28,-24 24,-14 C12,-14 6,-18 0,-24 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      </g>` : ''}
    </g>`;
}

function sparkleBurst(positions) {
  return positions.map(([x, y, s]) =>
    `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M0,-12 L3,-3 L12,0 L3,3 L0,12 L-3,3 L-12,0 L-3,-3 Z" fill="#fff7b8" stroke="#f0a800" stroke-width="1.4"/>
    </g>`
  ).join('');
}

function wiltedCrop(kind = 'round') {
  return cropWrapper(`
    <ellipse cx="110" cy="198" rx="48" ry="15" fill="url(#gShadow)"/>
    <path d="M98,194 C86,164 62,158 50,174 C68,180 82,188 94,196 Z" fill="url(#leafDead)" stroke="${OL}" stroke-width="2.8"/>
    <path d="M122,194 C138,162 162,158 174,178 C156,182 138,188 126,196 Z" fill="#7a6441" stroke="${OL}" stroke-width="2.8"/>
    <path d="M110,196 C100,156 108,128 134,132 C122,148 118,168 114,196 Z" fill="url(#leafDead)" stroke="${OL}" stroke-width="2.8"/>
    <path d="M110,194 C94,158 76,138 66,144 C78,158 92,174 104,194 Z" fill="#8b744d" stroke="${OL}" stroke-width="2.8"/>
    ${kind === 'tall' ? `<path d="M110,190 Q106,120 144,108 Q132,126 122,144" fill="none" stroke="${OL}" stroke-width="6"/><path d="M110,190 Q106,120 144,108" fill="none" stroke="#9b835b" stroke-width="3"/>` : ''}
    <ellipse cx="110" cy="192" rx="18" ry="10" fill="#8f7d65" stroke="${OL}" stroke-width="2.4" opacity="0.8"/>
  `);
}

function turnipSprites() {
  const bulbGrad = `<radialGradient id="turnipBulb" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#f097f7"/><stop offset="48%" stop-color="#ba5cd0"/><stop offset="72%" stop-color="#f4ebf6"/><stop offset="100%" stop-color="#d7c9dc"/></radialGradient>`;
  return {
    'crops/nabo/stage_1.png': cropWrapper(sproutStage(0.95, true)),
    'crops/nabo/stage_2.png': cropWrapper(`
      <ellipse cx="110" cy="198" rx="46" ry="14" fill="url(#gShadow)"/>
      <path d="M110,192 C86,160 54,146 48,128 C72,130 92,150 108,186 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M110,192 C136,158 168,144 174,126 C150,128 128,150 112,186 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M110,190 C94,150 86,112 96,94 C112,110 116,144 110,190 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M112,190 C122,152 136,120 132,102 C116,118 110,148 112,190 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="190" rx="18" ry="10" fill="url(#turnipBulb)" stroke="${OL}" stroke-width="2.6"/>
    `, bulbGrad),
    'crops/nabo/stage_3.png': cropWrapper(`
      <ellipse cx="110" cy="198" rx="54" ry="16" fill="url(#gShadow)"/>
      <path d="M110,174 C80,140 42,126 36,96 C66,102 90,124 108,166 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="3"/>
      <path d="M110,174 C142,140 180,126 184,96 C154,102 130,124 112,166 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="3"/>
      <path d="M108,168 C88,128 80,78 96,58 C114,76 118,118 110,168 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="3"/>
      <path d="M112,168 C126,128 144,86 138,68 C118,86 110,122 112,168 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="3"/>
      <path d="M74,178 C74,154 146,154 146,178 C146,198 128,208 110,210 C92,208 74,198 74,178 Z" fill="url(#turnipBulb)" stroke="${OL}" stroke-width="3"/>
      <ellipse cx="96" cy="169" rx="10" ry="6" fill="#fff" opacity="0.45" transform="rotate(-24 96 169)"/>
    `, bulbGrad),
    'crops/nabo/ready.png': cropWrapper(`
      <ellipse cx="110" cy="202" rx="64" ry="18" fill="url(#gShadow)"/>
      <!-- Big lush leafy crown -->
      <path d="M110,160 C72,124 30,108 26,74 C60,82 88,108 106,150 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="3"/>
      <path d="M110,160 C148,124 190,108 194,74 C160,82 132,108 114,150 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="3"/>
      <path d="M108,156 C82,110 72,56 92,34 C114,56 120,100 110,156 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="3"/>
      <path d="M112,156 C132,110 150,62 140,42 C118,64 110,104 112,156 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="3"/>
      <path d="M106,152 C100,114 106,70 118,56 C122,82 118,120 112,152 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <!-- Plump glowing purple-white turnip -->
      <path d="M62,172 C62,140 158,140 158,172 C158,198 134,210 110,218 C86,210 62,198 62,172 Z" fill="url(#turnipBulb)" stroke="${OL}" stroke-width="3.2"/>
      <ellipse cx="90" cy="162" rx="14" ry="8" fill="#fff" opacity="0.58" transform="rotate(-24 90 162)"/>
      <circle cx="78" cy="180" r="4" fill="#fff" opacity="0.32"/>
      <!-- Cute side mini-turnip -->
      <path d="M138,188 C138,170 176,170 176,188 C176,202 166,208 157,212 C148,208 138,202 138,188 Z" fill="url(#turnipBulb)" stroke="${OL}" stroke-width="2.8"/>
      ${sparkleBurst([[48, 88, 0.9], [174, 96, 0.8], [156, 46, 0.65]])}
    `, bulbGrad),
    'crops/nabo/withered.png': wiltedCrop('round'),
  };
}

function strawberrySprites() {
  const berryDef = `<radialGradient id="berry" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ff6b7c"/><stop offset="50%" stop-color="#e5243b"/><stop offset="100%" stop-color="#9e0e21"/></radialGradient>`;
  const berry = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0,-12 C13,-12 16,2 0,16 C-16,2 -13,-12 0,-12 Z" fill="url(#berry)" stroke="${OL}" stroke-width="2.4"/>
    <path d="M-9,-11 L-3,-6 L0,-13 L3,-6 L9,-11 L4,-15 L-4,-15 Z" fill="#46a81c" stroke="${OLG}" stroke-width="1.6"/>
    <ellipse cx="-4" cy="-3" rx="3.2" ry="5" fill="#ffb3ba" opacity="0.55" transform="rotate(-16 -4 -3)"/>
    <g fill="#ffe169"><circle cx="4" cy="-2" r="1.2"/><circle cx="-1" cy="4" r="1.2"/><circle cx="6" cy="5" r="1.1"/><circle cx="-6" cy="5" r="1.1"/></g>
  </g>`;
  const bush = (scale = 1) => `<g transform="translate(110 176) scale(${scale})">
    <ellipse cx="-32" cy="-16" rx="30" ry="22" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
    <ellipse cx="34" cy="-16" rx="30" ry="22" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
    <ellipse cx="0" cy="-36" rx="34" ry="26" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
    <ellipse cx="-16" cy="-4" rx="28" ry="18" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
    <ellipse cx="18" cy="-4" rx="26" ry="18" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
  </g>`;
  const blossom = (x, y) => `<g transform="translate(${x} ${y})">
    <circle cx="-5" cy="0" r="4.5" fill="#fffdf6" stroke="${OL}" stroke-width="1.2"/>
    <circle cx="5" cy="0" r="4.5" fill="#fffdf6" stroke="${OL}" stroke-width="1.2"/>
    <circle cx="0" cy="-5" r="4.5" fill="#fffdf6" stroke="${OL}" stroke-width="1.2"/>
    <circle cx="0" cy="5" r="4.5" fill="#fffdf6" stroke="${OL}" stroke-width="1.2"/>
    <circle cx="0" cy="0" r="3.2" fill="#ffcf33"/>
  </g>`;
  return {
    'crops/morango/stage_1.png': cropWrapper(sproutStage(0.9, true)),
    'crops/morango/stage_2.png': cropWrapper(`<ellipse cx="110" cy="198" rx="48" ry="14" fill="url(#gShadow)"/>${bush(0.76)}${blossom(90, 146)}${blossom(132, 152)}`, berryDef),
    'crops/morango/stage_3.png': cropWrapper(`<ellipse cx="110" cy="198" rx="56" ry="16" fill="url(#gShadow)"/>${bush(0.92)}${blossom(112, 126)}${blossom(78, 152)}${berry(94, 174, 0.72)}${berry(136, 168, 0.68)}`, berryDef),
    'crops/morango/ready.png': cropWrapper(`
      <ellipse cx="110" cy="202" rx="64" ry="18" fill="url(#gShadow)"/>
      ${bush(1.06)}
      ${berry(74, 168, 1.05)}
      ${berry(114, 178, 1.15)}
      ${berry(152, 164, 1.05)}
      ${berry(94, 140, 0.92)}
      ${berry(136, 134, 0.92)}
      ${blossom(112, 118)}
      ${sparkleBurst([[48, 114, 0.85], [174, 108, 0.85], [116, 86, 0.7]])}
    `, berryDef),
    'crops/morango/withered.png': wiltedCrop('round'),
  };
}

function cornSprites() {
  const cobDef = `<linearGradient id="cob" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ffe766"/><stop offset="55%" stop-color="#f7b924"/><stop offset="100%" stop-color="#d48c0f"/></linearGradient>`;
  const cob = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
    <ellipse cx="0" cy="0" rx="14" ry="26" fill="url(#cob)" stroke="${OL}" stroke-width="2.6"/>
    <path d="M-8,-18 L8,-18 M-11,-9 L11,-9 M-12,0 L12,0 M-11,9 L11,9 M-8,18 L8,18" stroke="#c97e0a" stroke-width="1.4" opacity="0.65"/>
    <path d="M-15,10 C-18,-4 -12,-14 -6,-10 C-4,4 0,16 -2,28 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.2"/>
    <path d="M15,10 C18,-4 12,-14 6,-10 C4,4 0,16 2,28 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.2"/>
    <ellipse cx="-5" cy="-8" rx="3" ry="9" fill="#fff7b8" opacity="0.5"/>
  </g>`;
  return {
    'crops/milho/stage_1.png': cropWrapper(sproutStage(1.0, false).replace('scale(1)', 'scale(1.05, 1.35)')),
    'crops/milho/stage_2.png': cropWrapper(`
      <ellipse cx="110" cy="198" rx="44" ry="13" fill="url(#gShadow)"/>
      <path d="M108,196 L108,118" stroke="${OLG}" stroke-width="11"/>
      <path d="M108,196 L108,118" stroke="#6ec225" stroke-width="6"/>
      <path d="M106,162 C78,136 52,144 46,162 C68,158 88,162 106,174 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <path d="M110,152 C138,126 164,132 172,152 C148,148 128,152 110,164 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <path d="M108,128 C90,94 74,90 66,104 C82,106 96,118 106,136 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <path d="M108,124 C126,90 144,88 152,102 C134,104 120,116 110,134 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
    `, cobDef),
    'crops/milho/stage_3.png': cropWrapper(`
      <ellipse cx="110" cy="200" rx="50" ry="15" fill="url(#gShadow)"/>
      <path d="M110,198 L110,66" stroke="${OLG}" stroke-width="13"/>
      <path d="M110,198 L110,66" stroke="#78cc2b" stroke-width="7.5"/>
      <!-- Tassels -->
      <path d="M110,68 L98,38 M110,68 L110,32 M110,68 L122,38" stroke="#d4aa3c" stroke-width="4" stroke-linecap="round"/>
      <path d="M106,168 C72,140 42,146 34,168 C64,162 84,168 106,182 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M114,158 C148,130 176,138 186,160 C156,154 134,160 114,174 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M106,128 C72,100 42,104 34,124 C64,120 84,128 106,142 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M114,116 C146,88 176,94 184,116 C156,110 134,116 114,130 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
    `, cobDef),
    'crops/milho/ready.png': cropWrapper(`
      <ellipse cx="110" cy="202" rx="58" ry="16" fill="url(#gShadow)"/>
      <path d="M110,200 L110,56" stroke="${OLG}" stroke-width="14"/>
      <path d="M110,200 L110,56" stroke="#7dd12f" stroke-width="8"/>
      <!-- Golden tassel crown -->
      <path d="M110,60 L92,28 M110,56 L104,22 M110,56 L116,22 M110,60 L128,28" stroke="#f0c441" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Sweeping leaves -->
      <path d="M104,176 C66,148 34,156 26,180 C58,172 82,178 104,190 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M116,166 C154,138 184,146 194,170 C162,162 138,168 116,180 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M104,126 C66,94 34,98 26,120 C58,114 82,124 104,140 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M116,112 C152,82 182,88 192,110 C160,104 136,112 116,128 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <!-- Big golden corn cobs -->
      ${cob(82, 136, -24)}
      ${cob(138, 124, 24)}
      ${cob(110, 152, 0)}
      ${sparkleBurst([[48, 72, 0.85], [174, 68, 0.85], [112, 18, 0.65]])}
    `, cobDef),
    'crops/milho/withered.png': wiltedCrop('tall'),
  };
}

function tomatoSprites() {
  const tomDef = `<radialGradient id="tom" cx="34%" cy="30%" r="70%"><stop offset="0%" stop-color="#ff8364"/><stop offset="48%" stop-color="#eb2d23"/><stop offset="100%" stop-color="#a8130c"/></radialGradient>`;
  const tom = (x, y, r = 16) => `<g transform="translate(${x} ${y})">
    <circle cx="0" cy="0" r="${r}" fill="url(#tom)" stroke="${OL}" stroke-width="2.4"/>
    <path d="M-8,-${r - 2} L-2,-${r - 7} L0,-${r - 1} L3,-${r - 7} L8,-${r - 2} L2,-${r - 1} Z" fill="#3a9215" stroke="${OLG}" stroke-width="1.3"/>
    <ellipse cx="-${r * 0.32}" cy="-${r * 0.3}" rx="${r * 0.25}" ry="${r * 0.16}" fill="#ffd2c9" opacity="0.72" transform="rotate(-25 -${r * 0.32} -${r * 0.3})"/>
  </g>`;
  const stake = `<rect x="104" y="54" width="12" height="148" rx="4" fill="#b8844c" stroke="${OL}" stroke-width="2.5"/><rect x="106" y="56" width="4" height="142" rx="2" fill="#e0b277" opacity="0.6"/>`;
  return {
    'crops/tomate/stage_1.png': cropWrapper(sproutStage(0.95, true)),
    'crops/tomate/stage_2.png': cropWrapper(`
      <ellipse cx="110" cy="198" rx="46" ry="14" fill="url(#gShadow)"/>
      ${stake}
      <ellipse cx="86" cy="154" rx="28" ry="20" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="134" cy="148" rx="28" ry="20" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="108" cy="126" rx="28" ry="22" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <circle cx="94" cy="122" r="5" fill="#ffe14d" stroke="${OL}" stroke-width="1.2"/>
      <circle cx="134" cy="138" r="5" fill="#ffe14d" stroke="${OL}" stroke-width="1.2"/>
    `, tomDef),
    'crops/tomate/stage_3.png': cropWrapper(`
      <ellipse cx="110" cy="200" rx="54" ry="15" fill="url(#gShadow)"/>
      ${stake}
      <ellipse cx="78" cy="154" rx="34" ry="24" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="142" cy="148" rx="34" ry="24" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="116" rx="38" ry="28" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="102" cy="170" rx="32" ry="20" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <circle cx="84" cy="160" r="11" fill="#81cc38" stroke="${OLG}" stroke-width="2.2"/>
      <circle cx="136" cy="156" r="12" fill="#f0823c" stroke="${OL}" stroke-width="2.2"/>
      <circle cx="116" cy="116" r="10" fill="#8bd63e" stroke="${OLG}" stroke-width="2.2"/>
    `, tomDef),
    'crops/tomate/ready.png': cropWrapper(`
      <ellipse cx="110" cy="202" rx="62" ry="17" fill="url(#gShadow)"/>
      ${stake}
      <ellipse cx="72" cy="154" rx="38" ry="26" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="148" cy="148" rx="38" ry="26" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="108" rx="44" ry="30" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="108" cy="166" rx="40" ry="24" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      ${tom(74, 152, 18)}
      ${tom(146, 150, 18)}
      ${tom(110, 174, 20)}
      ${tom(96, 114, 16)}
      ${tom(134, 108, 16)}
      ${sparkleBurst([[44, 104, 0.85], [176, 98, 0.8], [116, 62, 0.65]])}
    `, tomDef),
    'crops/tomate/withered.png': wiltedCrop('tall'),
  };
}

function sunflowerSprites() {
  const petalDef = `<linearGradient id="petal" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff05e"/><stop offset="60%" stop-color="#ffbc14"/><stop offset="100%" stop-color="#e38c00"/></linearGradient>
    <radialGradient id="seedCenter" cx="35%" cy="32%" r="70%"><stop offset="0%" stop-color="#7c4b23"/><stop offset="65%" stop-color="#4e2b10"/><stop offset="100%" stop-color="#321907"/></radialGradient>`;
  let petals = '';
  for (let i = 0; i < 16; i++) {
    const angle = i * 22.5;
    petals += `<ellipse cx="0" cy="-42" rx="11" ry="24" transform="rotate(${angle})" fill="url(#petal)" stroke="${OL}" stroke-width="2.2"/>`;
  }
  return {
    'crops/girassol/stage_1.png': cropWrapper(sproutStage(1.0, false)),
    'crops/girassol/stage_2.png': cropWrapper(`
      <ellipse cx="110" cy="198" rx="44" ry="13" fill="url(#gShadow)"/>
      <path d="M110,196 Q108,150 110,118" fill="none" stroke="${OLG}" stroke-width="11"/>
      <path d="M110,196 Q108,150 110,118" fill="none" stroke="#62ba20" stroke-width="6"/>
      <path d="M106,162 C78,136 52,140 50,164 C70,174 90,170 106,162 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <path d="M114,150 C142,124 168,128 170,152 C150,162 130,158 114,150 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="110" cy="112" rx="16" ry="12" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
    `, petalDef),
    'crops/girassol/stage_3.png': cropWrapper(`
      <ellipse cx="110" cy="200" rx="50" ry="15" fill="url(#gShadow)"/>
      <path d="M110,198 Q106,136 112,86" fill="none" stroke="${OLG}" stroke-width="13"/>
      <path d="M110,198 Q106,136 112,86" fill="none" stroke="#68c124" stroke-width="7.5"/>
      <path d="M106,168 C68,138 38,144 36,174 C60,186 86,180 106,168 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M114,152 C152,122 182,128 184,158 C160,170 134,164 114,152 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <!-- Closed plump golden bud -->
      <circle cx="112" cy="84" r="24" fill="#ffcf33" stroke="${OL}" stroke-width="2.8"/>
      <path d="M88,88 C94,72 106,66 112,80 C118,66 130,72 136,88 C126,108 98,108 88,88 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
    `, petalDef),
    'crops/girassol/ready.png': cropWrapper(`
      <ellipse cx="110" cy="204" rx="56" ry="16" fill="url(#gShadow)"/>
      <path d="M110,202 Q108,148 110,88" fill="none" stroke="${OLG}" stroke-width="14"/>
      <path d="M110,202 Q108,148 110,88" fill="none" stroke="#6cc426" stroke-width="8"/>
      <path d="M104,174 C66,144 34,150 32,180 C58,192 84,186 104,174 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M116,158 C154,128 186,134 188,164 C162,176 136,170 116,158 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <g transform="translate(110 82)">
        ${petals}
        <circle cx="0" cy="0" r="26" fill="url(#seedCenter)" stroke="${OL}" stroke-width="3"/>
        <g fill="#a36c3a" opacity="0.55">
          <circle cx="-10" cy="-8" r="2.2"/><circle cx="0" cy="-12" r="2.2"/><circle cx="10" cy="-7" r="2.2"/>
          <circle cx="-12" cy="4" r="2.2"/><circle cx="-1" cy="2" r="2.2"/><circle cx="10" cy="5" r="2.2"/>
          <circle cx="-5" cy="12" r="2.2"/><circle cx="6" cy="13" r="2.2"/>
        </g>
        <ellipse cx="-8" cy="-10" rx="8" ry="4" fill="#fff2ce" opacity="0.22" transform="rotate(-30 -8 -10)"/>
      </g>
      ${sparkleBurst([[38, 42, 0.9], [182, 48, 0.85], [168, 128, 0.7]])}
    `, petalDef),
    'crops/girassol/withered.png': wiltedCrop('tall'),
  };
}

function animalSprites() {
  const wrap = (w, h, inner, defs = '') => ({
    w,
    h,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs>
        <radialGradient id="aShadow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#1b3409" stop-opacity="0.32"/><stop offset="100%" stop-color="#1b3409" stop-opacity="0"/></radialGradient>
        ${defs}
      </defs>
      <g stroke-linejoin="round" stroke-linecap="round">${inner}</g>
    </svg>`,
  });

  const chickenBody = (ready = false) => wrap(220, 200, `
    <ellipse cx="110" cy="166" rx="56" ry="18" fill="url(#aShadow)"/>
    <!-- Feet -->
    <path d="M92,150 L90,168 M90,168 L80,172 M90,168 L98,173 M126,150 L128,168 M128,168 L118,173 M128,168 L138,171" fill="none" stroke="#ea8f1b" stroke-width="5.5"/>
    <!-- Tail feathers -->
    <path d="M62,118 C40,104 34,82 48,74 C58,86 64,98 68,108 Z" fill="#f7f1de" stroke="${OL}" stroke-width="3"/>
    <path d="M58,128 C34,122 26,102 38,94 C50,104 58,112 64,120 Z" fill="#fffaf0" stroke="${OL}" stroke-width="3"/>
    <!-- Plump body -->
    <ellipse cx="108" cy="118" rx="52" ry="44" fill="url(#henBody)" stroke="${OL}" stroke-width="3.2"/>
    <!-- Head -->
    <circle cx="136" cy="76" r="28" fill="url(#henBody)" stroke="${OL}" stroke-width="3.2"/>
    <!-- Red comb -->
    <path d="M122,52 C122,36 134,34 138,44 C144,32 156,36 154,50 C158,44 166,50 158,60 Z" fill="#eb3b36" stroke="${OL}" stroke-width="2.6"/>
    <!-- Wattle & Beak -->
    <ellipse cx="158" cy="92" rx="6" ry="9" fill="#e53430" stroke="${OL}" stroke-width="2.2"/>
    <path d="M158,76 L178,82 L158,90 Z" fill="#ffad1f" stroke="${OL}" stroke-width="2.6"/>
    <!-- Cute eye & blush -->
    <circle cx="145" cy="73" r="4.5" fill="#2a1d15"/>
    <circle cx="146.5" cy="71.5" r="1.6" fill="#fff"/>
    <ellipse cx="136" cy="84" rx="6.5" ry="3.8" fill="#ffb0b0" opacity="0.72"/>
    <!-- Wing -->
    <path d="M74,116 C78,96 116,96 124,118 C118,136 92,144 74,128 Z" fill="#f0e4c8" stroke="${OL}" stroke-width="2.8"/>
    <path d="M84,118 C92,124 106,124 114,118" fill="none" stroke="#cfbe98" stroke-width="2.5"/>
    ${ready ? `
      <g transform="translate(174 138)">
        <ellipse cx="0" cy="0" rx="18" ry="22" fill="#fffaf0" stroke="${OL}" stroke-width="2.8"/>
        <ellipse cx="-6" cy="-7" rx="5" ry="9" fill="#fff" opacity="0.8" transform="rotate(-15 -6 -7)"/>
      </g>
      ${sparkleBurst([[62, 52, 0.9], [182, 46, 0.9], [188, 108, 0.72]])}
    ` : ''}
  `, `<radialGradient id="henBody" cx="35%" cy="28%" r="72%"><stop offset="0%" stop-color="#ffffff"/><stop offset="68%" stop-color="#fbf2db"/><stop offset="100%" stop-color="#e3d2ae"/></radialGradient>`);

  const cowBody = (ready = false) => wrap(220, 200, `
    <ellipse cx="112" cy="172" rx="70" ry="20" fill="url(#aShadow)"/>
    <!-- Tail -->
    <path d="M46,112 C28,118 24,136 30,148" fill="none" stroke="${OL}" stroke-width="5"/>
    <ellipse cx="30" cy="152" rx="7" ry="10" fill="#463326" stroke="${OL}" stroke-width="2.4"/>
    <!-- Legs (behind body) -->
    <rect x="68" y="132" width="16" height="38" rx="6" fill="#ece0c8" stroke="${OL}" stroke-width="2.8"/>
    <rect x="128" y="134" width="16" height="36" rx="6" fill="#ece0c8" stroke="${OL}" stroke-width="2.8"/>
    <rect x="86" y="134" width="16" height="38" rx="6" fill="#fff8ea" stroke="${OL}" stroke-width="2.8"/>
    <rect x="146" y="130" width="16" height="42" rx="6" fill="#fff8ea" stroke="${OL}" stroke-width="2.8"/>
    <path d="M68,162 h16 v8 h-16 z M128,162 h16 v8 h-16 z M86,164 h16 v8 h-16 z M146,164 h16 v8 h-16 z" fill="#4e3a2b"/>
    <!-- Pink udder -->
    <ellipse cx="106" cy="142" rx="18" ry="11" fill="#ffa8bb" stroke="${OL}" stroke-width="2.4"/>
    <!-- Body -->
    <ellipse cx="106" cy="112" rx="62" ry="42" fill="url(#cowWhite)" stroke="${OL}" stroke-width="3.2"/>
    <!-- Spots -->
    <path d="M68,94 C78,80 100,82 102,98 C94,114 70,114 68,94 Z" fill="#473326"/>
    <path d="M114,120 C124,106 144,110 142,126 C132,138 112,134 114,120 Z" fill="#473326"/>
    <!-- Collar & gold bell -->
    <path d="M140,86 C152,102 160,108 164,114" fill="none" stroke="#d9382e" stroke-width="7"/>
    <circle cx="158" cy="118" r="8" fill="#ffd23d" stroke="${OL}" stroke-width="2.2"/>
    <!-- Ears & Horns (behind head) -->
    <ellipse cx="130" cy="64" rx="13" ry="7" transform="rotate(-24 130 64)" fill="#f0e2c8" stroke="${OL}" stroke-width="2.6"/>
    <ellipse cx="194" cy="62" rx="13" ry="7" transform="rotate(24 194 62)" fill="#f0e2c8" stroke="${OL}" stroke-width="2.6"/>
    <path d="M144,54 C140,38 148,32 152,48 Z M176,52 C180,36 188,36 184,54 Z" fill="#edd39e" stroke="${OL}" stroke-width="2.4"/>
    <!-- Head -->
    <ellipse cx="164" cy="76" rx="34" ry="28" fill="url(#cowWhite)" stroke="${OL}" stroke-width="3.2"/>
    <!-- Patch over eye -->
    <ellipse cx="152" cy="70" rx="12" ry="10" fill="#473326"/>
    <!-- Eyes -->
    <circle cx="154" cy="71" r="3.8" fill="#1e1510"/><circle cx="155" cy="70" r="1.4" fill="#fff"/>
    <circle cx="176" cy="70" r="3.8" fill="#1e1510"/><circle cx="177" cy="69" r="1.4" fill="#fff"/>
    <!-- Pink snout -->
    <ellipse cx="168" cy="90" rx="22" ry="13" fill="#ffadc0" stroke="${OL}" stroke-width="2.8"/>
    <ellipse cx="160" cy="89" rx="3" ry="4" fill="#b3536a"/>
    <ellipse cx="176" cy="89" rx="3" ry="4" fill="#b3536a"/>
    ${ready ? sparkleBurst([[56, 56, 0.9], [198, 40, 0.85], [126, 42, 0.72]]) : ''}
  `, `<radialGradient id="cowWhite" cx="35%" cy="28%" r="72%"><stop offset="0%" stop-color="#ffffff"/><stop offset="70%" stop-color="#f7efe0"/><stop offset="100%" stop-color="#e0d2ba"/></radialGradient>`);

  const nest = wrap(180, 140, `
    <ellipse cx="90" cy="98" rx="70" ry="24" fill="url(#aShadow)"/>
    <ellipse cx="90" cy="84" rx="64" ry="28" fill="#d99f3c" stroke="${OL}" stroke-width="3"/>
    <ellipse cx="90" cy="76" rx="50" ry="18" fill="#a8701d" stroke="${OL}" stroke-width="2.2"/>
    <!-- Straw braids -->
    <path d="M36,78 Q56,102 88,104 T144,82 M44,92 Q74,112 118,102 M38,68 Q72,92 126,76" fill="none" stroke="#ffe07d" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
    <path d="M30,84 L22,74 M150,86 L162,76 M70,108 L64,118 M116,106 L124,116" stroke="#d99f3c" stroke-width="4" stroke-linecap="round"/>
    <!-- Warm eggs inside -->
    <ellipse cx="74" cy="72" rx="14" ry="18" transform="rotate(-12 74 72)" fill="#fff8e8" stroke="${OL}" stroke-width="2.6"/>
    <ellipse cx="104" cy="70" rx="14" ry="18" transform="rotate(14 104 70)" fill="#fffdf7" stroke="${OL}" stroke-width="2.6"/>
    <ellipse cx="89" cy="78" rx="14" ry="18" fill="#fff3d9" stroke="${OL}" stroke-width="2.6"/>
    <ellipse cx="84" cy="70" rx="4" ry="7" fill="#fff" opacity="0.78" transform="rotate(-12 84 70)"/>
  `);

  const metalBucket = (withMilk = false) => wrap(180, 160, `
    <ellipse cx="90" cy="132" rx="52" ry="16" fill="url(#aShadow)"/>
    <!-- Back handle -->
    <path d="M46,66 C46,24 134,24 134,66" fill="none" stroke="#5b6a7a" stroke-width="6"/>
    <!-- Bucket cylinder -->
    <path d="M44,58 L54,126 C56,140 124,140 126,126 L136,58 Z" fill="url(#metal)" stroke="${OL}" stroke-width="3"/>
    <!-- Metal bands -->
    <path d="M48,88 C68,98 112,98 132,88" fill="none" stroke="#627385" stroke-width="4"/>
    <path d="M52,110 C70,118 110,118 128,110" fill="none" stroke="#627385" stroke-width="4"/>
    <!-- Top rim -->
    <ellipse cx="90" cy="58" rx="46" ry="14" fill="#d6e2ec" stroke="${OL}" stroke-width="3"/>
    ${withMilk
      ? `<ellipse cx="90" cy="59" rx="39" ry="10" fill="#ffffff"/>
         <path d="M72,56 C78,48 92,46 100,54 C106,50 118,52 120,60 C112,68 74,68 72,56 Z" fill="#fffef9" stroke="#d9e5f0" stroke-width="1.5"/>
         <path d="M112,66 C116,74 116,84 112,86 C108,84 108,76 112,66 Z" fill="#ffffff" stroke="#d9e5f0" stroke-width="1.2"/>`
      : `<ellipse cx="90" cy="59" rx="38" ry="9" fill="#5e6d7d"/>
         <ellipse cx="90" cy="61" rx="32" ry="6" fill="#d6b46c"/>`}
    <rect x="64" y="68" width="10" height="54" rx="4" fill="#ffffff" opacity="0.34" transform="skewX(5)"/>
  `, `<linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9cb0c2"/><stop offset="28%" stop-color="#eef5fb"/><stop offset="68%" stop-color="#a8bac9"/><stop offset="100%" stop-color="#6f8091"/></linearGradient>`);

  return {
    'animals/galinha/idle.png': chickenBody(false),
    'animals/galinha/ready.png': chickenBody(true),
    'animals/galinha/prop_nest.png': nest,
    'animals/galinha/prop_bucket.png': metalBucket(false),
    'animals/vaca/idle.png': cowBody(false),
    'animals/vaca/ready.png': cowBody(true),
    'animals/vaca/prop_nest.png': wrap(180, 140, `
      <ellipse cx="90" cy="100" rx="74" ry="24" fill="url(#aShadow)"/>
      <path d="M26,90 L88,60 L154,90 L92,120 Z" fill="#e8b84a" stroke="${OL}" stroke-width="3"/>
      <path d="M26,90 L92,120 L92,102 L26,74 Z" fill="#cf982b" stroke="${OL}" stroke-width="2.6"/>
      <path d="M92,120 L154,90 L154,74 L92,102 Z" fill="#b37f1c" stroke="${OL}" stroke-width="2.6"/>
      <path d="M26,74 L88,44 L154,74 L92,102 Z" fill="#f7cf64" stroke="${OL}" stroke-width="2.6"/>
      <path d="M48,64 L112,92 M66,55 L130,83" stroke="#9e6d14" stroke-width="3" opacity="0.65"/>
    `),
    'animals/vaca/prop_bucket.png': metalBucket(true),
  };
}

function propSprites() {
  const house = {
    w: 420,
    h: 340,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="340" viewBox="0 0 420 340">
      <defs>
        <linearGradient id="wallL" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff4da"/><stop offset="100%" stop-color="#e8cfa0"/></linearGradient>
        <linearGradient id="wallR" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#edd5a8"/><stop offset="100%" stop-color="#c9a871"/></linearGradient>
        <linearGradient id="roofL" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ef6746"/><stop offset="60%" stop-color="#d24426"/><stop offset="100%" stop-color="#a83017"/></linearGradient>
        <linearGradient id="roofR" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#cf4023"/><stop offset="100%" stop-color="#8c2511"/></linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b4753d"/><stop offset="100%" stop-color="#7c4b22"/></linearGradient>
      </defs>
      <g stroke-linejoin="round" stroke-linecap="round">
        <!-- Soft base shadow -->
        <polygon points="48,248 214,328 386,242 214,174" fill="#1b3a08" opacity="0.28"/>
        <!-- Wooden porch deck -->
        <polygon points="96,262 214,318 260,296 142,240" fill="#a86d37" stroke="${OL}" stroke-width="3"/>
        <!-- Foundation stones -->
        <polygon points="88,244 214,304 214,288 88,228" fill="#a8a092" stroke="${OL}" stroke-width="3"/>
        <polygon points="214,304 340,244 340,228 214,288" fill="#888072" stroke="${OL}" stroke-width="3"/>
        <!-- Left sunlit wall -->
        <polygon points="88,228 214,288 214,176 88,120" fill="url(#wallL)" stroke="${OL}" stroke-width="3.2"/>
        <!-- Right shaded wall -->
        <polygon points="214,288 340,228 340,120 214,176" fill="url(#wallR)" stroke="${OL}" stroke-width="3.2"/>
        <!-- Cozy chimney + smoke behind gable -->
        <polygon points="274,80 302,68 302,126 274,138" fill="#9c4632" stroke="${OL}" stroke-width="3"/>
        <polygon points="256,70 274,80 274,138 256,128" fill="#c45d45" stroke="${OL}" stroke-width="3"/>
        <polygon points="252,68 278,56 306,68 280,80" fill="#e07c64" stroke="${OL}" stroke-width="3"/>
        <circle cx="288" cy="40" r="11" fill="#fff" opacity="0.72"/>
        <circle cx="304" cy="28" r="14" fill="#fff" opacity="0.55"/>
        <circle cx="322" cy="18" r="9" fill="#fff" opacity="0.4"/>
        <!-- Gable front wall (left side apex) -->
        <polygon points="88,120 214,176 152,68" fill="#ffeed0" stroke="${OL}" stroke-width="3.2"/>
        <!-- Main roofs -->
        <polygon points="152,52 288,112 362,130 214,196" fill="url(#roofR)" stroke="${OL}" stroke-width="3.4"/>
        <polygon points="152,52 288,112 214,196 68,130" fill="url(#roofL)" stroke="${OL}" stroke-width="3.4"/>
        <!-- Shingle row lines on right main slope -->
        <path d="M168,84 L298,144 M186,112 L322,174 M200,142 L344,200" stroke="#8a2311" stroke-width="2.2" opacity="0.45"/>
        <!-- Left gable trim -->
        <path d="M68,130 L152,52 L214,196" fill="none" stroke="#ffd89c" stroke-width="5" opacity="0.55"/>
        <path d="M68,130 L152,52 L214,196" fill="none" stroke="${OL}" stroke-width="3.2"/>
        <!-- Timber ridge beam -->
        <path d="M150,50 L290,112" stroke="#75411c" stroke-width="10"/>
        <path d="M150,50 L290,112" stroke="#e0a25a" stroke-width="3.8"/>
        <!-- Gable inner triangle + round attic window -->
        <polygon points="94,124 206,174 152,78" fill="#ffeed0" stroke="${OL}" stroke-width="2.8"/>
        <circle cx="151" cy="120" r="15" fill="#8bd6f7" stroke="${OL}" stroke-width="3"/>
        <path d="M151,105 V135 M136,120 H166" stroke="#7c4b22" stroke-width="3"/>
        <!-- Arched wooden door -->
        <path d="M138,252 L138,200 C138,184 166,196 166,214 L166,266 Z" fill="url(#wood)" stroke="${OL}" stroke-width="3"/>
        <circle cx="158" cy="236" r="3.5" fill="#ffd94a" stroke="${OL}" stroke-width="1.5"/>
        <!-- Attic window already drawn on gable -->
        <!-- Right wall glowing cozy window + flower box -->
        <polygon points="244,218 286,198 286,162 244,182" fill="#92dafa" stroke="${OL}" stroke-width="3"/>
        <path d="M265,208 V172 M244,200 L286,180" stroke="#7c4b22" stroke-width="3"/>
        <polygon points="238,224 292,198 292,210 238,236" fill="#9c6230" stroke="${OL}" stroke-width="2.6"/>
        <circle cx="250" cy="216" r="6" fill="#ff5e78"/><circle cx="264" cy="209" r="6" fill="#ffe14d"/><circle cx="278" cy="202" r="6" fill="#ff6ca2"/>
        <!-- Side window 2 -->
        <polygon points="300,192 328,178 328,148 300,162" fill="#92dafa" stroke="${OL}" stroke-width="2.8"/>
        <path d="M314,185 V155 M300,177 L328,163" stroke="#7c4b22" stroke-width="2.5"/>
        <!-- Small door awning -->
        <polygon points="122,190 176,216 184,200 130,174" fill="#df5536" stroke="${OL}" stroke-width="2.6"/>
      </g>
    </svg>`,
  };

  const fenceH = {
    w: 180,
    h: 120,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="120" viewBox="0 0 180 120">
      <g stroke="${OL}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">
        <!-- Shadow -->
        <path d="M18,62 L162,108" stroke="#1b3a08" stroke-width="10" opacity="0.24"/>
        <!-- Rails (along +x, +y isometric axis) -->
        <polygon points="22,38 158,82 158,92 22,48" fill="#d9a362"/>
        <polygon points="22,60 158,102 158,110 22,68" fill="#c48c4c"/>
        <!-- Posts -->
        <path d="M18,18 L34,12 L34,76 L18,82 Z" fill="#e6b472"/>
        <polygon points="18,18 26,10 34,12 26,20" fill="#f7cf92"/>
        <path d="M84,38 L98,32 L98,94 L84,100 Z" fill="#e6b472"/>
        <polygon points="84,38 91,30 98,32 91,40" fill="#f7cf92"/>
        <path d="M148,58 L162,52 L162,110 L148,116 Z" fill="#cf9654"/>
        <polygon points="148,58 155,50 162,52 155,60" fill="#f0c384"/>
      </g>
    </svg>`,
  };

  const fenceV = {
    w: 180,
    h: 120,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="120" viewBox="0 0 180 120">
      <g stroke="${OL}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">
        <path d="M18,108 L162,62" stroke="#1b3a08" stroke-width="10" opacity="0.24"/>
        <polygon points="22,82 158,38 158,48 22,92" fill="#c99150"/>
        <polygon points="22,102 158,60 158,68 22,110" fill="#b37b3d"/>
        <path d="M18,52 L32,58 L32,116 L18,110 Z" fill="#cf9654"/>
        <polygon points="18,52 25,50 32,58 25,60" fill="#f0c384"/>
        <path d="M82,32 L96,38 L96,100 L82,94 Z" fill="#deaa68"/>
        <polygon points="82,32 89,30 96,38 89,40" fill="#f7cf92"/>
        <path d="M146,12 L160,18 L160,82 L146,76 Z" fill="#e6b472"/>
        <polygon points="146,12 153,10 160,18 153,20" fill="#f7cf92"/>
      </g>
    </svg>`,
  };

  const sign = {
    w: 140,
    h: 170,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="170" viewBox="0 0 140 170">
      <g stroke="${OL}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <ellipse cx="70" cy="148" rx="34" ry="12" fill="#1b3a08" opacity="0.28" stroke="none"/>
        <!-- Wooden post -->
        <rect x="61" y="76" width="18" height="72" rx="4" fill="#9c6432"/>
        <rect x="64" y="78" width="6" height="66" rx="2" fill="#cf9355" stroke="none"/>
        <!-- Signboard -->
        <path d="M18,36 L112,30 L128,54 L112,82 L18,86 L24,60 Z" fill="#d99f57"/>
        <path d="M22,40 L108,35 L122,54 L108,76 L22,80 Z" fill="#ebb870" stroke="none"/>
        <!-- Wood grain & nails -->
        <path d="M36,52 L96,49 M34,66 L88,63" stroke="#9e6a2e" stroke-width="2.5" opacity="0.6"/>
        <circle cx="32" cy="48" r="2.6" fill="#4f3723" stroke="none"/>
        <circle cx="102" cy="68" r="2.6" fill="#4f3723" stroke="none"/>
        <!-- Tiny sprout emblem -->
        <circle cx="70" cy="58" r="10" fill="#6ac224" stroke="${OLG}" stroke-width="2"/>
        <path d="M70,63 V53" stroke="#fff" stroke-width="2.2"/>
        <path d="M70,56 C64,50 60,54 64,58 M70,56 C76,50 80,54 76,58" fill="none" stroke="#fff" stroke-width="2.2"/>
      </g>
    </svg>`,
  };

  const chest = {
    w: 160,
    h: 150,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="150" viewBox="0 0 160 150">
      <defs>
        <linearGradient id="chestTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d48e44"/><stop offset="100%" stop-color="#8c4f1c"/></linearGradient>
        <linearGradient id="goldBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff07a"/><stop offset="50%" stop-color="#f2b21b"/><stop offset="100%" stop-color="#b87606"/></linearGradient>
      </defs>
      <g stroke="${OL}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <ellipse cx="80" cy="118" rx="58" ry="20" fill="#1b3a08" opacity="0.28" stroke="none"/>
        <!-- Left body -->
        <polygon points="28,88 80,118 80,76 28,48" fill="#a86428"/>
        <!-- Right body -->
        <polygon points="80,118 132,88 132,48 80,76" fill="#7d4618"/>
        <!-- Domed lid -->
        <path d="M24,48 C24,24 58,10 80,22 L134,48 C134,26 106,12 80,22" fill="url(#chestTop)"/>
        <polygon points="24,48 80,76 134,48 80,22" fill="url(#chestTop)"/>
        <!-- Gold straps -->
        <polygon points="44,80 54,86 54,54 44,48" fill="url(#goldBand)" stroke-width="2"/>
        <polygon points="104,104 114,98 114,58 104,64" fill="url(#goldBand)" stroke-width="2"/>
        <!-- Glowing padlock -->
        <rect x="69" y="72" width="22" height="22" rx="4" fill="url(#goldBand)"/>
        <circle cx="80" cy="82" r="3.5" fill="#4f330d" stroke="none"/>
      </g>
    </svg>`,
  };

  return {
    'props/house.png': house,
    'props/fence_h.png': fenceH,
    'props/fence_v.png': fenceV,
    'props/sign.png': sign,
    'props/chest.png': chest,
  };
}

function iconWrap(inner, defs = '') {
  return {
    w: 128,
    h: 128,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
      <defs>
        <filter id="iShadow" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="1" dy="4" stdDeviation="3" flood-color="#1a1208" flood-opacity="0.32"/>
        </filter>
        ${defs}
      </defs>
      <g filter="url(#iShadow)" stroke-linejoin="round" stroke-linecap="round">${inner}</g>
    </svg>`,
  };
}

function toolSprites() {
  return {
    'tools/inspect.png': iconWrap(`
      <g transform="rotate(-12 64 64)">
        <rect x="74" y="74" width="16" height="40" rx="8" transform="rotate(-40 82 94)" fill="#b86b2b" stroke="${OL}" stroke-width="4.5"/>
        <circle cx="54" cy="52" r="30" fill="#a8e8ff" stroke="#5b6d7e" stroke-width="8"/>
        <circle cx="54" cy="52" r="30" fill="none" stroke="${OL}" stroke-width="3.5"/>
        <path d="M36,42 A20,20 0 0 1 60,30" fill="none" stroke="#ffffff" stroke-width="6" opacity="0.8"/>
      </g>
    `),
    'tools/shovel.png': iconWrap(`
      <g transform="rotate(-38 64 64)">
        <rect x="57" y="18" width="14" height="66" rx="7" fill="#d49352" stroke="${OL}" stroke-width="4"/>
        <rect x="44" y="14" width="40" height="12" rx="6" fill="#b37032" stroke="${OL}" stroke-width="4"/>
        <!-- Metal curved blade -->
        <path d="M40,72 L88,72 L84,102 C82,118 46,118 44,102 Z" fill="url(#bl)" stroke="${OL}" stroke-width="4.5"/>
        <path d="M50,76 L58,76 L56,104 C54,108 50,104 50,100 Z" fill="#fff" opacity="0.5"/>
      </g>
    `, `<linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e3eef6"/><stop offset="55%" stop-color="#9cb0c2"/><stop offset="100%" stop-color="#6b7e91"/></linearGradient>`),
    'tools/bag.png': iconWrap(`
      <path d="M46,24 C40,14 54,10 64,22 C74,10 88,14 82,24 L76,38 L52,38 Z" fill="#d9a25f" stroke="${OL}" stroke-width="4"/>
      <path d="M42,38 C20,56 18,108 42,112 L86,112 C110,108 108,56 86,38 Z" fill="url(#sack)" stroke="${OL}" stroke-width="4.5"/>
      <!-- Ribbon tie -->
      <path d="M46,38 L82,38" stroke="#c83f2b" stroke-width="9"/>
      <!-- Green seed label -->
      <circle cx="64" cy="76" r="18" fill="#eaf8cc" stroke="${OLG}" stroke-width="3"/>
      <path d="M64,86 V68" stroke="#3c8a10" stroke-width="4"/>
      <path d="M64,74 C54,64 48,70 56,78 M64,74 C74,64 80,70 72,78" fill="#77cf2d" stroke="${OLG}" stroke-width="2.5"/>
    `, `<linearGradient id="sack" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3c987"/><stop offset="100%" stop-color="#bd8039"/></linearGradient>`),
    'tools/water.png': iconWrap(`
      <!-- Handle cleanly attached to top and back -->
      <path d="M34,62 C12,62 12,92 34,92" fill="none" stroke="${OL}" stroke-width="11"/>
      <path d="M34,62 C12,62 12,92 34,92" fill="none" stroke="#3b88c9" stroke-width="5.5"/>
      <path d="M36,52 C36,24 76,24 76,52" fill="none" stroke="${OL}" stroke-width="11"/>
      <path d="M36,52 C36,24 76,24 76,52" fill="none" stroke="#3b88c9" stroke-width="5.5"/>
      <!-- Spout -->
      <path d="M78,76 L108,42 L114,50 L84,90 Z" fill="#5fb4f5" stroke="${OL}" stroke-width="4"/>
      <ellipse cx="110" cy="46" rx="8" ry="12" transform="rotate(-38 110 46)" fill="#bce6ff" stroke="${OL}" stroke-width="3.5"/>
      <!-- Body -->
      <rect x="30" y="48" width="54" height="58" rx="14" fill="url(#can)" stroke="${OL}" stroke-width="4.5"/>
      <ellipse cx="57" cy="48" rx="22" ry="7" fill="#2b6ca8" stroke="${OL}" stroke-width="3.5"/>
      <rect x="38" y="56" width="10" height="40" rx="5" fill="#fff" opacity="0.38"/>
      <!-- Water drops -->
      <circle cx="118" cy="64" r="4" fill="#63d1ff"/><circle cx="112" cy="76" r="3" fill="#63d1ff"/>
    `, `<linearGradient id="can" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7bc9ff"/><stop offset="100%" stop-color="#2972b8"/></linearGradient>`),
    'tools/weed_remover.png': iconWrap(`
      <g transform="rotate(30 64 64)">
        <rect x="56" y="42" width="16" height="68" rx="8" fill="#d99450" stroke="${OL}" stroke-width="4"/>
        <!-- Fork head -->
        <path d="M36,38 L92,38 L92,48 C92,56 36,56 36,48 Z" fill="#8fa5b8" stroke="${OL}" stroke-width="4"/>
        <path d="M40,38 V16 M56,38 V14 M72,38 V14 M88,38 V16" stroke="#b6cadb" stroke-width="8"/>
        <path d="M40,38 V16 M56,38 V14 M72,38 V14 M88,38 V16" stroke="${OL}" stroke-width="2.6"/>
      </g>
      <!-- Tiny cut leaf -->
      <path d="M22,90 C28,74 44,72 46,84 C38,94 26,96 22,90 Z" fill="#77cf2d" stroke="${OLG}" stroke-width="3"/>
    `),
    'tools/pesticide.png': iconWrap(`
      <!-- Trigger nozzle -->
      <path d="M52,22 L84,22 L92,34 L62,38 L52,38 Z" fill="#ffd942" stroke="${OL}" stroke-width="4"/>
      <path d="M84,28 L104,28" stroke="#75e6ff" stroke-width="5" stroke-dasharray="4 4"/>
      <circle cx="108" cy="24" r="3" fill="#a8f5ff"/><circle cx="110" cy="34" r="3.5" fill="#a8f5ff"/>
      <!-- Bottle -->
      <path d="M46,42 L74,42 L84,62 L84,104 C84,112 36,112 36,104 L36,62 Z" fill="url(#sprayB)" stroke="${OL}" stroke-width="4.5"/>
      <rect x="42" y="66" width="36" height="28" rx="6" fill="#fffdf2" stroke="${OL}" stroke-width="2.6"/>
      <!-- Bug crossed badge -->
      <circle cx="60" cy="80" r="8" fill="#ea4d38"/>
      <path d="M54,86 L66,74" stroke="#fff" stroke-width="3"/>
      <rect x="42" y="48" width="8" height="16" rx="4" fill="#fff" opacity="0.4"/>
    `, `<linearGradient id="sprayB" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#87e858"/><stop offset="100%" stop-color="#36941a"/></linearGradient>`),
    'tools/glove.png': iconWrap(`
      <path d="M42,68 L42,36 C42,26 54,26 54,36 L54,54 L54,24 C54,14 67,14 67,24 L67,52 L67,26 C67,16 80,16 80,26 L80,54 L80,36 C80,26 92,26 92,36 L92,74 C92,98 76,112 58,112 C40,112 24,96 22,74 C20,62 32,58 38,68 Z" fill="url(#glv)" stroke="${OL}" stroke-width="4.5"/>
      <!-- Wrist cuff -->
      <rect x="38" y="96" width="46" height="18" rx="8" fill="#529e21" stroke="${OL}" stroke-width="4"/>
      <path d="M48,38 V62 M61,32 V58 M74,34 V58" stroke="#fff" stroke-width="3" opacity="0.45"/>
    `, `<linearGradient id="glv" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe785"/><stop offset="100%" stop-color="#f0a826"/></linearGradient>`),
  };
}

function hudSprites() {
  return {
    'hud/coin.png': iconWrap(`
      <circle cx="64" cy="64" r="46" fill="url(#coinRim)" stroke="${OL}" stroke-width="5"/>
      <circle cx="64" cy="64" r="35" fill="url(#coinFace)" stroke="#b57005" stroke-width="3"/>
      <path d="M64,38 L71,54 L88,56 L75,68 L78,84 L64,76 L50,84 L53,68 L40,56 L57,54 Z" fill="#fff3a8" stroke="#c98008" stroke-width="2.5"/>
      <path d="M36,42 A34,34 0 0 1 68,26" fill="none" stroke="#ffffff" stroke-width="6" opacity="0.65"/>
    `, `<linearGradient id="coinRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffef7a"/><stop offset="100%" stop-color="#c97d06"/></linearGradient>
        <radialGradient id="coinFace" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fff49c"/><stop offset="65%" stop-color="#ffc21c"/><stop offset="100%" stop-color="#d98904"/></radialGradient>`),
    'hud/xp.png': iconWrap(`
      <path d="M64,14 L79,46 L114,50 L88,74 L95,108 L64,91 L33,108 L40,74 L14,50 L49,46 Z" fill="url(#xpStar)" stroke="${OL}" stroke-width="4.5"/>
      <path d="M64,28 L72,48 L92,50 L76,64 L80,84 L64,74" fill="#fff" opacity="0.32"/>
    `, `<linearGradient id="xpStar" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#87f0ff"/><stop offset="55%" stop-color="#29a7f5"/><stop offset="100%" stop-color="#1966c4"/></linearGradient>`),
    'hud/popularity.png': iconWrap(`
      <path d="M64,108 C24,80 12,56 18,36 C24,18 48,16 64,34 C80,16 104,18 110,36 C116,56 104,80 64,108 Z" fill="url(#heartG)" stroke="${OL}" stroke-width="4.5"/>
      <ellipse cx="42" cy="40" rx="11" ry="6" transform="rotate(-30 42 40)" fill="#fff" opacity="0.62"/>
    `, `<linearGradient id="heartG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff8fb1"/><stop offset="55%" stop-color="#f54275"/><stop offset="100%" stop-color="#c41d4b"/></linearGradient>`),
    'hud/shop.png': iconWrap(`
      <rect x="22" y="54" width="84" height="58" rx="8" fill="#ffe8c2" stroke="${OL}" stroke-width="4.5"/>
      <rect x="44" y="72" width="40" height="40" rx="6" fill="#8ad6f7" stroke="${OL}" stroke-width="3.5"/>
      <!-- Striped awning -->
      <path d="M12,52 L28,22 L100,22 L116,52 Z" fill="#eb4d38" stroke="${OL}" stroke-width="4.5"/>
      <path d="M36,22 L30,52 H48 L52,22 Z M76,22 L80,52 H98 L92,22 Z" fill="#fffaf0"/>
      <path d="M12,52 C12,64 29,64 29,52 C29,64 46,64 46,52 C46,64 64,64 64,52 C64,64 82,64 82,52 C82,64 99,64 99,52 C99,64 116,64 116,52" fill="#eb4d38" stroke="${OL}" stroke-width="3.5"/>
    `),
    'hud/warehouse.png': iconWrap(`
      <polygon points="14,60 64,20 114,60 114,110 14,110" fill="#c9462c" stroke="${OL}" stroke-width="4.5"/>
      <path d="M8,62 L64,16 L120,62" fill="none" stroke="#ffd89c" stroke-width="8"/>
      <path d="M8,62 L64,16 L120,62" fill="none" stroke="${OL}" stroke-width="4"/>
      <rect x="34" y="64" width="60" height="46" rx="4" fill="#9c5c2c" stroke="${OL}" stroke-width="4"/>
      <path d="M34,64 L94,110 M94,64 L34,110" stroke="#f7e2be" stroke-width="5"/>
      <rect x="52" y="38" width="24" height="16" rx="3" fill="#ffe169" stroke="${OL}" stroke-width="3"/>
    `),
    'hud/neighbors.png': iconWrap(`
      <circle cx="46" cy="48" r="20" fill="#ffd9a8" stroke="${OL}" stroke-width="4"/>
      <path d="M18,108 C18,78 74,78 74,108 Z" fill="#68c934" stroke="${OL}" stroke-width="4"/>
      <circle cx="84" cy="44" r="20" fill="#ffe4bf" stroke="${OL}" stroke-width="4"/>
      <path d="M54,108 C54,76 112,76 112,108 Z" fill="#3da8e8" stroke="${OL}" stroke-width="4"/>
      <!-- Straw hat -->
      <ellipse cx="84" cy="28" rx="26" ry="7" fill="#f7cb5e" stroke="${OL}" stroke-width="3.5"/>
      <path d="M68,26 C70,12 98,12 100,26 Z" fill="#ffe085" stroke="${OL}" stroke-width="3.5"/>
    `),
    'hud/decor.png': iconWrap(`
      <path d="M26,104 L64,22 L102,104 Z" fill="#f79f24" opacity="0.22"/>
      <!-- Cute paint palette / flower decor icon -->
      <path d="M64,18 C96,18 114,42 110,70 C106,96 86,108 66,106 C54,104 52,92 60,84 C64,78 58,72 50,74 C32,78 16,66 20,46 C24,28 42,18 64,18 Z" fill="#ffe3b3" stroke="${OL}" stroke-width="4.5"/>
      <circle cx="44" cy="44" r="9" fill="#ff5470" stroke="${OL}" stroke-width="2.5"/>
      <circle cx="68" cy="36" r="9" fill="#ffcf33" stroke="${OL}" stroke-width="2.5"/>
      <circle cx="90" cy="50" r="9" fill="#5fd12a" stroke="${OL}" stroke-width="2.5"/>
      <circle cx="84" cy="78" r="9" fill="#3ea8f5" stroke="${OL}" stroke-width="2.5"/>
    `),
  };
}

function pwaIcon(size, maskable = false) {
  const pad = maskable ? 56 : 16;
  return {
    w: size,
    h: size,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#87d8ff"/><stop offset="56%" stop-color="#dff6ff"/><stop offset="57%" stop-color="#96e03f"/><stop offset="100%" stop-color="#4e9c17"/></linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff744d"/><stop offset="100%" stop-color="#c43419"/></linearGradient>
      </defs>
      <rect x="0" y="0" width="512" height="512" rx="${maskable ? 0 : 112}" fill="url(#bg)"/>
      <circle cx="386" cy="116" r="56" fill="#ffdf4d" stroke="#f09e05" stroke-width="8"/>
      <g transform="translate(${pad * 0.2}, ${pad * 0.2})">
        <!-- Cozy green hills -->
        <ellipse cx="140" cy="340" rx="180" ry="70" fill="#77cc29"/>
        <ellipse cx="380" cy="336" rx="190" ry="76" fill="#5fb31d"/>
        <!-- Isometric soil patch -->
        <polygon points="256,334 398,402 256,470 114,402" fill="#824c22" stroke="${OL}" stroke-width="10"/>
        <polygon points="256,356 364,402 256,448 148,402" fill="#633616"/>
        <!-- Happy giant sunflower -->
        <path d="M256,406 Q254,300 256,226" fill="none" stroke="${OLG}" stroke-width="26" stroke-linecap="round"/>
        <path d="M256,406 Q254,300 256,226" fill="none" stroke="#6ec724" stroke-width="14" stroke-linecap="round"/>
        <path d="M248,342 C180,290 120,300 124,354 C170,376 218,364 248,342 Z" fill="#80d92e" stroke="${OLG}" stroke-width="10"/>
        <path d="M264,316 C332,264 390,274 388,328 C342,350 294,338 264,316 Z" fill="#64bc20" stroke="${OLG}" stroke-width="10"/>
        <g transform="translate(256 210)">
          ${Array.from({ length: 14 }, (_, i) => `<ellipse cx="0" cy="-76" rx="22" ry="44" transform="rotate(${i * (360 / 14)})" fill="#ffd429" stroke="${OL}" stroke-width="8"/>`).join('')}
          <circle cx="0" cy="0" r="52" fill="#6b3e1a" stroke="${OL}" stroke-width="10"/>
          <circle cx="-16" cy="-8" r="7" fill="#fff"/>
          <circle cx="16" cy="-8" r="7" fill="#fff"/>
          <path d="M-18,14 Q0,30 18,14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
        </g>
      </g>
    </svg>`,
  };
}

const allSprites = {
  ...groundSprites(),
  ...turnipSprites(),
  ...strawberrySprites(),
  ...cornSprites(),
  ...tomatoSprites(),
  ...sunflowerSprites(),
  ...animalSprites(),
  ...propSprites(),
  ...toolSprites(),
  ...hudSprites(),
};

function findChrome() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome/Edge executable found.');
}

async function waitForJson(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return res.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function main() {
  const chromePath = findChrome();
  const port = 9333;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hf-sprites-'));
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--disable-gpu-sandbox',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0];
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve);
      ws.addEventListener('error', reject);
    });
    const cdp = new CDP(ws);
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });

    const jobs = [
      ...Object.entries(allSprites).map(([rel, spec]) => ({
        out: path.join(spritesDir, rel),
        ...spec,
        transparent: true,
      })),
      { out: path.join(iconsDir, 'icon-192.png'), ...pwaIcon(192, false), transparent: true },
      { out: path.join(iconsDir, 'icon-512.png'), ...pwaIcon(512, false), transparent: true },
      { out: path.join(iconsDir, 'icon-maskable-512.png'), ...pwaIcon(512, true), transparent: false },
    ];

    for (const job of jobs) {
      fs.mkdirSync(path.dirname(job.out), { recursive: true });
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: job.w,
        height: job.h,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await cdp.send('Emulation.setDefaultBackgroundColorOverride', {
        color: job.transparent ? { r: 0, g: 0, b: 0, a: 0 } : { r: 150, g: 224, b: 63, a: 1 },
      });
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;width:${job.w}px;height:${job.h}px;}</style></head><body>${job.svg}</body></html>`;
      await cdp.send('Page.setDocumentContent', {
        frameId: pageTarget.id,
        html,
      });
      // Give Chromium a frame to paint
      await cdp.send('Runtime.evaluate', { expression: 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))', awaitPromise: true });
      const { data } = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 0, width: job.w, height: job.h, scale: 1 },
        captureBeyondViewport: false,
      });
      fs.writeFileSync(job.out, Buffer.from(data, 'base64'));
    }

    ws.close();
    console.log(`Generated ${jobs.length} PNG assets successfully!`);
  } finally {
    chrome.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
