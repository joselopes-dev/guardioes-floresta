import type Phaser from 'phaser';
import {
  VETERINARIAN_PROFILES,
  type VeterinarianProfile,
  type VeterinarianSpritePalette,
} from '../data/characters';
import {Direction8, VeterinarianId} from '../engine/types';

export const CHAR_FRAME_W = 64;
export const CHAR_FRAME_H = 80;
export const FRAMES_PER_DIR = 29;

export type CharacterAnimStateKey =
  | 'idle'
  | 'walk'
  | 'run'
  | 'interact'
  | 'treat'
  | 'carry'
  | 'hurt';

// Frame indices inside each direction row:
// 0..1:   idle (2 frames)
// 2..7:   walk (6 frames)
// 8..13:  run (6 frames)
// 14..17: interact (4 frames)
// 18..21: treat (4 frames — Tratando animais)
// 22..25: carry (4 frames — Carregando animais)
// 26..28: hurt (3 frames — Recebendo dano)
export const ANIM_FRAME_RANGES: Record<CharacterAnimStateKey, {start: number; count: number; fps: number; repeat: number}> = {
  idle: {start: 0, count: 2, fps: 2.2, repeat: -1},
  walk: {start: 2, count: 6, fps: 10, repeat: -1},
  run: {start: 8, count: 6, fps: 14, repeat: -1},
  interact: {start: 14, count: 4, fps: 10, repeat: 0},
  treat: {start: 18, count: 4, fps: 7, repeat: -1},
  carry: {start: 22, count: 4, fps: 8, repeat: -1},
  hurt: {start: 26, count: 3, fps: 11, repeat: 0},
};

const DIR_KEYS: Record<Direction8, string> = {
  [Direction8.S]: 's',
  [Direction8.SW]: 'sw',
  [Direction8.W]: 'w',
  [Direction8.NW]: 'nw',
  [Direction8.N]: 'n',
  [Direction8.NE]: 'ne',
  [Direction8.E]: 'e',
  [Direction8.SE]: 'se',
};

export function getPlayerAnimKey(
  veterinarianId: VeterinarianId,
  state: CharacterAnimStateKey,
  dir: Direction8,
): string {
  return `player_${veterinarianId}_${state}_${DIR_KEYS[dir]}`;
}

export interface CharacterPoseParams {
  stride: number;
  bounceY: number;
  leanX: number;
  breath: number;
  reach: number;
  kneel: number; // 0..1 crouch for treating animals
  carry: number; // 0..1 cradling rescue bundle
  hurtFlash: number; // 0..1 impact recoil tint
  treatPulse: number; // 0..1 medical stabilization glow
}

/**
 * Draws an anatomically proportioned 2D RPG field veterinarian in any of the
 * 8 compass directions with gloves, exploration boots, backpack, medical emblem,
 * and unique accessories (stethoscope for Eloise, rope/radio for Eloá, binoculars for Noah).
 * Exported so CharacterSelectModal can render live animated previews from the same art.
 */
