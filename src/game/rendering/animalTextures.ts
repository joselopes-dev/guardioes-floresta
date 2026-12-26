import type Phaser from 'phaser';
import {ANIMAL_CATALOG, type SpeciesId} from '../data/animals';

/**
 * Generates anatomically cohesive, painterly multi-frame Canvas2D spritesheets
 * for all 12 Amazonian wildlife species — avoiding boxy/primitive shapes.
 * Each frame uses smooth Bezier silhouettes, directional lighting, species
 * markings (rosettes, plumage layers, osteoderms, throats), and animated
 * limbs, tails, heads, or wings consistent across every state.
 */

export interface AnimalAnimStrip {
  name: string;
  start: number;
  end: number;
  frameRate: number;
  repeat: number;
}

export const ANIMAL_ANIM_STRIPS: Record<SpeciesId, AnimalAnimStrip[]> = {
  onca_pintada: [
    {name: 'walk', start: 0, end: 3, frameRate: 7, repeat: -1},
    {name: 'run', start: 4, end: 7, frameRate: 12, repeat: -1},
    {name: 'idle', start: 8, end: 10, frameRate: 3, repeat: -1},
    {name: 'observe', start: 11, end: 12, frameRate: 2.5, repeat: -1},
    {name: 'defend', start: 13, end: 14, frameRate: 5, repeat: -1},
    {name: 'rest', start: 15, end: 15, frameRate: 1, repeat: -1},
  ],
  filhote_onca: [
    {name: 'walk', start: 0, end: 3, frameRate: 8, repeat: -1},
    {name: 'run', start: 4, end: 7, frameRate: 13, repeat: -1},
    {name: 'idle', start: 8, end: 10, frameRate: 3.5, repeat: -1},
    {name: 'observe', start: 11, end: 12, frameRate: 3, repeat: -1},
    {name: 'defend', start: 13, end: 14, frameRate: 5, repeat: -1},
    {name: 'rest', start: 15, end: 15, frameRate: 1, repeat: -1},
  ],
  arara_vermelha: [
    {name: 'fly', start: 0, end: 3, frameRate: 10, repeat: -1},
    {name: 'idle', start: 4, end: 6, frameRate: 3, repeat: -1},
    {name: 'land', start: 7, end: 8, frameRate: 5, repeat: -1},
    {name: 'eat', start: 9, end: 10, frameRate: 4, repeat: -1},
  ],
  tucano: [
    {name: 'fly', start: 0, end: 3, frameRate: 10, repeat: -1},
    {name: 'idle', start: 4, end: 6, frameRate: 3, repeat: -1},
    {name: 'land', start: 7, end: 8, frameRate: 5, repeat: -1},
    {name: 'eat', start: 9, end: 10, frameRate: 4, repeat: -1},
  ],
  macaco_prego: [
    {name: 'walk', start: 0, end: 3, frameRate: 8, repeat: -1},
    {name: 'run', start: 4, end: 6, frameRate: 11, repeat: -1},
    {name: 'climb', start: 7, end: 9, frameRate: 6, repeat: -1},
    {name: 'eat', start: 10, end: 11, frameRate: 3.5, repeat: -1},
    {name: 'rest', start: 12, end: 13, frameRate: 2, repeat: -1},
  ],
  capivara: [
    {name: 'walk', start: 0, end: 3, frameRate: 6, repeat: -1},
    {name: 'run', start: 4, end: 6, frameRate: 10, repeat: -1},
    {name: 'eat', start: 7, end: 9, frameRate: 3.5, repeat: -1},
    {name: 'rest', start: 10, end: 11, frameRate: 1.5, repeat: -1},
    {name: 'swim', start: 12, end: 14, frameRate: 5, repeat: -1},
  ],
  anta: [
    {name: 'walk', start: 0, end: 3, frameRate: 6, repeat: -1},
    {name: 'run', start: 4, end: 6, frameRate: 10, repeat: -1},
    {name: 'eat', start: 7, end: 9, frameRate: 3.5, repeat: -1},
    {name: 'rest', start: 10, end: 11, frameRate: 1.5, repeat: -1},
    {name: 'swim', start: 12, end: 14, frameRate: 5, repeat: -1},
  ],
  peixe_boi: [
    {name: 'swim', start: 0, end: 3, frameRate: 4, repeat: -1},
    {name: 'dive', start: 4, end: 6, frameRate: 3.5, repeat: -1},
    {name: 'surface', start: 7, end: 9, frameRate: 3.5, repeat: -1},
    {name: 'eat', start: 10, end: 11, frameRate: 3, repeat: -1},
  ],
  boto_cor_de_rosa: [
    {name: 'swim', start: 0, end: 3, frameRate: 6, repeat: -1},
    {name: 'dive', start: 4, end: 6, frameRate: 4.5, repeat: -1},
    {name: 'surface', start: 7, end: 9, frameRate: 4.5, repeat: -1},
    {name: 'eat', start: 10, end: 11, frameRate: 4, repeat: -1},
  ],
  ariranha: [
    {name: 'swim', start: 0, end: 3, frameRate: 7, repeat: -1},
    {name: 'dive', start: 4, end: 6, frameRate: 5, repeat: -1},
    {name: 'surface', start: 7, end: 9, frameRate: 5, repeat: -1},
    {name: 'eat', start: 10, end: 11, frameRate: 4, repeat: -1},
  ],
  preguica: [
    {name: 'climb', start: 0, end: 3, frameRate: 2.5, repeat: -1},
    {name: 'branch', start: 4, end: 6, frameRate: 2, repeat: -1},
    {name: 'rest', start: 7, end: 8, frameRate: 1.2, repeat: -1},
  ],
  jacare_acu: [
    {name: 'swim', start: 0, end: 3, frameRate: 5, repeat: -1},
    {name: 'bask', start: 4, end: 6, frameRate: 1.5, repeat: -1},
    {name: 'dive', start: 7, end: 9, frameRate: 4, repeat: -1},
    {name: 'stalk', start: 10, end: 11, frameRate: 3.5, repeat: -1},
  ],
};

