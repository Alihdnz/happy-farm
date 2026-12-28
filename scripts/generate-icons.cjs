const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const output = path.join(__dirname, '..', 'public', 'icons');
fs.mkdirSync(output, { recursive: true });
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(data) { let c = 0xffffffff; for (const byte of data) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(name, data) { const type = Buffer.from(name); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([type, data]))); return Buffer.concat([len, type, data, crc]); }
function png(size, maskable) {
  const pixels = Buffer.alloc(size * size * 4);
  const scale = size / 192;
  const circle = (x, y, cx, cy, r, color) => { if ((x-cx)**2+(y-cy)**2 <= r*r) return color; return null; };
  const ellipse = (x, y, cx, cy, rx, ry, angle, color) => { const dx=x-cx,dy=y-cy,c=Math.cos(angle),s=Math.sin(angle); const u=dx*c+dy*s,v=-dx*s+dy*c; return u*u/(rx*rx)+v*v/(ry*ry)<=1 ? color : null; };
  const insideRound = (x,y,l,t,r,b,rad) => { if(x<l||x>=r||y<t||y>=b)return false; const cx=x<l+rad?l+rad:x>r-rad?r-rad:x,cy=y<t+rad?t+rad:y>b-rad?b-rad:y; return (x-cx)**2+(y-cy)**2<=rad**2||((x>=l+rad&&x<r-rad)||(y>=t+rad&&y<b-rad)); };
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const px=x/scale,py=y/scale; let color=[237,247,233,255];
    const pad=maskable?16:0;
    if (insideRound(px,py,pad,pad,192-pad,192-pad,maskable?31:38)) color=[227,241,216,255];
    if (py>130 && (!maskable || py<178)) color=[119,174,105,255];
    let hit=circle(px,py,145,46,18,[246,190,80,255]); if(hit) color=hit;
    const stemColor=[60,122,69,255];
    if (Math.abs(px-96)<5 && py>69 && py<151) color=stemColor;
    hit=ellipse(px,py,76,91,26,12,-.55,[91,157,83,255]) || ellipse(px,py,116,111,29,13,.56,[112,175,92,255]) || ellipse(px,py,79,126,18,9,-.58,[113,173,90,255]);
    if(hit) color=hit;
    const i=(y*size+x)*4; pixels[i]=color[0];pixels[i+1]=color[1];pixels[i+2]=color[2];pixels[i+3]=color[3];
  }
  const rows=Buffer.alloc((size*4+1)*size);for(let y=0;y<size;y++)pixels.copy(rows,y*(size*4+1)+1,y*size*4,(y+1)*size*4);
  const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
for (const [name,size,maskable] of [['icon-192.png',192,false],['icon-512.png',512,false],['icon-maskable-512.png',512,true]]) fs.writeFileSync(path.join(output,name),png(size,maskable));
