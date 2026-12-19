import * as THREE from 'three';

/**
 * High-definition procedural 2D CanvasTexture library (512x512 crisp detail).
 * Zero external files — every limestone course, wood grain, cobblestone,
 * Judean hillside grass, packed earth path, sand ripple, thatch straw, snow,
 * parchment, and glow sprite is synthesized directly in memory.
 */
export interface ProceduralTextureAtlas {
  stonePlaster: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  cobblestone: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  dirtPath: THREE.CanvasTexture;
  straw: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
  fabric: THREE.CanvasTexture;
  scroll: THREE.CanvasTexture;
  softGlow: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = Math.max(1, Math.min(anisotropy, 16));
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureAtlas {
  const textures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };

  // 1. Crisp 512x512 Dressed Limestone & Plaster
  const stonePlaster = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(101);
    ctx.fillStyle = '#c9b698';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 10;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const cols = 6;
      const colW = 512 / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * colW + offset;
        const tone = Math.floor(182 + rand() * 32);
        ctx.fillStyle = `rgb(${tone}, ${tone - 16}, ${tone - 36})`;
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
        // Subtle bevel highlight & shadow on each stone block
        ctx.fillStyle = 'rgba(255, 245, 225, 0.16)';
        ctx.fillRect(x + 2, y + 2, colW - 4, 3);
        ctx.fillStyle = 'rgba(72, 56, 40, 0.22)';
        ctx.fillRect(x + 2, y + rowH - 5, colW - 4, 3);
      }
    }

    // Fine mineral speckle
    for (let i = 0; i < 2400; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(255, 248, 232, 0.14)' : 'rgba(65, 50, 35, 0.14)';
      ctx.fillRect(x, y, 2, 2);
    }
    return track(finalizeTexture(c, maxAnisotropy, 2, 2));
  })();

  // 2. Crisp 512x512 Rustic Cedar / Timber Planks
  const wood = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(202);
    ctx.fillStyle = '#6c492c';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const y = rand() * 512;
      const h = 1 + rand() * 3.5;
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(38, 22, 11, 0.24)' : 'rgba(155, 110, 68, 0.22)';
      ctx.fillRect(0, y, 512, h);
    }
    // Sharp plank bevel seams
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = 'rgba(24, 13, 6, 0.65)';
      ctx.fillRect(0, y, 512, 3);
      ctx.fillStyle = 'rgba(176, 130, 84, 0.25)';
      ctx.fillRect(0, y + 3, 512, 2);
    }
    return track(finalizeTexture(c, maxAnisotropy, 2, 2));
  })();

  // 3. Sharp 512x512 Cobblestone Street
  const cobblestone = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(303);
    ctx.fillStyle = '#332f2c';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12;
    const cols = 10;
    const cw = 512 / cols;
    const ch = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const ox = ((r % 2) * cw) / 2;
        const x = (col * cw + ox) % 512;
        const y = r * ch;
        const v = Math.floor(88 + rand() * 48);
        const warm = Math.floor(rand() * 14);
        ctx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.65)}, ${v - 5})`;
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, cw - 6, ch - 6, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 245, 230, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    return track(finalizeTexture(c, maxAnisotropy, 7, 7));
  })();

  // 4. Crisp 512x512 Desert Sand Ripples
  const sand = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(404);
    ctx.fillStyle = '#c29b6a';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 8) {
      ctx.strokeStyle =
        y % 16 === 0 ? 'rgba(238, 206, 152, 0.24)' : 'rgba(116, 82, 44, 0.18)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const dy = Math.sin((x / 512) * Math.PI * 2 + y * 0.05) * 4;
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(255,236,198,0.16)' : 'rgba(105,70,35,0.16)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    return track(finalizeTexture(c, maxAnisotropy, 8, 8));
  })();

  // 4b. Crisp 512x512 Judean Hillside Grass & Wild Herbs
  const grass = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(415);
    ctx.fillStyle = '#4e6334';
    ctx.fillRect(0, 0, 512, 512);

    // Soft earthy soil & moss patches
    for (let i = 0; i < 160; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 14 + rand() * 34;
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(98, 122, 62, 0.28)' : 'rgba(62, 74, 38, 0.28)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp grass blades in olive, sage, and meadow greens
    for (let i = 0; i < 4800; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const len = 6 + rand() * 12;
      const lean = (rand() - 0.5) * 6;
      const tone = rand();
      ctx.strokeStyle =
        tone > 0.68
          ? 'rgba(136, 162, 86, 0.65)'
          : tone > 0.34
            ? 'rgba(84, 108, 52, 0.65)'
            : 'rgba(56, 74, 34, 0.62)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - len);
      ctx.stroke();
    }

    // Tiny pale limestone pebbles & wildflower flecks
    for (let i = 0; i < 220; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillStyle =
        rand() > 0.3 ? 'rgba(218, 210, 184, 0.35)' : 'rgba(242, 224, 138, 0.48)';
      ctx.fillRect(x, y, 2.5, 2.5);
    }

    return track(finalizeTexture(c, maxAnisotropy, 10, 10));
  })();

  // 4c. Crisp 512x512 Packed Judean Earth & Limestone Gravel Route
  const dirtPath = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(426);
    ctx.fillStyle = '#8b7454';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 140; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 10 + rand() * 28;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(164, 140, 104, 0.24)' : 'rgba(98, 78, 54, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle limestone gravel speckles & worn wheel tracks
    for (let i = 0; i < 2200; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const s = 1.5 + rand() * 2.5;
      ctx.fillStyle =
        rand() > 0.55 ? 'rgba(214, 198, 168, 0.38)' : 'rgba(72, 56, 40, 0.3)';
      ctx.fillRect(x, y, s, s);
    }

    return track(finalizeTexture(c, maxAnisotropy, 6, 6));
  })();

  // 5. Crisp 512x512 Golden Straw / Thatch
  const straw = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(505);
    ctx.fillStyle = '#ad843e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1900; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const len = 20 + rand() * 44;
      const ang = (rand() - 0.5) * 0.5;
      const tone = rand();
      ctx.strokeStyle =
        tone > 0.65
          ? 'rgba(242, 210, 124, 0.72)'
          : tone > 0.3
            ? 'rgba(176, 134, 62, 0.65)'
            : 'rgba(106, 74, 28, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
    return track(finalizeTexture(c, maxAnisotropy, 3, 3));
  })();

  // 6. Crisp 512x512 Sparkling Winter Snow
  const snow = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRand(606);
    ctx.fillStyle = '#dde8f5';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 10 + rand() * 34;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(255, 255, 255, 0.26)' : 'rgba(182, 204, 232, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    return track(finalizeTexture(c, maxAnisotropy, 6, 6));
  })();

  // 7. Crisp 256x256 Woven Robe Fabric
  const fabric = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#e8e1d5';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 256, 1);
    for (let x = 0; x < 256; x += 4) ctx.fillRect(x, 0, 1, 256);
    return track(finalizeTexture(c, maxAnisotropy, 3, 3));
  })();

  // 8. Crisp 512x512 Imperial Decree Parchment
  const scroll = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#f4e5c0');
    grad.addColorStop(0.5, '#e6cd98');
    grad.addColorStop(1, '#cfa96c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#916326';
    ctx.lineWidth = 7;
    ctx.strokeRect(26, 26, 460, 460);
    ctx.strokeStyle = 'rgba(145, 99, 38, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, 432, 432);
    ctx.fillStyle = '#573616';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAESAR AUGUSTUS', 256, 112);
    ctx.fillStyle = 'rgba(87, 54, 22, 0.75)';
    for (let y = 166; y <= 354; y += 30) {
      const w = y === 354 ? 220 : 340;
      ctx.fillRect(256 - w / 2, y, w, 7);
    }
    ctx.fillStyle = '#a82727';
    ctx.beginPath();
    ctx.arc(256, 424, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d49d46';
    ctx.lineWidth = 4;
    ctx.stroke();
    return track(finalizeTexture(c, maxAnisotropy, 1, 1));
  })();

  // 9. Soft Radial Glow Sprite
  const softGlow = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 252, 232, 1)');
    g.addColorStop(0.28, 'rgba(255, 224, 145, 0.72)');
    g.addColorStop(0.65, 'rgba(245, 180, 82, 0.2)');
    g.addColorStop(1, 'rgba(245, 160, 50, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = finalizeTexture(c, 1, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return track(tex);
  })();

  // 10. Ground Contact Shadow Disc
  const contactShadow = (() => {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(6, 10, 22, 0.56)');
    g.addColorStop(0.55, 'rgba(6, 10, 22, 0.24)');
    g.addColorStop(1, 'rgba(6, 10, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = finalizeTexture(c, 1, 1, 1);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return track(tex);
  })();

  return {
    stonePlaster,
    wood,
    cobblestone,
    sand,
    grass,
    dirtPath,
    straw,
    snow,
    fabric,
    scroll,
    softGlow,
    contactShadow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