function makeSheet(
  fw: number,
  fh: number,
  count: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = fw * count;
  c.height = fh;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function drawRosette(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = 'rgba(34, 20, 10, 0.85)';
  ctx.beginPath();
  ctx.arc(x - r * 0.4, y - r * 0.25, r * 0.34, 0, Math.PI * 2);
  ctx.arc(x + r * 0.45, y - r * 0.2, r * 0.3, 0, Math.PI * 2);
  ctx.arc(x, y + r * 0.42, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(148, 92, 34, 0.68)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function drawJaguarSheet(isCub: boolean): HTMLCanvasElement {
  const spec = ANIMAL_CATALOG[isCub ? 'filhote_onca' : 'onca_pintada'];
  const [c, ctx] = makeSheet(spec.frameWidth, spec.frameHeight, spec.frameCount);
  const fw = spec.frameWidth;

  for (let f = 0; f < spec.frameCount; f++) {
    ctx.save();
    ctx.translate(f * fw + fw / 2, spec.frameHeight * 0.62);

    const isWalk = f < 4;
    const isRun = f >= 4 && f < 8;
    const isIdle = f >= 8 && f < 11;
    const isObserve = f >= 11 && f < 13;
    const isDefend = f >= 13 && f < 15;
    const isRest = f === 15;

    const phase = ((isWalk ? f : isRun ? f - 4 : isIdle ? f - 8 : f - 11) / 4) * Math.PI * 2;
    const stride = isWalk ? Math.sin(phase) * 7 : isRun ? Math.sin(phase) * 14 : 0;
    const bob = isRun ? Math.abs(Math.cos(phase)) * -4.5 : isWalk ? Math.abs(Math.cos(phase)) * -1.8 : 0;
    const tailWag = Math.sin(phase + (isDefend ? 1.2 : 0)) * (isDefend ? 11 : 6);
    const bodyY = isRest ? 9 : bob + (isDefend ? 3 : 0);

    // Tail
    ctx.strokeStyle = isCub ? '#cf9240' : '#d6993d';
    ctx.lineWidth = isCub ? 5.5 : 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, bodyY - 2);
    ctx.bezierCurveTo(-34, bodyY - 6 + tailWag * 0.5, -42, bodyY + 6 + tailWag, -36, bodyY + 14 + tailWag * 0.6);
    ctx.stroke();
    ctx.fillStyle = '#22140c';
    ctx.beginPath();
    ctx.arc(-36, bodyY + 14 + tailWag * 0.6, 3, 0, Math.PI * 2);
    ctx.fill();

    // Far legs
    const drawLeg = (lx: number, offset: number, dark: boolean) => {
      if (isRest) return;
      ctx.fillStyle = dark ? '#9a6826' : '#c98f38';
      ctx.beginPath();
      ctx.moveTo(lx - 4, bodyY + 2);
      ctx.quadraticCurveTo(lx + offset * 0.7, bodyY + 12, lx + offset, bodyY + 20);
      ctx.lineTo(lx + offset + 7, bodyY + 20);
      ctx.quadraticCurveTo(lx + offset * 0.7 + 7, bodyY + 12, lx + 5, bodyY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8c47a';
      ctx.beginPath();
      ctx.ellipse(lx + offset + 4, bodyY + 20, 4.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawLeg(-15, -stride, true);
    drawLeg(14, stride * 0.85, true);

    // Muscular feline torso
    const bodyGrad = ctx.createLinearGradient(0, bodyY - 14, 0, bodyY + 12);
    bodyGrad.addColorStop(0, isCub ? '#e5b25f' : '#e0a647');
    bodyGrad.addColorStop(0.68, isCub ? '#cf9240' : '#c78932');
    bodyGrad.addColorStop(1, '#f4e0b0');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, bodyY, isRest ? 26 : 24, isRest ? 10 : isCub ? 11.5 : 11, isDefend ? 0.08 : 0, 0, Math.PI * 2);
    ctx.fill();

    // Near legs
    drawLeg(-11, stride, false);
    drawLeg(17, -stride, false);

    // Coat rosettes
    drawRosette(ctx, -10, bodyY - 3, 4.4);
    drawRosette(ctx, 2, bodyY - 4, 4.6);
    drawRosette(ctx, 11, bodyY - 1, 3.8);
    drawRosette(ctx, -2, bodyY + 3, 4.0);
    if (isCub) {
      drawRosette(ctx, -16, bodyY + 2, 3.4);
    }

    // Head with rounded ears & amber eye
    const headX = isRest ? 22 : isDefend ? 27 : 24;
    const headY = isRest ? bodyY + 1 : isObserve ? bodyY - 10 : isDefend ? bodyY - 3 : bodyY - 6;
    const hr = isCub ? 11 : 10.5;
    // Ears
    ctx.fillStyle = '#c98e38';
    ctx.beginPath();
    ctx.arc(headX - 6, headY - hr + 2, isCub ? 4.2 : 3.4, 0, Math.PI * 2);
    ctx.arc(headX + 3, headY - hr + 1, isCub ? 4.2 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#25170f';
    ctx.beginPath();
    ctx.arc(headX - 6, headY - hr + 2, 2, 0, Math.PI * 2);
    ctx.arc(headX + 3, headY - hr + 1, 2, 0, Math.PI * 2);
    ctx.fill();

    // Skull
    ctx.fillStyle = '#e1a84a';
    ctx.beginPath();
    ctx.ellipse(headX, headY, hr, hr * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    // Muzzle
    ctx.fillStyle = '#f4e0b2';
    ctx.beginPath();
    ctx.ellipse(headX + hr * 0.62, headY + 2.5, hr * 0.5, hr * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Defensive open snarl
    if (isDefend) {
      ctx.fillStyle = '#5c1f1a';
      ctx.beginPath();
      ctx.ellipse(headX + hr * 0.72, headY + 4.5, 4.2, 2.8, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(headX + hr * 0.62, headY + 2, 1.8, 2.6);
    }
    // Nose & eye
    ctx.fillStyle = '#22140d';
    ctx.beginPath();
    ctx.arc(headX + hr * 0.96, headY + 1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isRest ? '#3a2210' : '#f5d24e';
    ctx.beginPath();
    ctx.arc(headX + 3.5, headY - 2, isRest ? 1.2 : 2.1, 0, Math.PI * 2);
    ctx.fill();
    if (!isRest) {
      ctx.fillStyle = '#18100a';
      ctx.beginPath();
      ctx.arc(headX + 4, headY - 2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return c;
}

function drawBirdSheet(isMacaw: boolean): HTMLCanvasElement {
  const spec = ANIMAL_CATALOG[isMacaw ? 'arara_vermelha' : 'tucano'];
  const [c, ctx] = makeSheet(spec.frameWidth, spec.frameHeight, spec.frameCount);
  const fw = spec.frameWidth;

  for (let f = 0; f < spec.frameCount; f++) {
    ctx.save();
    ctx.translate(f * fw + fw / 2, spec.frameHeight * 0.56);

    const isFly = f < 4;
    const isIdle = f >= 4 && f < 7;
    const isLand = f >= 7 && f < 9;
    const isEat = f >= 9;

    const flap = isFly ? Math.sin((f / 4) * Math.PI * 2) : isLand ? -0.4 : 0;
    const headBob = isEat ? 6 : isIdle ? Math.sin(f * 1.4) * 2 : 0;

    // Long macaw tail feathers or compact toucan tail
    if (isMacaw) {
      ctx.fillStyle = '#b92b27';
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.lineTo(-34, isFly ? 8 : 16);
      ctx.lineTo(-28, isFly ? 2 : 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2d6ea8';
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(-30, isFly ? 12 : 20);
      ctx.lineTo(-24, isFly ? 6 : 12);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#1d2226';
      ctx.beginPath();
      ctx.moveTo(-10, 3);
      ctx.lineTo(-26, 8);
      ctx.lineTo(-24, 1);
      ctx.closePath();
      ctx.fill();
    }

    // Back wing during flight
    if (isFly || isLand) {
      ctx.fillStyle = isMacaw ? '#2466a8' : '#1b2024';
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(-8, -22 + flap * 26, 12, -16 + flap * 22);
      ctx.lineTo(10, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Body
    ctx.fillStyle = isMacaw ? '#d1342c' : '#1f2529';
    ctx.beginPath();
    ctx.ellipse(0, 2, isFly ? 16 : 11, isFly ? 9 : 13, isFly ? -0.05 : -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Toucan bright golden throat
    if (!isMacaw) {
      ctx.fillStyle = '#f5cb38';
      ctx.beginPath();
      ctx.ellipse(5, 0, 7, 9, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Front wing (crimson + gold + blue for Macaw)
    ctx.save();
    ctx.translate(2, 0);
    if (isFly || isLand) {
      ctx.fillStyle = isMacaw ? '#c92e28' : '#161b1e';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(-18, -24 + flap * 24, 10, -18 + flap * 22);
      ctx.lineTo(8, 3);
      ctx.closePath();
      ctx.fill();
      if (isMacaw) {
        ctx.fillStyle = '#e5b83c';
        ctx.beginPath();
        ctx.ellipse(-2, -10 + flap * 14, 7, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d76b8';
        ctx.beginPath();
        ctx.ellipse(-6, -15 + flap * 18, 6, 2.5, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = isMacaw ? '#b62a24' : '#14181b';
      ctx.beginPath();
      ctx.ellipse(-2, 4, 8, 10, 0.25, 0, Math.PI * 2);
      ctx.fill();
      if (isMacaw) {
        ctx.fillStyle = '#2d76b8';
        ctx.beginPath();
        ctx.ellipse(-4, 9, 4.5, 5, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Head
    const hx = isFly ? 14 : 7;
    const hy = (isFly ? -2 : -10) + headBob;
    ctx.fillStyle = isMacaw ? '#df3b32' : '#1f2529';
    ctx.beginPath();
    ctx.arc(hx, hy, 8, 0, Math.PI * 2);
    ctx.fill();

    // Face patch + beak
    if (isMacaw) {
      ctx.fillStyle = '#f6efe4';
      ctx.beginPath();
      ctx.ellipse(hx + 2, hy, 4.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e5d4b4';
      ctx.beginPath();
      ctx.moveTo(hx + 6, hy - 3);
      ctx.quadraticCurveTo(hx + 16, hy - 2, hx + 12, hy + 6);
      ctx.lineTo(hx + 5, hy + 2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Iconic vibrant orange-black toucan beak
      const bGrad = ctx.createLinearGradient(hx + 5, hy - 4, hx + 27, hy + 2);
      bGrad.addColorStop(0, '#f5c236');
      bGrad.addColorStop(0.55, '#eb6b24');
      bGrad.addColorStop(1, '#1e1b18');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(hx + 5, hy - 5);
      ctx.quadraticCurveTo(hx + 26, hy - 5, hx + 27, hy + 2);
      ctx.quadraticCurveTo(hx + 16, hy + 4, hx + 5, hy + 2);
      ctx.closePath();
      ctx.fill();
    }

    // Eye
    ctx.fillStyle = isMacaw ? '#e8c448' : '#3fb4d4';
    ctx.beginPath();
    ctx.arc(hx + 2.5, hy - 1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#121212';
    ctx.beginPath();
    ctx.arc(hx + 3, hy - 1.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return c;
}

function drawMonkeySheet(): HTMLCanvasElement {
  const spec = ANIMAL_CATALOG.macaco_prego;
  const [c, ctx] = makeSheet(spec.frameWidth, spec.frameHeight, spec.frameCount);
  const fw = spec.frameWidth;

  for (let f = 0; f < spec.frameCount; f++) {
    ctx.save();
    ctx.translate(f * fw + fw / 2, spec.frameHeight * 0.62);

    const isWalk = f < 4;
    const isRun = f >= 4 && f < 7;
    const isClimb = f >= 7 && f < 10;
    const isEat = f >= 10 && f < 12;
    const isRest = f >= 12;

    const p = (f % 4) * (Math.PI / 2);
    const swing = isWalk ? Math.sin(p) * 6 : isRun ? Math.sin(p) * 11 : isClimb ? Math.cos(p) * 7 : 0;
    const bob = isRun ? -Math.abs(Math.sin(p)) * 6 : isClimb ? -6 : 0;

    // Prehensile curled tail
    ctx.strokeStyle = '#6f4e32';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, bob + 2);
    ctx.bezierCurveTo(-24, bob - 8, -28, bob - 22, -16, bob - 24 + Math.sin(p) * 3);
    ctx.stroke();

    // Limbs
    ctx.strokeStyle = '#5a3d26';
    ctx.lineWidth = 4.6;
    if (!isRest) {
      ctx.beginPath();
      ctx.moveTo(-8, bob + 4);
      ctx.lineTo(-10 - swing, bob + 16);
      ctx.moveTo(8, bob + 3);
      ctx.lineTo(10 + swing, isClimb ? bob - 10 : bob + 15);
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = '#8b623f';
    ctx.beginPath();
    ctx.ellipse(0, bob + 1, isClimb ? 10 : 14, isClimb ? 13 : 9.5, isClimb ? -0.35 : -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a67d';
    ctx.beginPath();
    ctx.ellipse(3, bob + 2, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head with iconic dark cap
    const hx = isClimb ? 4 : 11;
    const hy = (isClimb ? -14 : -9) + bob + (isEat ? 4 : 0);
    ctx.fillStyle = '#d4b38c';
    ctx.beginPath();
    ctx.arc(hx, hy, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#312116';
    ctx.beginPath();
    ctx.arc(hx - 1, hy - 3.5, 7.6, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18100a';
    ctx.beginPath();
    ctx.arc(hx + 3, hy - 1, 1.5, 0, Math.PI * 2);
    ctx.arc(hx + 6.5, hy + 1.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    if (isEat) {
      ctx.fillStyle = '#d86634';
      ctx.beginPath();
      ctx.arc(hx + 9, hy + 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return c;
}

function drawCapybaraOrTapirSheet(isTapir: boolean): HTMLCanvasElement {
  const spec = ANIMAL_CATALOG[isTapir ? 'anta' : 'capivara'];
  const [c, ctx] = makeSheet(spec.frameWidth, spec.frameHeight, spec.frameCount);
  const fw = spec.frameWidth;

  for (let f = 0; f < spec.frameCount; f++) {
    ctx.save();
    ctx.translate(f * fw + fw / 2, spec.frameHeight * 0.6);

    const isWalk = f < 4;
    const isRun = f >= 4 && f < 7;
    const isEat = f >= 7 && f < 10;
    const isRest = f >= 10 && f < 12;
    const isSwim = f >= 12;

    const p = (f % 4) * (Math.PI / 2);
    const stride = isWalk ? Math.sin(p) * 5 : isRun ? Math.sin(p) * 10 : 0;
    const by = isRest ? 8 : isSwim ? 4 : isRun ? -Math.abs(Math.sin(p)) * 3 : 0;

    // Legs (hidden in swim/rest)
    if (!isSwim && !isRest) {
      ctx.fillStyle = isTapir ? '#423630' : '#78563a';
      const legH = isTapir ? 18 : 14;
      ctx.fillRect(-17 - stride * 0.6, by + 4, 6, legH);
      ctx.fillRect(-7 + stride * 0.6, by + 4, 6, legH);
      ctx.fillRect(8 - stride * 0.6, by + 4, 6, legH);
      ctx.fillRect(16 + stride * 0.6, by + 4, 6, legH);
    }

    // Body silhouette
    const g = ctx.createLinearGradient(0, by - 14, 0, by + 12);
    if (isTapir) {
      g.addColorStop(0, '#6a594d');
      g.addColorStop(1, '#3e332c');
    } else {
      g.addColorStop(0, '#b5885c');
      g.addColorStop(1, '#7a5838');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, by, isTapir ? 25 : 22, isTapir ? 14 : 12.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapir white-rimmed neck mane / subtle capybara fur highlight
    if (isTapir) {
      ctx.fillStyle = '#d4cabd';
      ctx.beginPath();
      ctx.ellipse(15, by - 9, 4, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head
    const hx = isTapir ? 24 : 21;
    const hy = (isEat ? by + 8 : by - 5) + (isSwim ? -3 : 0);
    ctx.fillStyle = isTapir ? '#5a4a40' : '#a67b52';
    ctx.beginPath();
    ctx.ellipse(hx, hy, isTapir ? 11 : 10, isTapir ? 8 : 7.8, isEat ? 0.45 : 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapir curved flexible snout OR capybara blunt nose
    if (isTapir) {
      ctx.fillStyle = '#4a3c34';
      ctx.beginPath();
      ctx.ellipse(hx + 10, hy + 2, 5.5, 3.8, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rounded ears
    ctx.fillStyle = isTapir ? '#42362f' : '#805c3d';
    ctx.beginPath();
    ctx.arc(hx - 4, hy - 7, 3.4, 0, Math.PI * 2);
    ctx.fill();
    if (isTapir) {
      ctx.strokeStyle = '#ece6de';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // Calm eye
    ctx.fillStyle = '#18100a';
    ctx.beginPath();
    ctx.arc(hx + 3, hy - 2, isRest ? 1.1 : 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Waterline ripples when swimming
    if (isSwim) {
      ctx.strokeStyle = 'rgba(218, 246, 242, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, by + 6);
      ctx.quadraticCurveTo(0, by + 10 + Math.sin(p) * 2, 26, by + 6);
      ctx.stroke();
    }
    ctx.restore();
  }
  return c;
}

function drawAquaticSheet(kind: 'peixe_boi' | 'boto_cor_de_rosa' | 'ariranha'): HTMLCanvasElement {
  const spec = ANIMAL_CATALOG[kind];
  const [c, ctx] = makeSheet(spec.frameWidth, spec.frameHeight, spec.frameCount);
  const fw = spec.frameWidth;

  for (let f = 0; f < spec.frameCount; f++) {
    ctx.save();
    ctx.translate(f * fw + fw / 2, spec.frameHeight * 0.54);

    const isDive = f >= 4 && f < 7;
    const isSurface = f >= 7 && f < 10;
    const p = (f % 4) * (Math.PI / 2);
    const wave = Math.sin(p) * 5;
    const tilt = isDive ? 0.28 : isSurface ? -0.26 : Math.sin(p) * 0.06;
    ctx.rotate(tilt);

    const bodyColor =
      kind === 'peixe_boi' ? '#637a7c' : kind === 'boto_cor_de_rosa' ? '#e59fb0' : '#6c4d38';
    const highlight =
      kind === 'peixe_boi' ? '#8ca2a4' : kind === 'boto_cor_de_rosa' ? '#f6c8d3' : '#9c785c';

    // Tail fluke / otter rudder
    ctx.fillStyle = bodyColor;
    if (kind === 'peixe_boi') {
      ctx.beginPath();
      ctx.ellipse(-30, wave * 0.6, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'boto_cor_de_rosa') {
      ctx.beginPath();
      ctx.moveTo(-24, wave * 0.5);
      ctx.lineTo(-40, -9 + wave);
      ctx.lineTo(-34, wave * 0.5);
      ctx.lineTo(-40, 9 + wave);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.quadraticCurveTo(-34, wave, -38, wave * 1.2);
      ctx.quadraticCurveTo(-30, 6 + wave, -16, 4);
      ctx.closePath();
      ctx.fill();
    }

    // Streamlined body
    const grad = ctx.createLinearGradient(0, -12, 0, 12);
    grad.addColorStop(0, highlight);
    grad.addColorStop(1, bodyColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, kind === 'peixe_boi' ? 28 : 26, kind === 'ariranha' ? 8.5 : 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flippers / paws
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(8, 10, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Head details
    if (kind === 'boto_cor_de_rosa') {
      // Curved pink river dolphin rostrum & bulbous melon
      ctx.fillStyle = '#ebacb9';
      ctx.beginPath();
      ctx.arc(21, -2, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(32, 1, 10, 2.8, 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'ariranha') {
      // Creamy throat patch
      ctx.fillStyle = '#e7d3b4';
      ctx.beginPath();
      ctx.ellipse(19, 4, 6.5, 3.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c5840';
      ctx.beginPath();
      ctx.arc(22, -2, 7.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#5c7375';
      ctx.beginPath();
      ctx.ellipse(25, 1, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#141a1d';
    ctx.beginPath();
    ctx.arc(24, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Foam splash ring on surface/swim
    ctx.strokeStyle = isSurface ? 'rgba(235, 252, 252, 0.78)' : 'rgba(210, 244, 244, 0.45)';
    ctx.lineWidth = isSurface ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.arc(0, 6, 22, 0.2, Math.PI - 0.2);
    ctx.stroke();

    ctx.restore();
  }
  return c;
}

function drawSlothSheet(): HTMLCanvasElement {
  const spec = ANIMAL_CATALOG.preguica;
  const [c, ctx] = makeSheet(spec.frameWidth, spec.frameHeight, spec.frameCount);
  const fw = spec.frameWidth;

  for (let f = 0; f < spec.frameCount; f++) {
    ctx.save();
    ctx.translate(f * fw + fw / 2, spec.frameHeight * 0.56);
    const p = (f % 4) * 1.1;
    const isRest = f >= 7;

    // Horizontal mossy branch
    ctx.strokeStyle = '#583f28';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-28, -10);
    ctx.lineTo(28, -10);
    ctx.stroke();

    // Long curved sloth arms gripping branch
    ctx.strokeStyle = '#8b836b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-9, 6);
    ctx.quadraticCurveTo(-14 + Math.sin(p) * 3, -4, -10 + Math.sin(p) * 4, -12);
    ctx.moveTo(9, 6);
    ctx.quadraticCurveTo(14 - Math.sin(p) * 3, -4, 10 - Math.sin(p) * 4, -12);
    ctx.stroke();

    // Shaggy algae-tinted fur body
    ctx.fillStyle = '#7e8462';
    ctx.beginPath();
    ctx.ellipse(0, isRest ? 8 : 7, 15, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9ea086';
    ctx.beginPath();
    ctx.ellipse(1, 8, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gentle masked face
    ctx.fillStyle = '#dbd3be';
    ctx.beginPath();
    ctx.arc(isRest ? 8 : 11, 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f4638';
    ctx.beginPath();
    ctx.ellipse(isRest ? 10 : 13, 1.5, 3, 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#201a14';
    ctx.beginPath();
    ctx.arc(isRest ? 11 : 14, 1, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return c;
}

function drawCaimanSheet(): HTMLCanvasElement {
  const spec = ANIMAL_CATALOG.jacare_acu;
  const [c, ctx] = makeSheet(spec.frameWidth, spec.frameHeight, spec.frameCount);
  const fw = spec.frameWidth;

  for (let f = 0; f < spec.frameCount; f++) {
    ctx.save();
    ctx.translate(f * fw + fw / 2, spec.frameHeight * 0.56);

    const isSwim = f < 4;
    const isDive = f >= 7 && f < 10;
    const isStalk = f >= 10;
    const p = (f % 4) * (Math.PI / 2);
    const tailSwing = isSwim ? Math.sin(p) * 9 : isStalk ? Math.sin(p) * 5 : 2;
    const alpha = isDive ? 0.68 : 1;
    ctx.globalAlpha = alpha;

    // Armored S-curve tail
    ctx.fillStyle = '#26382b';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.quadraticCurveTo(-34, -3 + tailSwing * 0.6, -48, tailSwing);
    ctx.quadraticCurveTo(-34, 8 + tailSwing * 0.6, -14, 6);
    ctx.closePath();
    ctx.fill();

    // Stubby armored legs
    if (!isSwim && !isDive) {
      ctx.fillStyle = '#2e4434';
      ctx.fillRect(-10, 6, 8, 8);
      ctx.fillRect(10, 6, 8, 8);
    }

    // Dark scaled body with dorsal osteoderms
    const g = ctx.createLinearGradient(0, -10, 0, 8);
    g.addColorStop(0, '#445e49');
    g.addColorStop(1, '#1f2e23');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(2, 1, 22, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5c7559';
    for (let x = -14; x <= 14; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x - 2, -6);
      ctx.lineTo(x + 1, -10);
      ctx.lineTo(x + 4, -6);
      ctx.closePath();
      ctx.fill();
    }

    // Long tapered jaws & glowing golden slit eye
    ctx.fillStyle = '#2e4234';
    ctx.beginPath();
    ctx.moveTo(16, -4);
    ctx.lineTo(44, -1);
    ctx.lineTo(42, 5);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8d068';
    ctx.beginPath();
    ctx.ellipse(24, -4, 2.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#141a15';
    ctx.fillRect(23.5, -5.5, 1, 3);

    if (isSwim || isDive) {
      ctx.strokeStyle = 'rgba(210, 240, 232, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-40, 8);
      ctx.quadraticCurveTo(0, 11 + Math.sin(p) * 1.5, 38, 7);
      ctx.stroke();
    }
    ctx.restore();
  }
  return c;
}

export function registerAnimalTextures(scene: Phaser.Scene): void {
  const builders: Record<SpeciesId, () => HTMLCanvasElement> = {
    onca_pintada: () => drawJaguarSheet(false),
    filhote_onca: () => drawJaguarSheet(true),
    arara_vermelha: () => drawBirdSheet(true),
    tucano: () => drawBirdSheet(false),
    macaco_prego: drawMonkeySheet,
    capivara: () => drawCapybaraOrTapirSheet(false),
    anta: () => drawCapybaraOrTapirSheet(true),
    peixe_boi: () => drawAquaticSheet('peixe_boi'),
    boto_cor_de_rosa: () => drawAquaticSheet('boto_cor_de_rosa'),
    ariranha: () => drawAquaticSheet('ariranha'),
    preguica: drawSlothSheet,
    jacare_acu: drawCaimanSheet,
  };

  (Object.keys(builders) as SpeciesId[]).forEach((speciesId) => {
    const spec = ANIMAL_CATALOG[speciesId];
    const texKey = `animal_${speciesId}`;
    if (!scene.textures.exists(texKey)) {
      const canvas = builders[speciesId]();
      scene.textures.addSpriteSheet(texKey, canvas as unknown as HTMLImageElement, {
        frameWidth: spec.frameWidth,
        frameHeight: spec.frameHeight,
      });
    }

    const strips = ANIMAL_ANIM_STRIPS[speciesId];
    for (const strip of strips) {
      const animKey = `${texKey}_${strip.name}`;
      if (!scene.anims.exists(animKey)) {
        scene.anims.create({
          key: animKey,
          frames: scene.anims.generateFrameNumbers(texKey, {
            start: strip.start,
            end: strip.end,
          }),
          frameRate: strip.frameRate,
          repeat: strip.repeat,
        });
      }
    }
  });
}
