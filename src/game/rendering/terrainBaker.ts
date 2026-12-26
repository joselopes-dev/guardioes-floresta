import {WORLD_CONFIG} from '../engine/constants';
import {
  CAMP_CLEARINGS,
  FIRE_ZONE_AREA,
  IGAPO_POOL,
  LAGOON_ELLIPSE,
  PRESERVATION_AREA,
  RESEARCH_AREA,
  TRAIL_PATHS,
  WATERFALL_POOL,
  getRiverCenterX,
  getRiverHalfWidth,
  isInsideEllipse,
  isPointInDeepWater,
} from '../world/mapData';
import {createSeededRandom, fbm2D} from './noise';

/**
 * Generates the high-resolution organic Amazon terrain texture for Etapa 3
 * onto an offscreen canvas (1536 × 1152 scaled smoothly to 3840 × 2880),
 * painting all 10 biomes seamlessly:
 * - Rio Verdejante with depth gradients & sandy/pebbled banks
 * - Amazon Lagoon turquoise shallow-to-deep basin & foam edge
 * - Waterfall plunge pool & wet rock cliff band
 * - Igapó flooded dark mirror-water & dark mud silt
 * - Fire Zone scorched charcoal & ash soil
 * - Research Clearing weathered gravel & trodden earth
 * - Preservation Sanctuary sunlit emerald moss meadow
 * - Natural dirt trails, leaf litter, dry twigs, and grass tufts
 */
