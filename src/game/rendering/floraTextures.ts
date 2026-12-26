import type Phaser from 'phaser';
import {createSeededRandom} from './noise';

/**
 * Generates high-detail painterly 2D Canvas textures for Amazonian flora & props.
 * Trees are split into trunk (depth-sorted with player) and canopy (wind-swayed,
 * gently fades when the player walks beneath it for clear visibility).
 */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function addCanvasTexture(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) return;
  scene.textures.addCanvas(key, canvas);
}

function paintLeafCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  baseColor: string,
  highlightColor: string,
  shadowColor: string,
  count: number,
  rng: () => number,
): void {
  // Deep shadow underside
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d + ry * 0.14;
    const r = 14 + rng() * 20;
    ctx.fillStyle = shadowColor;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.15, r * 0.85, a * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mid canopy foliage puffs
  for (let i = 0; i < count + 8; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 0.94;
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    const r = 12 + rng() * 19;
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.12, r * 0.82, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sunlit top-left highlights (matching golden hour key light)
  for (let i = 0; i < Math.floor(count * 0.72); i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 0.76;
    const x = cx + Math.cos(a) * rx * d - rx * 0.12;
    const y = cy + Math.sin(a) * ry * d - ry * 0.18;
    const r = 8 + rng() * 13;
    ctx.fillStyle = highlightColor;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.1, r * 0.75, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function registerFloraTextures(scene: Phaser.Scene): void {
  const rng = createSeededRandom(77312);

  // 1. Sumaúma Trunk (flaring buttress roots + mossy bark)
  {
    const [c, ctx] = makeCanvas(220, 220);
    // Soft root contact shadow
    const sh = ctx.createRadialGradient(110, 178, 12, 110, 178, 86);
    sh.addColorStop(0, 'rgba(6, 18, 10, 0.52)');
    sh.addColorStop(1, 'rgba(6, 18, 10, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 90, 220, 130);

    // Flaring buttress roots
    ctx.fillStyle = '#4e3927';
    ctx.beginPath();
    ctx.moveTo(86, 56);
    ctx.quadraticCurveTo(80, 130, 32, 182);
    ctx.quadraticCurveTo(60, 172, 74, 152);
    ctx.quadraticCurveTo(68, 185, 84, 198);
    ctx.quadraticCurveTo(100, 175, 110, 162);
    ctx.quadraticCurveTo(124, 182, 136, 198);
    ctx.quadraticCurveTo(148, 178, 146, 152);
    ctx.quadraticCurveTo(166, 176, 188, 184);
    ctx.quadraticCurveTo(142, 128, 134, 56);
    ctx.closePath();
    ctx.fill();

    // Sunlit bark side
    const barkGrad = ctx.createLinearGradient(68, 0, 148, 0);
    barkGrad.addColorStop(0, '#785a3e');
    barkGrad.addColorStop(0.42, '#5c432d');
    barkGrad.addColorStop(1, '#312116');
    ctx.fillStyle = barkGrad;
    ctx.beginPath();
    ctx.moveTo(86, 48);
    ctx.quadraticCurveTo(84, 125, 62, 178);
    ctx.quadraticCurveTo(108, 162, 158, 176);
    ctx.quadraticCurveTo(136, 125, 134, 48);
    ctx.closePath();
    ctx.fill();

    // Bark fissures & moss accents
    ctx.strokeStyle = 'rgba(28, 18, 12, 0.52)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const ox = 86 + i * 5.8;
      ctx.beginPath();
      ctx.moveTo(ox, 62 + rng() * 14);
      ctx.bezierCurveTo(ox - 5 + rng() * 10, 108, ox - 8 + rng() * 16, 145, ox + (ox - 110) * 0.5, 178);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(72, 118, 52, 0.52)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(86 + rng() * 48, 108 + rng() * 58, 6 + rng() * 8, 4 + rng() * 5, rng(), 0, Math.PI * 2);
      ctx.fill();
    }
    addCanvasTexture(scene, 'sumauma_trunk', c);
  }

  // 2. Sumaúma Canopy (lush multi-tiered crown)
  {
    const [c, ctx] = makeCanvas(280, 220);
    paintLeafCluster(ctx, 140, 124, 106, 70, '#1f5e34', '#4da14c', '#10331d', 28, rng);
    paintLeafCluster(ctx, 122, 92, 82, 54, '#2d7a40', '#78bf56', '#174727', 22, rng);
    paintLeafCluster(ctx, 166, 106, 62, 42, '#246c3a', '#64b04e', '#133a21', 16, rng);
    // Subtle sunlit golden leaf flecks
    ctx.fillStyle = 'rgba(182, 214, 96, 0.45)';
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.ellipse(60 + rng() * 130, 44 + rng() * 80, 4 + rng() * 4, 2.5 + rng() * 2, rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    addCanvasTexture(scene, 'sumauma_canopy', c);
  }

  // 3. Castanheira Trunk
  {
    const [c, ctx] = makeCanvas(160, 190);
    const sh = ctx.createRadialGradient(80, 156, 8, 80, 156, 64);
    sh.addColorStop(0, 'rgba(6, 18, 10, 0.48)');
    sh.addColorStop(1, 'rgba(6, 18, 10, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(10, 90, 140, 100);

    const g = ctx.createLinearGradient(58, 0, 102, 0);
    g.addColorStop(0, '#6c4d34');
    g.addColorStop(0.5, '#523a27');
    g.addColorStop(1, '#2d1e14');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 48);
    ctx.quadraticCurveTo(64, 128, 44, 166);
    ctx.quadraticCurveTo(80, 156, 116, 166);
    ctx.quadraticCurveTo(96, 128, 96, 48);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(24, 16, 10, 0.46)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const ox = 66 + i * 5.2;
      ctx.beginPath();
      ctx.moveTo(ox, 54);
      ctx.quadraticCurveTo(ox + (rng() - 0.5) * 8, 115, ox + (ox - 80) * 0.4, 162);
      ctx.stroke();
    }
    addCanvasTexture(scene, 'castanheira_trunk', c);
  }

  // 4. Castanheira Canopy
  {
    const [c, ctx] = makeCanvas(220, 180);
    paintLeafCluster(ctx, 110, 98, 82, 56, '#23693a', '#5ca950', '#113820', 22, rng);
    paintLeafCluster(ctx, 94, 74, 58, 40, '#308546', '#85c75c', '#184e29', 16, rng);
    addCanvasTexture(scene, 'castanheira_canopy', c);
  }

  // 5. Amazon Palm (Açaizeiro / Buriti) Trunk + Fronds
  {
    const [c, ctx] = makeCanvas(120, 190);
    const sh = ctx.createRadialGradient(60, 166, 6, 60, 166, 44);
    sh.addColorStop(0, 'rgba(6, 18, 10, 0.45)');
    sh.addColorStop(1, 'rgba(6, 18, 10, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(10, 120, 100, 70);

    // Gently curved ringed trunk
    ctx.strokeStyle = '#6c5840';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(62, 166);
    ctx.quadraticCurveTo(46, 106, 62, 42);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(42, 32, 22, 0.45)';
    ctx.lineWidth = 2;
    for (let t = 0.08; t < 0.94; t += 0.08) {
      const px = (1 - t) * (1 - t) * 62 + 2 * (1 - t) * t * 46 + t * t * 62;
      const py = (1 - t) * (1 - t) * 166 + 2 * (1 - t) * t * 106 + t * t * 42;
      ctx.beginPath();
      ctx.moveTo(px - 6, py);
      ctx.lineTo(px + 6, py + 1.5);
      ctx.stroke();
    }
    addCanvasTexture(scene, 'palm_trunk', c);

    // Palm crown of feathered fronds
    const [fc, fctx] = makeCanvas(210, 180);
    const cx = 105;
    const cy = 90;
    const fronds = 9;
    for (let i = 0; i < fronds; i++) {
      const angle = (i / fronds) * Math.PI * 2 + 0.15;
      const len = 64 + (i % 2) * 14;
      fctx.save();
      fctx.translate(cx, cy);
      fctx.rotate(angle);
      fctx.strokeStyle = '#2d6e32';
      fctx.lineWidth = 3;
      fctx.beginPath();
      fctx.moveTo(0, 0);
      fctx.quadraticCurveTo(len * 0.55, -8, len, 10);
      fctx.stroke();

      // Leaflets along frond spine
      for (let d = 10; d < len - 4; d += 5) {
        const w = Math.sin((d / len) * Math.PI) * 18;
        fctx.fillStyle = d % 10 === 0 ? '#4ca046' : '#2a763a';
        fctx.beginPath();
        fctx.moveTo(d, -2 + (d / len) * 6);
        fctx.lineTo(d + 5, -w - 2);
        fctx.lineTo(d + 7, 1 + (d / len) * 6);
        fctx.fill();

        fctx.fillStyle = d % 10 === 0 ? '#2f823f' : '#1b5328';
        fctx.beginPath();
        fctx.moveTo(d, 0 + (d / len) * 6);
        fctx.lineTo(d + 4, w + 4);
        fctx.lineTo(d + 7, 3 + (d / len) * 6);
        fctx.fill();
      }
      fctx.restore();
    }
    // Center crown heart & subtle açaí berries
    fctx.fillStyle = '#3b2434';
    fctx.beginPath();
    fctx.arc(cx + 4, cy + 5, 5, 0, Math.PI * 2);
    fctx.fill();
    fctx.fillStyle = '#5bb052';
    fctx.beginPath();
    fctx.arc(cx, cy, 8, 0, Math.PI * 2);
    fctx.fill();
    addCanvasTexture(scene, 'palm_canopy', fc);
  }

  // 6. Giant Fern (Samambaia)
  {
    const [c, ctx] = makeCanvas(96, 86);
    const cx = 48;
    const cy = 54;
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.92;
      const len = 34 + (i % 2) * 8;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#3a8c42' : '#2a6d33';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -10, len, -2);
      ctx.quadraticCurveTo(len * 0.5, 9, 0, 2);
      ctx.fill();
      ctx.strokeStyle = '#6ec25a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(len - 4, -1);
      ctx.stroke();
      ctx.restore();
    }
    addCanvasTexture(scene, 'flora_fern', c);
  }

  // 7. Tropical Bush
  {
    const [c, ctx] = makeCanvas(104, 80);
    ctx.fillStyle = 'rgba(8, 22, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(52, 54, 40, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    paintLeafCluster(ctx, 52, 42, 34, 22, '#246c38', '#5aad4e', '#11371f', 12, rng);
    addCanvasTexture(scene, 'flora_bush', c);
  }

  // 8. Bromeliad (vibrant rainforest flower accent)
  {
    const [c, ctx] = makeCanvas(76, 68);
    const cx = 38;
    const cy = 40;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? '#2f7a3d' : '#4a9846';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(16, -6, 28, -2);
      ctx.quadraticCurveTo(16, 6, 0, 2);
      ctx.fill();
      ctx.restore();
    }
    // Red-amber bromeliad bloom
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - 0.3;
      ctx.fillStyle = i % 2 === 0 ? '#cf4c3a' : '#e88b3a';
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * 4 - 2, 7, 3.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    addCanvasTexture(scene, 'flora_bromeliad', c);
  }

  // 9. Mossy Boulders
  {
    const [c, ctx] = makeCanvas(96, 76);
    ctx.fillStyle = 'rgba(10, 20, 12, 0.42)';
    ctx.beginPath();
    ctx.ellipse(48, 52, 36, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(22, 16, 74, 58);
    grad.addColorStop(0, '#8d9286');
    grad.addColorStop(0.55, '#5d635c');
    grad.addColorStop(1, '#363b36');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(16, 46);
    ctx.quadraticCurveTo(16, 20, 44, 16);
    ctx.quadraticCurveTo(72, 14, 80, 38);
    ctx.quadraticCurveTo(80, 56, 52, 58);
    ctx.quadraticCurveTo(22, 60, 16, 46);
    ctx.closePath();
    ctx.fill();

    // Moss cap on top-left
    ctx.fillStyle = 'rgba(72, 128, 56, 0.72)';
    ctx.beginPath();
    ctx.ellipse(38, 25, 18, 9, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(128, 178, 86, 0.5)';
    ctx.beginPath();
    ctx.ellipse(34, 23, 10, 4, -0.25, 0, Math.PI * 2);
    ctx.fill();
    addCanvasTexture(scene, 'prop_rock_large', c);

    const [sc, sctx] = makeCanvas(56, 44);
    sctx.fillStyle = 'rgba(10, 20, 12, 0.35)';
    sctx.beginPath();
    sctx.ellipse(28, 29, 18, 9, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = '#6d726a';
    sctx.beginPath();
    sctx.ellipse(28, 24, 16, 11, -0.1, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = 'rgba(94, 144, 70, 0.55)';
    sctx.beginPath();
    sctx.ellipse(24, 19, 8, 4, -0.2, 0, Math.PI * 2);
    sctx.fill();
    addCanvasTexture(scene, 'prop_rock_small', sc);
  }

  // 10. Fallen Hollow Log & Stump
  {
    const [c, ctx] = makeCanvas(132, 64);
    ctx.fillStyle = 'rgba(10, 18, 10, 0.42)';
    ctx.beginPath();
    ctx.ellipse(66, 44, 54, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(0, 18, 0, 46);
    g.addColorStop(0, '#7c593b');
    g.addColorStop(0.5, '#583d27');
    g.addColorStop(1, '#302014');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(14, 18, 102, 28, 12);
    ctx.fill();

    // Hollow dark opening on right end
    ctx.fillStyle = '#21150d';
    ctx.beginPath();
    ctx.ellipse(110, 32, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8b6848';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Moss patches on log
    ctx.fillStyle = 'rgba(72, 132, 56, 0.72)';
    ctx.beginPath();
    ctx.ellipse(46, 22, 18, 6, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(84, 24, 10, 5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    addCanvasTexture(scene, 'prop_log_fallen', c);

    // Tree Stump
    const [stc, stctx] = makeCanvas(72, 64);
    stctx.fillStyle = 'rgba(10, 18, 10, 0.42)';
    stctx.beginPath();
    stctx.ellipse(36, 44, 26, 12, 0, 0, Math.PI * 2);
    stctx.fill();
    stctx.fillStyle = '#563c27';
    stctx.beginPath();
    stctx.moveTo(18, 28);
    stctx.lineTo(14, 46);
    stctx.quadraticCurveTo(36, 52, 58, 46);
    stctx.lineTo(54, 28);
    stctx.closePath();
    stctx.fill();
    stctx.fillStyle = '#b99364';
    stctx.beginPath();
    stctx.ellipse(36, 28, 18, 10, 0, 0, Math.PI * 2);
    stctx.fill();
    stctx.strokeStyle = '#805f3c';
    stctx.lineWidth = 1.4;
    stctx.beginPath();
    stctx.ellipse(36, 28, 12, 6.5, 0, 0, Math.PI * 2);
    stctx.stroke();
    addCanvasTexture(scene, 'prop_stump', stc);
  }

  // 11. Vitória-Régia (Giant Amazon Lily Pads)
  {
    const drawPad = (withFlower: boolean) => {
      const [c, ctx] = makeCanvas(88, 72);
      ctx.fillStyle = 'rgba(6, 30, 32, 0.42)';
      ctx.beginPath();
      ctx.ellipse(46, 40, 34, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(38, 32, 4, 44, 36, 34);
      grad.addColorStop(0, '#59a652');
      grad.addColorStop(0.78, '#2d7a3e');
      grad.addColorStop(1, '#1d532a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(44, 36, 32, 22, 0, 0.14, Math.PI * 2 - 0.12);
      ctx.lineTo(44, 36);
      ctx.closePath();
      ctx.fill();

      // Upturned rim
      ctx.strokeStyle = '#7fc26a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(44, 36, 31, 21, 0, 0.14, Math.PI * 2 - 0.12);
      ctx.stroke();

      // Radial ribs
      ctx.strokeStyle = 'rgba(130, 198, 102, 0.45)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 8; i++) {
        const a = 0.4 + i * 0.72;
        ctx.beginPath();
        ctx.moveTo(44, 36);
        ctx.lineTo(44 + Math.cos(a) * 28, 36 + Math.sin(a) * 19);
        ctx.stroke();
      }

      if (withFlower) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.fillStyle = i % 2 === 0 ? '#fceef2' : '#f2c8d8';
          ctx.beginPath();
          ctx.ellipse(44 + Math.cos(a) * 6, 34 + Math.sin(a) * 4, 6.5, 3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#e8b94f';
        ctx.beginPath();
        ctx.arc(44, 34, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return c;
    };
    addCanvasTexture(scene, 'prop_lilypad_giant', drawPad(false));
    addCanvasTexture(scene, 'prop_lilypad_flower', drawPad(true));
  }

  // 12. Buriti Palm (tall Amazon wetland fan palm — Igapó & Lagoon)
  {
    const [tc, tctx] = makeCanvas(120, 200);
    const sh = tctx.createRadialGradient(60, 174, 8, 60, 174, 48);
    sh.addColorStop(0, 'rgba(6, 20, 14, 0.46)');
    sh.addColorStop(1, 'rgba(6, 20, 14, 0)');
    tctx.fillStyle = sh;
    tctx.fillRect(8, 128, 104, 72);

    tctx.strokeStyle = '#735a42';
    tctx.lineWidth = 17;
    tctx.lineCap = 'round';
    tctx.beginPath();
    tctx.moveTo(60, 174);
    tctx.quadraticCurveTo(68, 112, 58, 36);
    tctx.stroke();

    tctx.strokeStyle = 'rgba(42, 30, 20, 0.42)';
    tctx.lineWidth = 2;
    for (let t = 0.08; t < 0.94; t += 0.075) {
      const px = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 68 + t * t * 58;
      const py = (1 - t) * (1 - t) * 174 + 2 * (1 - t) * t * 112 + t * t * 36;
      tctx.beginPath();
      tctx.moveTo(px - 8, py);
      tctx.lineTo(px + 8, py + 1.5);
      tctx.stroke();
    }
    addCanvasTexture(scene, 'buriti_trunk', tc);

    // Circular star-burst fan crown
    const [fc, fctx] = makeCanvas(210, 190);
    const cx = 105;
    const cy = 95;
    const fans = 11;
    for (let i = 0; i < fans; i++) {
      const angle = (i / fans) * Math.PI * 2;
      const rOuter = 66 + (i % 2) * 12;
      fctx.save();
      fctx.translate(cx, cy);
      fctx.rotate(angle);
      fctx.strokeStyle = '#4e7834';
      fctx.lineWidth = 3.2;
      fctx.beginPath();
      fctx.moveTo(0, 0);
      fctx.lineTo(rOuter * 0.6, 0);
      fctx.stroke();

      // Fan rays
      for (let k = -4; k <= 4; k++) {
        const ka = k * 0.17;
        fctx.fillStyle = k % 2 === 0 ? '#3e9246' : '#266936';
        fctx.beginPath();
        fctx.moveTo(rOuter * 0.46, 0);
        fctx.lineTo(
          rOuter * 0.46 + Math.cos(ka) * (rOuter * 0.56),
          Math.sin(ka) * (rOuter * 0.56),
        );
        fctx.lineTo(
          rOuter * 0.46 + Math.cos(ka + 0.11) * (rOuter * 0.42),
          Math.sin(ka + 0.11) * (rOuter * 0.42),
        );
        fctx.closePath();
        fctx.fill();
      }
      fctx.restore();
    }
    // Warm buriti fruit cluster at center
    fctx.fillStyle = '#9c4e22';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      fctx.beginPath();
      fctx.arc(cx + Math.cos(a) * 8, cy + Math.sin(a) * 6 + 6, 3.4, 0, Math.PI * 2);
      fctx.fill();
    }
    fctx.fillStyle = '#5ca84c';
    fctx.beginPath();
    fctx.arc(cx, cy, 7, 0, Math.PI * 2);
    fctx.fill();
    addCanvasTexture(scene, 'buriti_canopy', fc);
  }

  // 13. Charred Tree & Stump (Zona de Incêndio — ready for Etapa 8)
  {
    const [c, ctx] = makeCanvas(160, 190);
    const sh = ctx.createRadialGradient(80, 158, 8, 80, 158, 60);
    sh.addColorStop(0, 'rgba(18, 12, 10, 0.54)');
    sh.addColorStop(1, 'rgba(18, 12, 10, 0)');
    ctx.fillStyle = sh;
    ctx.fillRect(14, 96, 132, 92);

    const g = ctx.createLinearGradient(58, 0, 102, 0);
    g.addColorStop(0, '#3e3532');
    g.addColorStop(0.45, '#26201f');
    g.addColorStop(1, '#141010');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(68, 56);
    ctx.quadraticCurveTo(64, 124, 48, 166);
    ctx.lineTo(112, 166);
    ctx.quadraticCurveTo(96, 124, 94, 62);
    ctx.lineTo(114, 34);
    ctx.lineTo(104, 30);
    ctx.lineTo(88, 54);
    ctx.lineTo(82, 22);
    ctx.lineTo(72, 28);
    ctx.lineTo(76, 56);
    ctx.lineTo(54, 34);
    ctx.lineTo(48, 42);
    ctx.closePath();
    ctx.fill();

    // Subtle ash & ember fissure highlights
    ctx.strokeStyle = 'rgba(128, 120, 114, 0.34)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const ox = 64 + i * 6;
      ctx.beginPath();
      ctx.moveTo(ox, 68 + rng() * 14);
      ctx.lineTo(ox + (rng() - 0.5) * 6, 152 + rng() * 10);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(218, 92, 34, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(78, 134);
    ctx.lineTo(84, 152);
    ctx.stroke();
    addCanvasTexture(scene, 'tree_charred', c);

    const [sc, sctx] = makeCanvas(76, 66);
    sctx.fillStyle = 'rgba(14, 10, 8, 0.48)';
    sctx.beginPath();
    sctx.ellipse(38, 46, 28, 13, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = '#241e1d';
    sctx.beginPath();
    sctx.moveTo(20, 28);
    sctx.lineTo(14, 48);
    sctx.quadraticCurveTo(38, 54, 62, 48);
    sctx.lineTo(54, 28);
    sctx.closePath();
    sctx.fill();
    sctx.fillStyle = '#47403e';
    sctx.beginPath();
    sctx.ellipse(37, 28, 17, 9, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.fillStyle = 'rgba(205, 88, 34, 0.38)';
    sctx.beginPath();
    sctx.arc(35, 29, 4, 0, Math.PI * 2);
    sctx.fill();
    addCanvasTexture(scene, 'prop_stump_charred', sc);
  }

  // 14. Hanging Cipó Vines & Ground Tangled Tendrils
  {
    const [c, ctx] = makeCanvas(86, 100);
    ctx.strokeStyle = '#3b662d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 6);
    ctx.bezierCurveTo(10, 34, 44, 52, 28, 90);
    ctx.stroke();

    ctx.strokeStyle = '#53823d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(56, 8);
    ctx.bezierCurveTo(72, 36, 36, 62, 60, 92);
    ctx.stroke();

    // Small climbing leaves along vines
    ctx.fillStyle = '#4b9642';
    for (let i = 0; i < 9; i++) {
      const lx = 20 + (i % 2) * 32 + Math.sin(i * 1.4) * 10;
      const ly = 16 + i * 8.5;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 6, 3, (i % 2 === 0 ? 1 : -1) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    addCanvasTexture(scene, 'flora_cipo', c);
  }

  // 15. Aquatic Reeds / Cattails (River, Lagoon & Igapó edges)
  {
    const [c, ctx] = makeCanvas(76, 94);
    for (let i = 0; i < 7; i++) {
      const ox = 20 + i * 6.5;
      const lean = (i - 3) * 4.5;
      ctx.strokeStyle = i % 2 === 0 ? '#3f7c3c' : '#2d6131';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox, 86);
      ctx.quadraticCurveTo(ox + lean * 0.4, 48, ox + lean, 18 + (i % 3) * 8);
      ctx.stroke();

      if (i === 1 || i === 3 || i === 5) {
        ctx.fillStyle = '#5a3922';
        ctx.beginPath();
        ctx.ellipse(ox + lean * 0.85, 28 + (i % 2) * 7, 3.2, 10, lean * 0.025, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    addCanvasTexture(scene, 'flora_reed', c);
  }

  // 16. Wet Glistening Waterfall Boulder
  {
    const [c, ctx] = makeCanvas(104, 80);
    ctx.fillStyle = 'rgba(6, 22, 24, 0.48)';
    ctx.beginPath();
    ctx.ellipse(52, 56, 40, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(20, 14, 84, 62);
    grad.addColorStop(0, '#62706f');
    grad.addColorStop(0.5, '#3b4849');
    grad.addColorStop(1, '#1e2829');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(14, 48);
    ctx.quadraticCurveTo(18, 16, 48, 14);
    ctx.quadraticCurveTo(80, 12, 90, 40);
    ctx.quadraticCurveTo(88, 60, 56, 62);
    ctx.quadraticCurveTo(22, 62, 14, 48);
    ctx.closePath();
    ctx.fill();

    // Wet specular sheen & deep emerald moss
    ctx.fillStyle = 'rgba(182, 226, 232, 0.34)';
    ctx.beginPath();
    ctx.ellipse(38, 28, 15, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(54, 118, 64, 0.72)';
    ctx.beginPath();
    ctx.ellipse(62, 26, 18, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    addCanvasTexture(scene, 'prop_rock_wet', c);
  }

  // 17. Reflective Rain Puddle Decal
  {
    const [c, ctx] = makeCanvas(96, 54);
    const g = ctx.createRadialGradient(48, 27, 4, 48, 27, 42);
    g.addColorStop(0, 'rgba(128, 186, 198, 0.44)');
    g.addColorStop(0.65, 'rgba(72, 124, 134, 0.32)');
    g.addColorStop(1, 'rgba(46, 86, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(48, 27, 42, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(220, 246, 250, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(44, 24, 20, 8, -0.1, 0, Math.PI * 2);
    ctx.stroke();
    addCanvasTexture(scene, 'prop_puddle', c);
  }

  // 18. Abandoned Research Monitoring Tower (Clareira de Pesquisa)
  {
    const [c, ctx] = makeCanvas(128, 156);
    ctx.fillStyle = 'rgba(8, 18, 12, 0.46)';
    ctx.beginPath();
    ctx.ellipse(64, 132, 42, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Concrete footing
    ctx.fillStyle = '#6c6e64';
    ctx.fillRect(36, 114, 56, 20);
    ctx.fillStyle = '#4e5249';
    ctx.fillRect(36, 126, 56, 8);

    // Rusted steel lattice legs
    ctx.strokeStyle = '#6e4e3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(42, 120);
    ctx.lineTo(56, 26);
    ctx.moveTo(86, 120);
    ctx.lineTo(72, 26);
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#8b684e';
    for (let y = 42; y <= 108; y += 22) {
      const half = 10 + ((y - 26) / 94) * 12;
      ctx.beginPath();
      ctx.moveTo(64 - half, y);
      ctx.lineTo(64 + half, y);
      ctx.lineTo(64 - half - 2, y + 18);
      ctx.stroke();
    }

    // Weathered sensor box & antenna
    ctx.fillStyle = '#a4aba0';
    ctx.fillRect(46, 58, 36, 24);
    ctx.fillStyle = '#2d4548';
    ctx.fillRect(50, 62, 22, 12);
    ctx.fillStyle = '#d45a3e';
    ctx.beginPath();
    ctx.arc(76, 66, 3, 0, Math.PI * 2);
    ctx.fill();

    // Dish / top antenna
    ctx.strokeStyle = '#9aa198';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 26);
    ctx.lineTo(64, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(64, 10, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#d9b25f';
    ctx.fill();

    // Climbing moss creeping up left leg
    ctx.fillStyle = 'rgba(66, 128, 52, 0.78)';
    ctx.beginPath();
    ctx.ellipse(44, 106, 9, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
    addCanvasTexture(scene, 'prop_research_ruin', c);
  }

  // 19. Preservation Sanctuary Stone & Timber Marker
  {
    const [c, ctx] = makeCanvas(96, 108);
    ctx.fillStyle = 'rgba(8, 22, 12, 0.44)';
    ctx.beginPath();
    ctx.ellipse(48, 88, 32, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base mossy boulder pedestal
    ctx.fillStyle = '#5c665d';
    ctx.beginPath();
    ctx.moveTo(22, 86);
    ctx.quadraticCurveTo(20, 64, 48, 60);
    ctx.quadraticCurveTo(76, 64, 74, 86);
    ctx.closePath();
    ctx.fill();

    // Carved upright monolith
    const grad = ctx.createLinearGradient(34, 20, 62, 74);
    grad.addColorStop(0, '#969c8e');
    grad.addColorStop(1, '#4c544b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(32, 72);
    ctx.lineTo(36, 24);
    ctx.quadraticCurveTo(48, 12, 60, 24);
    ctx.lineTo(64, 72);
    ctx.closePath();
    ctx.fill();

    // Gold leaf sanctuary emblem
    ctx.strokeStyle = '#dfbc6d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(48, 42, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4ec481';
    ctx.beginPath();
    ctx.ellipse(48, 42, 6, 3.5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    addCanvasTexture(scene, 'prop_preserve_marker', c);
  }

  // 20. Wooden Bridges / Boardwalk Planks (horizontal & vertical)
  {
    const [hc, hctx] = makeCanvas(256, 84);
    hctx.fillStyle = 'rgba(6, 18, 14, 0.45)';
    hctx.fillRect(0, 12, 256, 66);

    // Side rails
    hctx.fillStyle = '#4e3520';
    hctx.fillRect(0, 6, 256, 10);
    hctx.fillRect(0, 66, 256, 10);

    // Individual weathered planks
    for (let x = 2; x < 256; x += 14) {
      const shade = ((x * 17) % 19) - 9;
      hctx.fillStyle = `rgb(${128 + shade}, ${94 + Math.floor(shade * 0.7)}, ${58 + Math.floor(shade * 0.5)})`;
      hctx.fillRect(x, 14, 12, 54);
      hctx.fillStyle = 'rgba(42, 28, 16, 0.4)';
      hctx.fillRect(x + 11, 14, 2, 54);
      // Nail dots
      hctx.fillStyle = '#2d241c';
      hctx.fillRect(x + 4, 18, 2, 2);
      hctx.fillRect(x + 4, 62, 2, 2);
    }
    // Posts along rails
    hctx.fillStyle = '#6c4d30';
    for (let x = 16; x < 256; x += 60) {
      hctx.fillRect(x - 5, 2, 10, 14);
      hctx.fillRect(x - 5, 64, 10, 14);
    }
    addCanvasTexture(scene, 'camp_wooden_bridge_h', hc);

    const [vc, vctx] = makeCanvas(92, 180);
    vctx.fillStyle = 'rgba(6, 18, 14, 0.44)';
    vctx.fillRect(10, 0, 74, 180);
    vctx.fillStyle = '#4e3520';
    vctx.fillRect(6, 0, 10, 180);
    vctx.fillRect(76, 0, 10, 180);
    for (let y = 2; y < 180; y += 14) {
      const shade = ((y * 13) % 17) - 8;
      vctx.fillStyle = `rgb(${128 + shade}, ${94 + Math.floor(shade * 0.7)}, ${58 + Math.floor(shade * 0.5)})`;
      vctx.fillRect(14, y, 64, 12);
      vctx.fillStyle = 'rgba(42, 28, 16, 0.4)';
      vctx.fillRect(14, y + 11, 64, 2);
      vctx.fillStyle = '#2d241c';
      vctx.fillRect(18, y + 4, 2, 2);
      vctx.fillRect(72, y + 4, 2, 2);
    }
    vctx.fillStyle = '#6c4d30';
    for (let y = 14; y < 180; y += 54) {
      vctx.fillRect(2, y - 5, 14, 10);
      vctx.fillRect(76, y - 5, 14, 10);
    }
    addCanvasTexture(scene, 'camp_wooden_bridge_v', vc);
  }

  // 21. Etapa 5 Gatherable Resource Node Sprites
  {
    const drawShadow = (ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) => {
      ctx.fillStyle = 'rgba(8, 18, 10, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // res_fruit (ripe Amazonian fruits basket/cluster)
    {
      const [c, ctx] = makeCanvas(56, 56);
      drawShadow(ctx, 28, 40, 17, 8);
      ctx.fillStyle = '#3b8d42';
      ctx.beginPath();
      ctx.ellipse(28, 36, 16, 8, -0.1, 0, Math.PI * 2);
      ctx.fill();
      const berries = [
        {x: 20, y: 31, col: '#e35c3e'},
        {x: 29, y: 27, col: '#f29e38'},
        {x: 36, y: 32, col: '#d9483b'},
        {x: 25, y: 34, col: '#f6c24a'},
      ];
      for (const b of berries) {
        ctx.fillStyle = b.col;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(b.x - 2, b.y - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      addCanvasTexture(scene, 'res_fruit', c);
    }

    // res_nuts (Castanhas-do-Pará)
    {
      const [c, ctx] = makeCanvas(56, 56);
      drawShadow(ctx, 28, 40, 16, 7);
      for (let i = 0; i < 3; i++) {
        const ox = 20 + i * 8;
        const oy = 32 + (i === 1 ? -4 : 2);
        ctx.fillStyle = i === 1 ? '#8c5a34' : '#6c4223';
        ctx.beginPath();
        ctx.ellipse(ox, oy, 7.5, 6, i * 0.4 - 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c89b6e';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(ox - 1.5, oy - 1.5, 3, 3.2, 5.2);
        ctx.stroke();
      }
      addCanvasTexture(scene, 'res_nuts', c);
    }

    // res_wood (fallen dry branches)
    {
      const [c, ctx] = makeCanvas(64, 48);
      drawShadow(ctx, 32, 34, 22, 7);
      ctx.strokeStyle = '#6f4c2f';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(12, 32);
      ctx.lineTo(50, 26);
      ctx.stroke();
      ctx.strokeStyle = '#8b6341';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(16, 23);
      ctx.lineTo(48, 33);
      ctx.stroke();
      addCanvasTexture(scene, 'res_wood', c);
    }

    // res_leaves (wide palm shelter leaves)
    {
      const [c, ctx] = makeCanvas(60, 52);
      drawShadow(ctx, 30, 38, 19, 7);
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(30, 32);
        ctx.rotate(i * 0.42);
        ctx.fillStyle = i === 0 ? '#4ca34b' : '#2e7d3c';
        ctx.beginPath();
        ctx.moveTo(-18, 2);
        ctx.quadraticCurveTo(0, -14, 18, 0);
        ctx.quadraticCurveTo(0, 12, -18, 2);
        ctx.fill();
        ctx.restore();
      }
      addCanvasTexture(scene, 'res_leaves', c);
    }

    // res_fiber (bundled natural plant fibers)
    {
      const [c, ctx] = makeCanvas(56, 52);
      drawShadow(ctx, 28, 38, 16, 7);
      ctx.strokeStyle = '#b99b56';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(14 + i * 4, 34);
        ctx.quadraticCurveTo(28, 18 + i * 3, 42 - i * 3, 34);
        ctx.stroke();
      }
      ctx.strokeStyle = '#6f5129';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(24, 24);
      ctx.lineTo(32, 34);
      ctx.stroke();
      addCanvasTexture(scene, 'res_fiber', c);
    }

    // res_crate (abandoned research supply parcel)
    {
      const [c, ctx] = makeCanvas(58, 54);
      drawShadow(ctx, 29, 41, 19, 8);
      ctx.fillStyle = '#4a6e70';
      ctx.fillRect(14, 20, 30, 20);
      ctx.fillStyle = '#6e9496';
      ctx.fillRect(14, 20, 30, 6);
      ctx.strokeStyle = '#d9b25f';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 20, 30, 20);
      ctx.fillStyle = '#f0cf80';
      ctx.fillRect(26, 27, 6, 6);
      addCanvasTexture(scene, 'res_crate', c);
    }

    // res_berry_unknown (purple unidentified berry cluster)
    {
      const [c, ctx] = makeCanvas(54, 52);
      drawShadow(ctx, 27, 38, 14, 6);
      ctx.fillStyle = '#2d6b38';
      ctx.beginPath();
      ctx.ellipse(27, 35, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const p of [{x: 21, y: 29}, {x: 28, y: 25}, {x: 33, y: 30}]) {
        ctx.fillStyle = '#7e3c9c';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d79ef0';
        ctx.beginPath();
        ctx.arc(p.x - 1.5, p.y - 1.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      addCanvasTexture(scene, 'res_berry_unknown', c);
    }

    // res_fungus (bright red-spotted suspect mushroom)
    {
      const [c, ctx] = makeCanvas(52, 52);
      drawShadow(ctx, 26, 40, 12, 5);
      ctx.fillStyle = '#dfd4bc';
      ctx.fillRect(22, 26, 8, 13);
      ctx.fillStyle = '#b9382c';
      ctx.beginPath();
      ctx.ellipse(26, 25, 13, 8, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8f0dc';
      ctx.beginPath();
      ctx.arc(21, 21, 2, 0, Math.PI * 2);
      ctx.arc(29, 20, 2.2, 0, Math.PI * 2);
      ctx.fill();
      addCanvasTexture(scene, 'res_fungus', c);
    }

    // res_charcoal (dark charcoal chunks from Fire Zone)
    {
      const [c, ctx] = makeCanvas(56, 48);
      drawShadow(ctx, 28, 36, 16, 6);
      ctx.fillStyle = '#242222';
      ctx.beginPath();
      ctx.ellipse(23, 30, 8, 6, -0.3, 0, Math.PI * 2);
      ctx.ellipse(33, 31, 9, 5.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e4846';
      ctx.beginPath();
      ctx.arc(21, 28, 2.4, 0, Math.PI * 2);
      ctx.arc(31, 29, 2.2, 0, Math.PI * 2);
      ctx.fill();
      addCanvasTexture(scene, 'res_charcoal', c);
    }
  }
}
