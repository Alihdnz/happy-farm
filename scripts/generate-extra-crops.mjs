import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const spritesDir = path.join(rootDir, 'public', 'sprites');

const OL = '#3a2719';
const OLG = '#29441a';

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
      <g stroke-linejoin="round" stroke-linecap="round">${inner}</g>
    </svg>`,
  };
}

function sparkleBurst(positions) {
  return positions
    .map(
      ([x, y, s]) =>
        `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0,-12 L3,-3 L12,0 L3,3 L0,12 L-3,3 L-12,0 L-3,-3 Z" fill="#fff7b8" stroke="#f0a800" stroke-width="1.4"/></g>`
    )
    .join('');
}

function sprout(scale = 0.95) {
  return `<ellipse cx="110" cy="198" rx="${34 * scale}" ry="${12 * scale}" fill="url(#gShadow)"/>
    <g transform="translate(110 194) scale(${scale})">
      <path d="M-2,0 Q-2,-22 -4,-34" fill="none" stroke="${OLG}" stroke-width="5.5"/>
      <path d="M-2,0 Q-2,-22 -4,-34" fill="none" stroke="#66bd23" stroke-width="2.8"/>
      <path d="M-4,-28 C-20,-42 -36,-34 -34,-20 C-20,-18 -10,-20 -4,-28 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M-3,-26 C12,-46 34,-38 30,-22 C18,-18 6,-20 -3,-26 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
    </g>`;
}

function wilted(tall = false) {
  return cropWrapper(`
    <ellipse cx="110" cy="198" rx="48" ry="15" fill="url(#gShadow)"/>
    <path d="M98,194 C86,164 62,158 50,174 C68,180 82,188 94,196 Z" fill="url(#leafDead)" stroke="${OL}" stroke-width="2.8"/>
    <path d="M122,194 C138,162 162,158 174,178 C156,182 138,188 126,196 Z" fill="#7a6441" stroke="${OL}" stroke-width="2.8"/>
    <path d="M110,196 C100,156 108,128 134,132 C122,148 118,168 114,196 Z" fill="url(#leafDead)" stroke="${OL}" stroke-width="2.8"/>
    ${tall ? `<path d="M110,190 Q106,120 144,108" fill="none" stroke="${OL}" stroke-width="6"/><path d="M110,190 Q106,120 144,108" fill="none" stroke="#9b835b" stroke-width="3"/>` : ''}
    <ellipse cx="110" cy="192" rx="18" ry="10" fill="#8f7d65" stroke="${OL}" stroke-width="2.4" opacity="0.8"/>
  `);
}

function melonSprites() {
  const def = `<radialGradient id="wm" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#7ce043"/><stop offset="60%" stop-color="#2e8c20"/><stop offset="100%" stop-color="#195912"/></radialGradient>`;
  const melon = (x, y, rx, ry) => `<g transform="translate(${x} ${y})">
    <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="url(#wm)" stroke="${OL}" stroke-width="3"/>
    <path d="M-${rx * 0.45},-${ry * 0.85} Q-${rx * 0.2},0 -${rx * 0.45},${ry * 0.85} M0,-${ry * 0.98} V${ry * 0.98} M${rx * 0.45},-${ry * 0.85} Q${rx * 0.2},0 ${rx * 0.45},${ry * 0.85}" fill="none" stroke="#18470e" stroke-width="4" opacity="0.55"/>
    <ellipse cx="-${rx * 0.32}" cy="-${ry * 0.32}" rx="${rx * 0.24}" ry="${ry * 0.16}" fill="#d8ffab" opacity="0.52" transform="rotate(-24 -${rx * 0.32} -${ry * 0.32})"/>
  </g>`;
  return {
    'crops/melancia/stage_1.png': cropWrapper(sprout(0.95)),
    'crops/melancia/stage_2.png': cropWrapper(`
      <ellipse cx="110" cy="198" rx="54" ry="15" fill="url(#gShadow)"/>
      <path d="M52,184 Q92,158 140,176 T178,166" fill="none" stroke="#4ea31d" stroke-width="6"/>
      <ellipse cx="76" cy="168" rx="22" ry="14" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="122" cy="162" rx="24" ry="15" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="152" cy="176" rx="20" ry="13" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <circle cx="96" cy="154" r="6" fill="#ffdf4a" stroke="${OL}" stroke-width="1.5"/>
    `, def),
    'crops/melancia/stage_3.png': cropWrapper(`
      <ellipse cx="110" cy="198" rx="60" ry="17" fill="url(#gShadow)"/>
      <path d="M44,186 Q96,144 166,184" fill="none" stroke="#4a991c" stroke-width="7"/>
      <ellipse cx="66" cy="164" rx="28" ry="18" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="154" cy="166" rx="28" ry="18" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="112" cy="144" rx="26" ry="18" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      ${melon(110, 178, 30, 22)}
    `, def),
    'crops/melancia/ready.png': cropWrapper(`
      <ellipse cx="110" cy="202" rx="68" ry="19" fill="url(#gShadow)"/>
      <ellipse cx="60" cy="158" rx="30" ry="18" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="160" cy="158" rx="30" ry="18" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="136" rx="32" ry="20" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      ${melon(102, 174, 42, 32)}
      <!-- Juicy slice in front -->
      <g transform="translate(148 184) rotate(16)">
        <path d="M-28,0 A28,28 0 0 0 28,0 Z" fill="#1f6e18" stroke="${OL}" stroke-width="2.8"/>
        <path d="M-22,0 A22,22 0 0 0 22,0 Z" fill="#f73b54"/>
        <circle cx="-8" cy="8" r="2" fill="#291b12"/><circle cx="0" cy="12" r="2" fill="#291b12"/><circle cx="9" cy="8" r="2" fill="#291b12"/>
      </g>
      ${sparkleBurst([[48, 114, 0.9], [174, 110, 0.85], [110, 92, 0.72]])}
    `, def),
    'crops/melancia/withered.png': wilted(false),
  };
}