export function bakeAmazonTerrainCanvas(): HTMLCanvasElement {
  const scale = 0.4;
  const cw = Math.round(WORLD_CONFIG.WIDTH * scale);
  const ch = Math.round(WORLD_CONFIG.HEIGHT * scale);

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(cw, ch);
  const data = img.data;

  // Step 2x2 pixels in imageData for fast smooth organic terrain synthesis
  const step = 2;
  for (let py = 0; py < ch; py += step) {
    const wy = py / scale;
    const riverCenter = getRiverCenterX(wy);
    const riverHalf = getRiverHalfWidth(wy);

    for (let px = 0; px < cw; px += step) {
      const wx = px / scale;
      const n1 = fbm2D(wx * 0.0021, wy * 0.0021, 3, 17);
      const n2 = fbm2D(wx * 0.0085, wy * 0.0085, 2, 73);
      const nFine = fbm2D(wx * 0.028, wy * 0.028, 1, 131);

      const distFromCenter = Math.abs(wx - riverCenter);
      const signedBank = distFromCenter - riverHalf;

      // Base lush rainforest floor
      const humusMask = Math.max(0, Math.min(1, (n1 - 0.56) * 3.1));
      let r = (36 + n1 * 26 + n2 * 18 + (nFine - 0.5) * 14) * (1 - humusMask * 0.42) + (74 + n2 * 22) * (humusMask * 0.42);
      let g = (76 + n1 * 36 + n2 * 20 + (nFine - 0.5) * 16) * (1 - humusMask * 0.42) + (58 + n2 * 16) * (humusMask * 0.42);
      let b = (33 + n1 * 14 + n2 * 10 + (nFine - 0.5) * 8) * (1 - humusMask * 0.42) + (38 + n2 * 12) * (humusMask * 0.42);

      // Deep forest canopy darkening toward central-east woods
      const dfDist = Math.hypot((wx - 2200) / 560, (wy - 1220) / 480);
      if (dfDist < 1.0) {
        const shade = (1 - dfDist * dfDist) * 0.28;
        r *= 1 - shade;
        g *= 1 - shade * 0.75;
        b *= 1 - shade * 0.65;
      }

      // Rio Verdejante channel & sandy/muddy banks
      if (signedBank < -6) {
        const depth = Math.min(1, Math.abs(signedBank + 6) / 145);
        r = 16 + (1 - depth) * 24 + n2 * 10;
        g = 62 + (1 - depth) * 58 + n1 * 18;
        b = 68 + (1 - depth) * 32 + n2 * 12;
      } else if (signedBank < 24) {
        const t = Math.max(0, Math.min(1, (signedBank + 6) / 30));
        r = (68 + nFine * 26) * (1 - t) + (134 + n2 * 24) * t;
        g = (66 + nFine * 20) * (1 - t) + (110 + n2 * 20) * t;
        b = (46 + nFine * 14) * (1 - t) + (70 + n2 * 14) * t;
      } else if (signedBank < 82) {
        const t = (signedBank - 24) / 58;
        const s = t * t * (3 - 2 * t);
        r = (136 + n2 * 20) * (1 - s) + r * s;
        g = (112 + n2 * 18) * (1 - s) + g * s;
        b = (72 + n2 * 12) * (1 - s) + b * s;
      }

      // Soften sunlit clearings (Camp, North Sumaúma, Research, Preservation)
      for (let i = 0; i < CAMP_CLEARINGS.length; i++) {
        const c = CAMP_CLEARINGS[i];
        const nx = (wx - c.x) / c.rx;
        const ny = (wy - c.y) / c.ry;
        const d2 = nx * nx + ny * ny;
        if (d2 < 1.15) {
          const factor = Math.max(0, 1 - d2 / 1.15);
          if (i === 0) {
            const blend = factor * factor * 0.85;
            r = r * (1 - blend) + (132 + n2 * 26) * blend;
            g = g * (1 - blend) + (106 + n2 * 20) * blend;
            b = b * (1 - blend) + (68 + n2 * 14) * blend;
          } else if (i === 4) {
            // Research clearing weathered gravel/dirt
            const blend = factor * factor * 0.72;
            r = r * (1 - blend) + (114 + n2 * 22 + nFine * 14) * blend;
            g = g * (1 - blend) + (108 + n2 * 18 + nFine * 10) * blend;
            b = b * (1 - blend) + (84 + n2 * 14) * blend;
          } else if (i === 5) {
            // Preservation sanctuary lush sunlit moss meadow
            const blend = factor * factor * 0.65;
            r = r * (1 - blend) + (58 + n1 * 24 + n2 * 16) * blend;
            g = g * (1 - blend) + (122 + n1 * 28 + n2 * 18) * blend;
            b = b * (1 - blend) + (52 + n2 * 12) * blend;
          } else if (i !== 6) {
            const blend = factor * factor * 0.44;
            r = r * (1 - blend) + (84 + n2 * 24) * blend;
            g = g * (1 - blend) + (106 + n2 * 20) * blend;
            b = b * (1 - blend) + (52 + n2 * 14) * blend;
          }
        }
      }

      // 4. Amazon Lagoon — irregular turquoise basin with muddy/sandy shore
      {
        const nx = (wx - LAGOON_ELLIPSE.x) / LAGOON_ELLIPSE.rx;
        const ny = (wy - LAGOON_ELLIPSE.y) / LAGOON_ELLIPSE.ry;
        const dist = Math.hypot(nx, ny) + (n2 - 0.5) * 0.14;
        if (dist < 0.94) {
          const depth = Math.min(1, (0.94 - dist) / 0.52);
          r = 18 + (1 - depth) * 28 + n2 * 10;
          g = 86 + (1 - depth) * 62 + n1 * 18;
          b = 98 + (1 - depth) * 34 + n2 * 12;
        } else if (dist < 1.14) {
          const t = (dist - 0.94) / 0.2;
          r = (112 + n2 * 24) * (1 - t) + r * t;
          g = (102 + n2 * 18) * (1 - t) + g * t;
          b = (68 + n2 * 12) * (1 - t) + b * t;
        }
      }

      // 6. Igapó flooded forest — dark mirror water pools mixed with wet silt/mud
      {
        const nx = (wx - IGAPO_POOL.x) / IGAPO_POOL.rx;
        const ny = (wy - IGAPO_POOL.y) / IGAPO_POOL.ry;
        const dist = Math.hypot(nx, ny) + (n1 - 0.5) * 0.22;
        if (dist < 1.05) {
          const blend = Math.max(0, Math.min(1, (1.05 - dist) / 0.35));
          const poolWave = n2 + nFine * 0.4;
          if (poolWave > 0.62) {
            // Shallow mirror-dark flooded water
            r = r * (1 - blend) + (28 + n2 * 16) * blend;
            g = g * (1 - blend) + (58 + n2 * 20) * blend;
            b = b * (1 - blend) + (54 + n2 * 18) * blend;
          } else {
            // Dark saturated mud & fallen humus
            r = r * (1 - blend) + (60 + nFine * 20) * blend;
            g = g * (1 - blend) + (52 + nFine * 16) * blend;
            b = b * (1 - blend) + (36 + nFine * 12) * blend;
          }
        }
      }

      // 7. Waterfall plunge pool & misty wet stone shelf
      {
        const nx = (wx - WATERFALL_POOL.x) / WATERFALL_POOL.rx;
        const ny = (wy - WATERFALL_POOL.y) / WATERFALL_POOL.ry;
        const dist = Math.hypot(nx, ny) + (n2 - 0.5) * 0.1;
        if (dist < 0.96) {
          const foam = Math.max(0, 1 - Math.hypot((wx - 560) / 110, (wy - 220) / 68));
          r = 28 + foam * 145 + nFine * 16;
          g = 112 + foam * 110 + n2 * 18;
          b = 128 + foam * 98 + n2 * 14;
        }
        // Cliff stone ridge above the cascade
        if (wy < 190 && wx > 310 && wx < 810) {
          const cliffBlend = Math.min(1, (190 - wy) / 70);
          r = r * (1 - cliffBlend) + (78 + nFine * 26) * cliffBlend;
          g = g * (1 - cliffBlend) + (82 + nFine * 22) * cliffBlend;
          b = b * (1 - cliffBlend) + (76 + nFine * 20) * cliffBlend;
        }
      }

      // 10. Fire Zone — scorched charcoal, ash, and dry terracotta earth
      {
        const nx = (wx - FIRE_ZONE_AREA.x) / FIRE_ZONE_AREA.rx;
        const ny = (wy - FIRE_ZONE_AREA.y) / FIRE_ZONE_AREA.ry;
        const dist = Math.hypot(nx, ny) + (n2 - 0.5) * 0.18;
        if (dist < 1.08) {
          const blend = Math.max(0, Math.min(1, (1.08 - dist) / 0.36));
          const ashMask = Math.max(0, Math.min(1, (n1 - 0.42) * 2.5));
          const charR = 64 + ashMask * 44 + nFine * 18;
          const charG = 46 + ashMask * 34 + nFine * 14;
          const charB = 38 + ashMask * 28 + nFine * 12;
          r = r * (1 - blend * 0.88) + charR * (blend * 0.88);
          g = g * (1 - blend * 0.88) + charG * (blend * 0.88);
          b = b * (1 - blend * 0.88) + charB * (blend * 0.88);
        }
      }

      const cr = Math.max(0, Math.min(255, r | 0));
      const cg = Math.max(0, Math.min(255, g | 0));
      const cb = Math.max(0, Math.min(255, b | 0));

      for (let sy = 0; sy < step && py + sy < ch; sy++) {
        for (let sx = 0; sx < step && px + sx < cw; sx++) {
          const idx = ((py + sy) * cw + (px + sx)) * 4;
          data[idx] = cr;
          data[idx + 1] = cg;
          data[idx + 2] = cb;
          data[idx + 3] = 255;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Paint organic winding dirt trails linking all 10 biomes
  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const path of TRAIL_PATHS) {
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length - 1; i++) {
      const mx = (path[i].x + path[i + 1].x) * 0.5;
      const my = (path[i].y + path[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(path[i].x, path[i].y, mx, my);
    }
    ctx.lineTo(path[path.length - 1].x, path[path.length - 1].y);

    ctx.strokeStyle = 'rgba(72, 54, 34, 0.42)';
    ctx.lineWidth = 86;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(128, 98, 62, 0.65)';
    ctx.lineWidth = 58;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(156, 126, 84, 0.48)';
    ctx.lineWidth = 30;
    ctx.stroke();
  }

  // Detail scatter: river & lagoon pebbles, fallen leaves, dry twigs, grass tufts
  const rng = createSeededRandom(99412);

  // Shoreline pebbles along Rio Verdejante
  for (let i = 0; i < 620; i++) {
    const wy = rng() * WORLD_CONFIG.HEIGHT;
    const rc = getRiverCenterX(wy);
    const hw = getRiverHalfWidth(wy);
    const side = rng() < 0.72 ? 1 : -1;
    const wx = rc + side * (hw - 4 + rng() * 48);
    const rad = 2.5 + rng() * 5.5;
    ctx.fillStyle =
      rng() < 0.5 ? `rgba(116, 114, 98, ${0.45 + rng() * 0.3})` : `rgba(82, 76, 62, ${0.45 + rng() * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(wx, wy, rad * 1.25, rad * 0.85, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lagoon edge pebbles & foam ring
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(LAGOON_ELLIPSE.x, LAGOON_ELLIPSE.y, LAGOON_ELLIPSE.rx - 18, LAGOON_ELLIPSE.ry - 14, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(206, 240, 236, 0.32)';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240, 252, 248, 0.4)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Fallen rainforest leaves & dry twigs across land
  for (let i = 0; i < 2400; i++) {
    const wx = rng() * WORLD_CONFIG.WIDTH;
    const wy = rng() * WORLD_CONFIG.HEIGHT;
    if (isPointInDeepWater(wx, wy)) continue;
    if (Math.abs(wx - getRiverCenterX(wy)) < getRiverHalfWidth(wy) + 12) continue;
    if (isInsideEllipse(wx, wy, FIRE_ZONE_AREA, -30)) continue;

    const shade = rng();
    if (shade < 0.45) {
      ctx.fillStyle = 'rgba(112, 76, 36, 0.45)';
    } else if (shade < 0.72) {
      ctx.fillStyle = 'rgba(146, 102, 42, 0.38)';
    } else {
      ctx.fillStyle = 'rgba(66, 118, 48, 0.42)';
    }
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(rng() * Math.PI * 2);
    if (shade > 0.9) {
      // Dry twig
      ctx.strokeStyle = 'rgba(92, 66, 40, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 1.5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, 5 + rng() * 4, 2 + rng() * 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Dark ash flecks inside Fire Zone
  for (let i = 0; i < 320; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * 0.95;
    const wx = FIRE_ZONE_AREA.x + Math.cos(a) * FIRE_ZONE_AREA.rx * d;
    const wy = FIRE_ZONE_AREA.y + Math.sin(a) * FIRE_ZONE_AREA.ry * d;
    ctx.fillStyle = rng() < 0.65 ? 'rgba(28, 22, 22, 0.46)' : 'rgba(148, 140, 134, 0.32)';
    ctx.beginPath();
    ctx.ellipse(wx, wy, 4 + rng() * 7, 2.5 + rng() * 4, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle dark green grass blade tufts on land
  for (let i = 0; i < 1600; i++) {
    const wx = rng() * WORLD_CONFIG.WIDTH;
    const wy = rng() * WORLD_CONFIG.HEIGHT;
    if (isPointInDeepWater(wx, wy)) continue;
    if (Math.abs(wx - getRiverCenterX(wy)) < getRiverHalfWidth(wy) + 46) continue;
    if (isInsideEllipse(wx, wy, FIRE_ZONE_AREA, 10)) continue;
    if (isInsideEllipse(wx, wy, RESEARCH_AREA, -40)) continue;
    const c0 = CAMP_CLEARINGS[0];
    if (((wx - c0.x) / (c0.rx * 0.72)) ** 2 + ((wy - c0.y) / (c0.ry * 0.72)) ** 2 < 1) continue;

    ctx.strokeStyle = rng() < 0.5 ? 'rgba(26, 58, 26, 0.5)' : 'rgba(72, 130, 54, 0.45)';
    ctx.lineWidth = 2;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(wx + b * 3, wy);
      ctx.quadraticCurveTo(wx + b * 6, wy - 6, wx + b * 8, wy - 10 - rng() * 5);
      ctx.stroke();
    }
  }

  // Warm lantern glow baked subtly near the veterinary camp & sanctuary marker
  const campGlow = ctx.createRadialGradient(1295, 940, 30, 1295, 960, 290);
  campGlow.addColorStop(0, 'rgba(235, 186, 102, 0.16)');
  campGlow.addColorStop(1, 'rgba(235, 186, 102, 0)');
  ctx.fillStyle = campGlow;
  ctx.fillRect(980, 650, 640, 620);

  const sanctuaryGlow = ctx.createRadialGradient(
    PRESERVATION_AREA.x,
    PRESERVATION_AREA.y,
    20,
    PRESERVATION_AREA.x,
    PRESERVATION_AREA.y,
    280,
  );
  sanctuaryGlow.addColorStop(0, 'rgba(130, 224, 152, 0.14)');
  sanctuaryGlow.addColorStop(1, 'rgba(130, 224, 152, 0)');
  ctx.fillStyle = sanctuaryGlow;
  ctx.fillRect(PRESERVATION_AREA.x - 300, PRESERVATION_AREA.y - 300, 600, 600);

  // Riverbank water foam highlight edge
  const drawBankFoam = (side: 1 | -1) => {
    ctx.beginPath();
    for (let wy = 0; wy <= WORLD_CONFIG.HEIGHT; wy += 24) {
      const bx = getRiverCenterX(wy) + side * (getRiverHalfWidth(wy) - 6);
      if (wy === 0) ctx.moveTo(bx, wy);
      else ctx.lineTo(bx, wy);
    }
    ctx.strokeStyle = 'rgba(214, 240, 228, 0.34)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 252, 246, 0.42)';
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  drawBankFoam(1);
  drawBankFoam(-1);

  ctx.restore();
  return canvas;
}