export function drawVeterinarianFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: Direction8,
  pose: CharacterPoseParams,
  p: VeterinarianSpritePalette,
): void {
  ctx.save();
  ctx.translate(ox + CHAR_FRAME_W / 2, oy + CHAR_FRAME_H / 2 + 2);

  const angle = Math.PI / 2 + (dir * Math.PI) / 4;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const isSide = Math.abs(fx) > 0.45;
  const mirror = fx < -0.15 ? -1 : 1;
  const facingBack = fy < -0.35;
  const facingFront = fy > 0.35;
  const sw = p.shoulderScale;

  const kneelOffset = pose.kneel * 7.2;
  const recoilShiftX = pose.hurtFlash * -fx * 4.5;
  const cx = pose.leanX * fx * 3 + recoilShiftX;
  const bob = pose.bounceY + kneelOffset;

  // Grounded elliptical contact shadow
  ctx.fillStyle = 'rgba(8, 18, 10, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 27, 13.5 * sw + pose.kneel * 2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawLeg = (side: -1 | 1, phase: number, isBackLeg: boolean) => {
    const hipX = (isSide ? side * 2.5 : side * 5.2) * sw;
    const strideX = isSide ? phase * 7.2 * mirror : 0;
    const strideY = facingFront || facingBack ? phase * 4.4 : -Math.abs(phase) * 2.0;
    const footX = hipX + strideX + (pose.kneel > 0.2 ? side * 1.4 : 0);
    const footY = 23 + strideY + pose.bounceY * 0.2;

    // Cargo trouser leg
    ctx.strokeStyle = isBackLeg ? p.pantsShade : p.pants;
    ctx.lineWidth = 6.2 * (sw > 1.03 ? 1.06 : 1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX + cx * 0.2, 7 + bob);
    ctx.lineTo((hipX + footX) * 0.5 + cx * 0.1 + (pose.kneel > 0.2 ? fx * 3.5 : 0), 15.5 + kneelOffset * 0.5 + strideY * 0.45);
    ctx.lineTo(footX, footY);
    ctx.stroke();

    // Laced exploration boot
    ctx.fillStyle = p.boot;
    ctx.beginPath();
    ctx.ellipse(footX + fx * 2.2, footY + 1.8, 4.4, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d1c12';
    ctx.fillRect(footX + fx * 0.4 - 2.6, footY + 2.8, 5.4, 1.4);
  };

  const drawArm = (side: -1 | 1, swing: number, reaching: boolean) => {
    const shoulderX = (isSide ? side * 3.5 : side * 9.5) * sw;
    const shoulderY = -8 + bob - pose.breath * 0.7;

    let rx = isSide ? swing * 7.2 * mirror : side * 1.4;
    let ry = facingFront || facingBack ? 11 + swing * 3.5 : 11 - Math.abs(swing) * 2.4;

    if (pose.carry > 0.1) {
      rx = fx * 8.5 * pose.carry + side * 2.4 * (1 - Math.abs(fx));
      ry = 6.5 + fy * 2.2;
    } else if (pose.kneel > 0.1) {
      rx = fx * 9.0 + side * (facingFront ? -2.2 : 1.0) * pose.treatPulse;
      ry = 9.0 + fy * 2.5;
    } else if (reaching) {
      rx = fx * 11 * pose.reach;
      ry = 2 + fy * 4 * pose.reach - 4 * pose.reach;
    }

    const handX = shoulderX + rx + cx * 0.4;
    const handY = shoulderY + ry;

    // Rolled field shirt sleeve
    ctx.strokeStyle = side === -1 && fx > 0.2 ? p.shirtShade : p.shirt;
    ctx.lineWidth = 5.4 * (sw > 1.03 ? 1.06 : 1);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX + cx * 0.6, shoulderY);
    ctx.lineTo(shoulderX + rx * 0.52 + cx * 0.5, shoulderY + ry * 0.48);
    ctx.stroke();

    // Forearm skin
    ctx.strokeStyle = side === -1 && fx > 0.2 ? p.skinShade : p.skinBase;
    ctx.lineWidth = 4.1;
    ctx.beginPath();
    ctx.moveTo(shoulderX + rx * 0.52 + cx * 0.5, shoulderY + ry * 0.48);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Field leather glove
    ctx.fillStyle = side === -1 && fx > 0.2 ? p.gloveShade : p.glove;
    ctx.beginPath();
    ctx.arc(handX, handY, 3.0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawBackpack = () => {
    const px = -fx * 6.2 + cx * 0.5;
    const py = -1 + bob - pose.breath * 0.6;
    ctx.fillStyle = p.packLeather;
    ctx.beginPath();
    ctx.roundRect(px - (isSide ? 5.8 : 8.8), py - 9, isSide ? 11.6 : 17.6, 17.5, 4);
    ctx.fill();
    ctx.strokeStyle = p.packShade;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Medical cross badge on rescue backpack
    if (facingBack) {
      ctx.fillStyle = '#f2f0e6';
      ctx.fillRect(px - 3.6, py - 4, 7.2, 7.2);
      ctx.fillStyle = '#c43e32';
      ctx.fillRect(px - 1.1, py - 3, 2.2, 5.2);
      ctx.fillRect(px - 2.6, py - 1.5, 5.2, 2.2);
    } else {
      ctx.fillStyle = '#c43e32';
      ctx.fillRect(px - 2, py - 1, 4, 2);
    }
  };

  const drawCarryBundle = () => {
    if (pose.carry <= 0.1) return;
    const bx = fx * 10 + cx * 0.3;
    const by = 4 + bob + fy * 3;
    // Soft olive-cream rescue blanket cradling a small animal silhouette
    ctx.fillStyle = '#d4c8a6';
    ctx.beginPath();
    ctx.ellipse(bx, by, 9.5, 6.2, fx * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f6448';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Gentle head tuft peeking out
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    ctx.arc(bx + (facingBack ? 0 : 4.2), by - 2.6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  };

  // Back layers
  if (!facingBack) drawBackpack();
  drawLeg(-1, -pose.stride, true);
  drawLeg(1, pose.stride, false);

  if (facingFront) {
    drawArm(-1, pose.stride, false);
  } else {
    drawArm(1, -pose.stride, pose.reach > 0.1 && fx >= 0);
  }

  // Torso
  const torsoX = cx * 0.6;
  const torsoY = -2 + bob - pose.breath * 0.8;
  const halfW = (isSide ? 7.5 : 9.5) * sw;

  ctx.fillStyle = p.shirt;
  ctx.beginPath();
  ctx.roundRect(torsoX - halfW, torsoY - 10, halfW * 2, 21, 5);
  ctx.fill();

  ctx.fillStyle = p.vest;
  ctx.beginPath();
  ctx.roundRect(torsoX - halfW + 0.5, torsoY - 9, halfW * 2 - 1, 17, 4);
  ctx.fill();
  ctx.strokeStyle = p.vestShade;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (facingFront) {
    ctx.fillStyle = p.shirt;
    ctx.fillRect(torsoX - 2.2, torsoY - 9, 4.4, 17);
    ctx.fillStyle = p.vestShade;
    ctx.fillRect(torsoX - halfW + 2.2, torsoY + 1, 4.2, 4.2);
    ctx.fillRect(torsoX + halfW - 6.4, torsoY + 1, 4.2, 4.2);
    ctx.strokeStyle = p.packLeather;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(torsoX - 6.5 * sw, torsoY - 8);
    ctx.lineTo(torsoX + 6.5 * sw, torsoY + 7);
    ctx.stroke();

    // Unique field accessories matching full-body concept art
    if (p.accessory === 'stethoscope') {
      ctx.strokeStyle = '#3a4245';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(torsoX, torsoY - 5, 4.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.fillStyle = '#c8d0d2';
      ctx.beginPath();
      ctx.arc(torsoX + 3.4, torsoY - 0.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.accessory === 'binoculars') {
      ctx.fillStyle = '#3d3932';
      ctx.fillRect(torsoX - 3.6, torsoY - 2.2, 3.0, 4.2);
      ctx.fillRect(torsoX + 0.6, torsoY - 2.2, 3.0, 4.2);
      ctx.fillStyle = '#8b6844';
      ctx.fillRect(torsoX - 1.2, torsoY - 1.2, 2.4, 1.4);
    } else {
      // Eloá's radio & rope coil at hip
      ctx.fillStyle = '#2f3834';
      ctx.fillRect(torsoX + halfW - 4.8, torsoY - 2.4, 3.2, 5.2);
      ctx.strokeStyle = '#c7a46c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(torsoX - halfW + 1.5, torsoY + 8, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Utility belt
  ctx.fillStyle = p.packShade;
  ctx.fillRect(torsoX - halfW + 0.5, torsoY + 7, halfW * 2 - 1, 3.5);
  ctx.fillStyle = '#d9b25f';
  ctx.fillRect(torsoX + fx * 3 - 2, torsoY + 7.2, 4, 3);

  // Carry bundle sits in front of chest when facing front/side
  if (!facingBack) drawCarryBundle();

  // Neck scarf / bandana
  ctx.fillStyle = p.bandana;
  ctx.beginPath();
  ctx.ellipse(torsoX, torsoY - 9.5, (isSide ? 6.5 : 7.8) * sw, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.bandanaAccent;
  ctx.beginPath();
  ctx.arc(torsoX + fx * 3.5, torsoY - 8.2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Front layers
  if (facingBack) {
    drawCarryBundle();
    drawBackpack();
  }
  if (facingFront) {
    drawArm(1, -pose.stride, pose.reach > 0.1);
  } else {
    drawArm(-1, pose.stride, pose.reach > 0.1 && fx < 0);
  }

  // Head & hairstyle
  const headX = cx * 0.9;
  const headY = -20 + bob - pose.breath * 1.1;

  if (p.hairStyle === 'ponytail') {
    const tailX = headX - fx * 8.5 + Math.sin(pose.stride * Math.PI) * 1.8 * -fy;
    const tailY = headY + (facingBack ? 5 : 2) + Math.abs(pose.stride) * 1.4;
    ctx.fillStyle = p.hairDark;
    ctx.beginPath();
    ctx.ellipse(tailX, tailY, 5.2, 7.6, -fx * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.hairHighlight;
    ctx.beginPath();
    ctx.ellipse(tailX - 1.2, tailY - 2, 2, 4, -fx * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.hairStyle === 'braid') {
    const bx = headX + (facingFront ? 6.4 : -fx * 5.2);
    const by = headY + 4;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? p.hairDark : p.hairHighlight;
      ctx.beginPath();
      ctx.ellipse(
        bx + i * 0.6 + Math.sin(pose.stride * Math.PI) * 0.7,
        by + i * 3.8,
        3.1 - i * 0.35,
        2.8,
        0.18,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }

  // Neck
  ctx.fillStyle = p.skinShade;
  ctx.fillRect(headX - 2.6, headY + 6.5, 5.2, 4);

  // Head
  ctx.fillStyle = facingBack ? p.hairDark : p.skinBase;
  ctx.beginPath();
  ctx.ellipse(headX, headY, p.hasStubble ? 8.4 : 8.2, 9.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!facingBack) {
    if (p.hasStubble) {
      ctx.fillStyle = 'rgba(28, 22, 18, 0.24)';
      ctx.beginPath();
      ctx.ellipse(headX + fx * 1.4, headY + 5.8, 6.2, 3.4, 0, 0, Math.PI);
      ctx.fill();
    }

    const eyeOffsetX = fx * 3.4;
    const eyeY = headY + 0.8 + fy * 1.1;
    ctx.fillStyle = '#231710';
    if (isSide) {
      ctx.beginPath();
      ctx.arc(headX + eyeOffsetX + mirror * 1.4, eyeY, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.skinShade;
      ctx.beginPath();
      ctx.arc(headX + mirror * 7.6, headY + 2.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(headX - 3 + eyeOffsetX * 0.3, eyeY, 1.3, 0, Math.PI * 2);
      ctx.arc(headX + 3 + eyeOffsetX * 0.3, eyeY, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7e4830';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(headX + eyeOffsetX * 0.2, eyeY + 3.2, 2.3, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  // Hair cap
  ctx.fillStyle = p.hairDark;
  ctx.beginPath();
  if (facingBack) {
    ctx.ellipse(headX, headY - 1, 8.9, 9.4, 0, 0, Math.PI * 2);
  } else if (p.hairStyle === 'short_wavy') {
    ctx.ellipse(headX - fx * 0.8, headY - 4.6, 8.9, 6.5, 0, Math.PI * 0.88, Math.PI * 2.12);
    ctx.lineTo(headX + 8.6, headY - 1.5);
    ctx.quadraticCurveTo(headX + fx * 2, headY - 7.5, headX - 8.6, headY - 1.5);
  } else if (p.hairStyle === 'braid') {
    ctx.ellipse(headX - fx * 1.1, headY - 4.1, 9.3, 6.7, 0, Math.PI * 0.85, Math.PI * 2.15);
    ctx.lineTo(headX + 9.1, headY - 0.5);
    ctx.quadraticCurveTo(headX + fx * 2, headY - 6.8, headX - 9.1, headY - 0.5);
  } else {
    ctx.ellipse(headX - fx * 1.2, headY - 4.2, 8.7, 6.2, 0, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(headX + 8.5, headY - 2);
    ctx.quadraticCurveTo(headX + fx * 2, headY - 7, headX - 8.5, headY - 2);
  }
  ctx.fill();

  ctx.strokeStyle = p.hairHighlight;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(headX - 1.5, headY - 4.8, 5.2, Math.PI * 1.1, Math.PI * 1.65);
  ctx.stroke();

  // Subtle medical care spark during TREAT animation
  if (pose.treatPulse > 0.15) {
    ctx.fillStyle = `rgba(92, 232, 168, ${0.45 * pose.treatPulse})`;
    ctx.beginPath();
    ctx.arc(fx * 14, bob + 3 + fy * 4, 5.5 + pose.treatPulse * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(240, 255, 246, ${0.8 * pose.treatPulse})`;
    ctx.fillRect(fx * 14 - 1, bob + 3 + fy * 4 - 3.5, 2, 7);
    ctx.fillRect(fx * 14 - 3.5, bob + 3 + fy * 4 - 1, 7, 2);
  }

  // Subtle crimson flash aura during HURT animation
  if (pose.hurtFlash > 0.1) {
    ctx.fillStyle = `rgba(224, 72, 62, ${0.26 * pose.hurtFlash})`;
    ctx.beginPath();
    ctx.ellipse(0, 2, 18 * sw, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function getPoseForAnimFrame(state: CharacterAnimStateKey, frameIdx: number): CharacterPoseParams {
  const base: CharacterPoseParams = {
    stride: 0,
    bounceY: 0,
    leanX: 0,
    breath: 0,
    reach: 0,
    kneel: 0,
    carry: 0,
    hurtFlash: 0,
    treatPulse: 0,
  };

  if (state === 'idle') {
    return {...base, bounceY: frameIdx === 1 ? -0.4 : 0, breath: frameIdx === 1 ? 1 : 0};
  }
  if (state === 'walk') {
    const t = (frameIdx / 6) * Math.PI * 2;
    return {...base, stride: Math.sin(t) * 0.82, bounceY: -Math.abs(Math.cos(t)) * 2.1, leanX: 0.25, breath: 0.3};
  }
  if (state === 'run') {
    const t = (frameIdx / 6) * Math.PI * 2;
    return {...base, stride: Math.sin(t) * 1.18, bounceY: -Math.abs(Math.cos(t)) * 3.8, leanX: 0.95, breath: 0.6};
  }
  if (state === 'interact') {
    const reach = frameIdx === 0 ? 0.35 : frameIdx === 1 ? 0.95 : frameIdx === 2 ? 1.0 : 0.4;
    return {...base, bounceY: frameIdx === 1 || frameIdx === 2 ? 2.2 : 0, leanX: reach * 0.7, breath: 0.2, reach};
  }
  if (state === 'treat') {
    const pulse = Math.sin((frameIdx / 4) * Math.PI);
    return {...base, kneel: 0.92, treatPulse: Math.max(0.2, pulse), breath: 0.5};
  }
  if (state === 'carry') {
    const t = (frameIdx / 4) * Math.PI * 2;
    return {...base, stride: Math.sin(t) * 0.56, bounceY: -Math.abs(Math.cos(t)) * 1.4, carry: 1, breath: 0.4};
  }
  // hurt
  const flash = frameIdx === 0 ? 1 : frameIdx === 1 ? 0.75 : 0.28;
  return {...base, leanX: -0.6 * flash, hurtFlash: flash, bounceY: frameIdx === 1 ? -1.5 : 0};
}

function buildVeterinarianSheet(scene: Phaser.Scene, profile: VeterinarianProfile): void {
  const key = profile.sheetKey;
  if (scene.textures.exists(key)) return;

  const canvas = document.createElement('canvas');
  canvas.width = CHAR_FRAME_W * FRAMES_PER_DIR;
  canvas.height = CHAR_FRAME_H * 8;
  const ctx = canvas.getContext('2d')!;

  const animKeys = Object.keys(ANIM_FRAME_RANGES) as CharacterAnimStateKey[];

  for (let dir = 0; dir < 8; dir++) {
    const oy = dir * CHAR_FRAME_H;
    const d = dir as Direction8;

    for (const animState of animKeys) {
      const def = ANIM_FRAME_RANGES[animState];
      for (let f = 0; f < def.count; f++) {
        drawVeterinarianFrame(
          ctx,
          (def.start + f) * CHAR_FRAME_W,
          oy,
          d,
          getPoseForAnimFrame(animState, f),
          profile.spritePalette,
        );
      }
    }
  }

  scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
    frameWidth: CHAR_FRAME_W,
    frameHeight: CHAR_FRAME_H,
  });

  for (let dir = 0; dir < 8; dir++) {
    const base = dir * FRAMES_PER_DIR;
    const d = dir as Direction8;

    for (const animState of animKeys) {
      const def = ANIM_FRAME_RANGES[animState];
      scene.anims.create({
        key: getPlayerAnimKey(profile.id, animState, d),
        frames: scene.anims.generateFrameNumbers(key, {
          start: base + def.start,
          end: base + def.start + def.count - 1,
        }),
        frameRate: def.fps,
        repeat: def.repeat,
      });
    }
  }
}

export function registerCharacterTextures(scene: Phaser.Scene): void {
  for (const profile of VETERINARIAN_PROFILES) {
    buildVeterinarianSheet(scene, profile);
  }
}