function grapeSprites() {
  const def = `<radialGradient id="grp" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#c882ff"/><stop offset="55%" stop-color="#7c2ec4"/><stop offset="100%" stop-color="#48107a"/></radialGradient>`;
  const trellis = `<path d="M62,200 V72 M158,200 V72 M48,88 H172 M56,132 H164" stroke="#8f5a2c" stroke-width="10"/><path d="M62,200 V72 M158,200 V72 M48,88 H172" stroke="#c98e52" stroke-width="4"/>`;
  const bunch = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    ${[[-12,0],[0,0],[12,0],[-7,11],[6,11],[0,22]].map(([gx, gy]) => `<circle cx="${gx}" cy="${gy}" r="9" fill="url(#grp)" stroke="${OL}" stroke-width="2.2"/><circle cx="${gx-3}" cy="${gy-3}" r="2.6" fill="#f0d4ff" opacity="0.65"/>`).join('')}
  </g>`;
  return {
    'crops/uva/stage_1.png': cropWrapper(sprout(0.95)),
    'crops/uva/stage_2.png': cropWrapper(`<ellipse cx="110" cy="200" rx="52" ry="14" fill="url(#gShadow)"/>${trellis}
      <ellipse cx="80" cy="112" rx="28" ry="20" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="140" cy="108" rx="28" ry="20" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="110" cy="86" rx="30" ry="22" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
    `, def),
    'crops/uva/stage_3.png': cropWrapper(`<ellipse cx="110" cy="200" rx="56" ry="15" fill="url(#gShadow)"/>${trellis}
      <ellipse cx="76" cy="96" rx="34" ry="24" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="144" cy="96" rx="34" ry="24" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="76" rx="36" ry="24" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      ${bunch(92, 126, 0.72)}${bunch(130, 132, 0.68)}
    `, def),
    'crops/uva/ready.png': cropWrapper(`<ellipse cx="110" cy="202" rx="60" ry="16" fill="url(#gShadow)"/>${trellis}
      <ellipse cx="72" cy="94" rx="38" ry="26" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="148" cy="94" rx="38" ry="26" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="70" rx="40" ry="26" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      ${bunch(78, 120, 1.05)}${bunch(142, 118, 1.05)}${bunch(110, 140, 1.15)}
      ${sparkleBurst([[40, 74, 0.85], [180, 70, 0.85], [110, 32, 0.68]])}
    `, def),
    'crops/uva/withered.png': wilted(true),
  };
}

function orangeSprites() {
  const def = `<radialGradient id="org" cx="34%" cy="28%" r="70%"><stop offset="0%" stop-color="#ffd05c"/><stop offset="55%" stop-color="#ff8519"/><stop offset="100%" stop-color="#c94f00"/></radialGradient>`;
  const fruit = (x, y, r = 15) => `<g transform="translate(${x} ${y})">
    <circle cx="0" cy="0" r="${r}" fill="url(#org)" stroke="${OL}" stroke-width="2.4"/>
    <ellipse cx="-${r * 0.3}" cy="-${r * 0.3}" rx="${r * 0.28}" ry="${r * 0.16}" fill="#fff1bd" opacity="0.7" transform="rotate(-24 -${r * 0.3} -${r * 0.3})"/>
    <ellipse cx="2" cy="-${r - 1}" rx="6" ry="3" fill="#46a31c" stroke="${OLG}" stroke-width="1.4"/>
  </g>`;
  const trunk = `<rect x="98" y="132" width="24" height="72" rx="8" fill="#8f5829" stroke="${OL}" stroke-width="3"/><rect x="102" y="136" width="7" height="62" rx="3" fill="#c9894f" opacity="0.55"/>`;
  return {
    'crops/laranja/stage_1.png': cropWrapper(sprout(0.95)),
    'crops/laranja/stage_2.png': cropWrapper(`<ellipse cx="110" cy="202" rx="44" ry="13" fill="url(#gShadow)"/>
      <rect x="103" y="148" width="14" height="54" rx="5" fill="#915a2b" stroke="${OL}" stroke-width="2.8"/>
      <ellipse cx="110" cy="126" rx="36" ry="30" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
    `, def),
    'crops/laranja/stage_3.png': cropWrapper(`<ellipse cx="110" cy="202" rx="52" ry="15" fill="url(#gShadow)"/>${trunk}
      <ellipse cx="78" cy="116" rx="36" ry="28" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="142" cy="116" rx="36" ry="28" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="90" rx="46" ry="36" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <circle cx="90" cy="108" r="9" fill="#97d938" stroke="${OLG}" stroke-width="2"/>
      <circle cx="132" cy="96" r="10" fill="#ffb638" stroke="${OL}" stroke-width="2"/>
    `, def),
    'crops/laranja/ready.png': cropWrapper(`<ellipse cx="110" cy="204" rx="58" ry="17" fill="url(#gShadow)"/>${trunk}
      <ellipse cx="72" cy="114" rx="42" ry="32" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="148" cy="114" rx="42" ry="32" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="84" rx="52" ry="40" fill="url(#leafHi)" stroke="${OLG}" stroke-width="3"/>
      ${fruit(76, 114, 15)}${fruit(144, 112, 15)}${fruit(110, 126, 17)}${fruit(94, 76, 14)}${fruit(132, 74, 14)}
      ${sparkleBurst([[38, 66, 0.85], [182, 62, 0.85], [112, 26, 0.7]])}
    `, def),
    'crops/laranja/withered.png': wilted(true),
  };
}

function pineappleSprites() {
  const def = `<linearGradient id="pine" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffe866"/><stop offset="55%" stop-color="#f5a818"/><stop offset="100%" stop-color="#b86b04"/></linearGradient>`;
  const crown = (s = 1) => `<g transform="scale(${s})">
    <path d="M0,0 C-18,-26 -38,-32 -42,-16 C-24,-14 -12,-4 0,0 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
    <path d="M0,0 C18,-26 38,-32 42,-16 C24,-14 12,-4 0,0 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
    <path d="M0,0 C-14,-36 -18,-56 0,-64 C18,-56 14,-36 0,0 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
    <path d="M0,0 C-24,-34 -26,-52 -12,-48 C-6,-30 -4,-14 0,0 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.4"/>
    <path d="M0,0 C24,-34 26,-52 12,-48 C6,-30 4,-14 0,0 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.4"/>
  </g>`;
  return {
    'crops/abacaxi/stage_1.png': cropWrapper(sprout(0.95)),
    'crops/abacaxi/stage_2.png': cropWrapper(`<ellipse cx="110" cy="200" rx="48" ry="14" fill="url(#gShadow)"/>
      <g transform="translate(110 190)">${crown(1.15)}</g>
    `, def),
    'crops/abacaxi/stage_3.png': cropWrapper(`<ellipse cx="110" cy="202" rx="54" ry="15" fill="url(#gShadow)"/>
      <path d="M106,192 C66,164 34,158 26,180 C58,186 84,192 106,196 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M114,192 C154,164 186,158 194,180 C162,186 136,192 114,196 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <g transform="translate(110 132)">${crown(1.05)}</g>
      <ellipse cx="110" cy="166" rx="28" ry="34" fill="#c2b034" stroke="${OL}" stroke-width="3"/>
      <path d="M90,148 L130,184 M130,148 L90,184 M84,168 L136,168" stroke="#7d6e12" stroke-width="2" opacity="0.55"/>
    `, def),
    'crops/abacaxi/ready.png': cropWrapper(`<ellipse cx="110" cy="204" rx="60" ry="17" fill="url(#gShadow)"/>
      <path d="M104,194 C60,162 28,158 20,184 C56,190 82,196 104,198 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="3"/>
      <path d="M116,194 C160,162 192,158 200,184 C164,190 138,196 116,198 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="3"/>
      <g transform="translate(110 116)">${crown(1.25)}</g>
      <ellipse cx="110" cy="162" rx="38" ry="44" fill="url(#pine)" stroke="${OL}" stroke-width="3.2"/>
      <path d="M80,142 L140,186 M140,142 L80,186 M76,164 L144,164 M90,126 L132,198 M130,126 L88,198" stroke="#9e5a00" stroke-width="2.4" opacity="0.52"/>
      <ellipse cx="94" cy="144" rx="9" ry="16" fill="#fff7b8" opacity="0.45" transform="rotate(-14 94 144)"/>
      ${sparkleBurst([[44, 92, 0.9], [176, 86, 0.85], [112, 30, 0.72]])}
    `, def),
    'crops/abacaxi/withered.png': wilted(true),
  };
}

function mangoSprites() {
  const def = `<linearGradient id="mng" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff6b57"/><stop offset="45%" stop-color="#ffbe26"/><stop offset="100%" stop-color="#7fd43b"/></linearGradient>`;
  const mango = (x, y, rot, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <path d="M0,-20 C16,-20 22,0 14,16 C8,26 -10,24 -14,12 C-20,-4 -12,-20 0,-20 Z" fill="url(#mng)" stroke="${OL}" stroke-width="2.6"/>
    <ellipse cx="-6" cy="-6" rx="4" ry="8" fill="#fff3c4" opacity="0.58" transform="rotate(-15 -6 -6)"/>
  </g>`;
  const trunk = `<rect x="96" y="130" width="28" height="74" rx="9" fill="#824c22" stroke="${OL}" stroke-width="3"/><rect x="102" y="134" width="8" height="66" rx="3" fill="#b8783e" opacity="0.55"/>`;
  return {
    'crops/manga/stage_1.png': cropWrapper(sprout(0.95)),
    'crops/manga/stage_2.png': cropWrapper(`<ellipse cx="110" cy="202" rx="44" ry="13" fill="url(#gShadow)"/>
      <rect x="102" y="144" width="16" height="58" rx="6" fill="#854f24" stroke="${OL}" stroke-width="2.8"/>
      <ellipse cx="110" cy="122" rx="38" ry="30" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
    `, def),
    'crops/manga/stage_3.png': cropWrapper(`<ellipse cx="110" cy="202" rx="54" ry="15" fill="url(#gShadow)"/>${trunk}
      <ellipse cx="74" cy="112" rx="38" ry="28" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="146" cy="112" rx="38" ry="28" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="84" rx="50" ry="38" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      ${mango(88, 120, -14, 0.7)}${mango(132, 114, 16, 0.7)}
    `, def),
    'crops/manga/ready.png': cropWrapper(`<ellipse cx="110" cy="204" rx="62" ry="18" fill="url(#gShadow)"/>${trunk}
      <ellipse cx="68" cy="110" rx="44" ry="32" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="152" cy="110" rx="44" ry="32" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="78" rx="56" ry="42" fill="url(#leafHi)" stroke="${OLG}" stroke-width="3"/>
      ${mango(72, 116, -18, 0.95)}${mango(148, 114, 18, 0.95)}${mango(110, 128, 4, 1.05)}${mango(102, 74, -8, 0.85)}
      ${sparkleBurst([[38, 62, 0.9], [182, 56, 0.85], [116, 22, 0.72]])}
    `, def),
    'crops/manga/withered.png': wilted(true),
  };
}

function roseSprites() {
  const def = `<radialGradient id="roseG" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#ff8ea4"/><stop offset="55%" stop-color="#e32248"/><stop offset="100%" stop-color="#8f0c28"/></radialGradient>`;
  const bloom = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <circle cx="0" cy="0" r="22" fill="url(#roseG)" stroke="${OL}" stroke-width="2.6"/>
    <path d="M-12,-4 C-8,-14 8,-14 12,-4 C14,8 -2,16 -10,8 C-14,2 -6,-6 2,-4 C8,-2 8,6 2,6" fill="none" stroke="#ffd2dc" stroke-width="3"/>
  </g>`;
  return {
    'crops/rosa/stage_1.png': cropWrapper(sprout(0.95)),
    'crops/rosa/stage_2.png': cropWrapper(`<ellipse cx="110" cy="200" rx="46" ry="14" fill="url(#gShadow)"/>
      <path d="M110,198 V116" stroke="${OLG}" stroke-width="10"/><path d="M110,198 V116" stroke="#5db51d" stroke-width="5"/>
      <ellipse cx="82" cy="156" rx="22" ry="12" transform="rotate(-24 82 156)" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="138" cy="148" rx="22" ry="12" transform="rotate(24 138 148)" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <ellipse cx="110" cy="108" rx="14" ry="18" fill="#d92b4e" stroke="${OL}" stroke-width="2.6"/>
    `, def),
    'crops/rosa/stage_3.png': cropWrapper(`<ellipse cx="110" cy="200" rx="52" ry="15" fill="url(#gShadow)"/>
      <ellipse cx="76" cy="150" rx="30" ry="22" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="144" cy="148" rx="30" ry="22" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="126" rx="32" ry="24" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      ${bloom(88, 122, 0.78)}${bloom(134, 134, 0.76)}
    `, def),
    'crops/rosa/ready.png': cropWrapper(`<ellipse cx="110" cy="202" rx="60" ry="17" fill="url(#gShadow)"/>
      <ellipse cx="70" cy="152" rx="36" ry="24" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="150" cy="150" rx="36" ry="24" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <ellipse cx="110" cy="124" rx="40" ry="28" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      ${bloom(74, 126, 0.96)}${bloom(146, 124, 0.96)}${bloom(110, 92, 1.18)}${bloom(110, 152, 0.92)}
      ${sparkleBurst([[40, 82, 0.9], [180, 78, 0.85], [112, 42, 0.7]])}
    `, def),
    'crops/rosa/withered.png': wilted(true),
  };
}

function tulipSprites() {
  const def = `<linearGradient id="tlp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffb8eb"/><stop offset="55%" stop-color="#eb499f"/><stop offset="100%" stop-color="#9e1b63"/></linearGradient>
    <linearGradient id="tlp2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff07a"/><stop offset="100%" stop-color="#f29b18"/></linearGradient>`;
  const cup = (x, y, grad = 'tlp', s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <path d="M-20,-10 C-22,20 22,20 20,-10 L12,-28 L4,-14 L0,-32 L-4,-14 L-12,-28 Z" fill="url(#${grad})" stroke="${OL}" stroke-width="2.6"/>
    <ellipse cx="-7" cy="-2" rx="4" ry="10" fill="#fff" opacity="0.38"/>
  </g>`;
  return {
    'crops/tulipa/stage_1.png': cropWrapper(sprout(0.95)),
    'crops/tulipa/stage_2.png': cropWrapper(`<ellipse cx="110" cy="200" rx="42" ry="13" fill="url(#gShadow)"/>
      <path d="M108,198 Q90,152 72,130 C92,138 106,158 110,198 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.6"/>
      <path d="M112,198 Q132,152 150,130 C130,138 116,158 110,198 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.6"/>
      <path d="M110,196 V112" stroke="${OLG}" stroke-width="9"/><path d="M110,196 V112" stroke="#62ba20" stroke-width="4.5"/>
    `, def),
    'crops/tulipa/stage_3.png': cropWrapper(`<ellipse cx="110" cy="200" rx="50" ry="14" fill="url(#gShadow)"/>
      <path d="M106,198 Q78,144 62,118 C88,132 104,158 110,198 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M114,198 Q142,144 158,118 C132,132 116,158 110,198 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M110,196 V94" stroke="${OLG}" stroke-width="10"/><path d="M110,196 V94" stroke="#6ac224" stroke-width="5"/>
      ${cup(110, 92, 'tlp', 0.9, 0)}
    `, def),
    'crops/tulipa/ready.png': cropWrapper(`<ellipse cx="110" cy="204" rx="58" ry="16" fill="url(#gShadow)"/>
      <path d="M104,200 Q68,148 48,120 C78,134 98,162 108,200 Z" fill="url(#leafMid)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M116,200 Q152,148 172,120 C142,134 122,162 112,200 Z" fill="url(#leafHi)" stroke="${OLG}" stroke-width="2.8"/>
      <path d="M90,198 L72,110 M110,198 V82 M130,198 L148,108" stroke="${OLG}" stroke-width="10"/>
      <path d="M90,198 L72,110 M110,198 V82 M130,198 L148,108" stroke="#6ac224" stroke-width="5"/>
      ${cup(70, 108, 'tlp2', 0.92, -14)}
      ${cup(150, 106, 'tlp2', 0.92, 14)}
      ${cup(110, 82, 'tlp', 1.18, 0)}
      ${sparkleBurst([[40, 62, 0.85], [180, 60, 0.85], [110, 26, 0.72]])}
    `, def),
    'crops/tulipa/withered.png': wilted(true),
  };
}

function lavenderSprites() {
  const def = `<linearGradient id="lav" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e1b3ff"/><stop offset="55%" stop-color="#9b5de5"/><stop offset="100%" stop-color="#5e2ea6"/></linearGradient>`;
  const stalk = (x, topY, rot = 0) => `<g transform="translate(${x} 196) rotate(${rot})">
    <path d="M0,0 V-${196 - topY}" stroke="${OLG}" stroke-width="7"/>
    <path d="M0,0 V-${196 - topY}" stroke="#62a84b" stroke-width="3.2"/>
    ${Array.from({ length: 6 }, (_, i) => `<ellipse cx="${i % 2 ? 5 : -5}" cy="-${196 - topY - i * 11}" rx="8" ry="6" fill="url(#lav)" stroke="${OL}" stroke-width="1.8"/>`).join('')}
    <ellipse cx="0" cy="-${196 - topY + 6}" rx="6.5" ry="9" fill="#e5bfff" stroke="${OL}" stroke-width="1.8"/>
  </g>`;
  return {
    'crops/lavanda/stage_1.png': cropWrapper(sprout(0.92)),
    'crops/lavanda/stage_2.png': cropWrapper(`<ellipse cx="110" cy="200" rx="44" ry="13" fill="url(#gShadow)"/>
      ${Array.from({ length: 5 }, (_, i) => `<path d="M110,198 Q${74 + i * 18},150 ${66 + i * 22},128" fill="none" stroke="${OLG}" stroke-width="6"/><path d="M110,198 Q${74 + i * 18},150 ${66 + i * 22},128" fill="none" stroke="#76b85c" stroke-width="3"/>`).join('')}
    `, def),
    'crops/lavanda/stage_3.png': cropWrapper(`<ellipse cx="110" cy="200" rx="52" ry="15" fill="url(#gShadow)"/>
      ${stalk(90, 96, -10)}${stalk(110, 78, 0)}${stalk(130, 98, 10)}
    `, def),
    'crops/lavanda/ready.png': cropWrapper(`<ellipse cx="110" cy="202" rx="60" ry="17" fill="url(#gShadow)"/>
      ${stalk(74, 102, -18)}${stalk(92, 76, -8)}${stalk(110, 58, 0)}${stalk(128, 76, 8)}${stalk(146, 102, 18)}
      <path d="M78,162 Q110,182 142,162" fill="none" stroke="#d49cff" stroke-width="6" opacity="0.7"/>
      ${sparkleBurst([[42, 74, 0.9], [178, 72, 0.85], [110, 26, 0.72]])}
    `, def),
    'crops/lavanda/withered.png': wilted(true),
  };
}

const allExtra = {
  ...melonSprites(),
  ...grapeSprites(),
  ...orangeSprites(),
  ...pineappleSprites(),
  ...mangoSprites(),
  ...roseSprites(),
  ...tulipSprites(),
  ...lavenderSprites(),
};

function findChrome() {
  for (const c of [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ]) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('No Chrome/Edge found.');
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
  throw new Error(`Timeout waiting for ${url}`);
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
  const port = 9338;
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hf-extra-'));
  const chrome = spawn(
    findChrome(),
    ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, '--no-first-run', '--disable-gpu-sandbox', 'about:blank'],
    { stdio: 'ignore' }
  );

  try {
    const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0];
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    const cdp = new CDP(ws);
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });

    const jobs = Object.entries(allExtra);
    for (const [rel, spec] of jobs) {
      const out = path.join(spritesDir, rel);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: spec.w, height: spec.h, deviceScaleFactor: 1, mobile: false });
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;width:${spec.w}px;height:${spec.h}px;}</style></head><body>${spec.svg}</body></html>`;
      await cdp.send('Page.setDocumentContent', { frameId: pageTarget.id, html });
      await cdp.send('Runtime.evaluate', { expression: 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))', awaitPromise: true });
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: spec.w, height: spec.h, scale: 1 } });
      fs.writeFileSync(out, Buffer.from(data, 'base64'));
    }

    ws.close();
    console.log(`Generated ${jobs.length} extra fruit & flower PNG sprites!`);
  } finally {
    chrome.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
