import Phaser from 'phaser';

/**
 * Generates rich procedural painted-style textures for Etapa 8 hazards:
 * layered flames, feathered smoke puffs, embers, scorched earth decals,
 * rope snares, tangled fishing nets, clandestine evidence clues, and
 * top-down human poacher sprites (visually distinct from the vet heroes).
 */
export function ensureHazardTextures(scene: Phaser.Scene): void {
  const tex = scene.textures;

  // 1. Layered flickering flame frame textures (3 frames for organic animation)
  for (let frame = 0; frame < 3; frame++) {
    const key = `hazard_fire_${frame}`;
    if (tex.exists(key)) continue;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 80;
    const ctx = c.getContext('2d')!;
    const sway = (frame - 1) * 4;

    // Warm base glow
    const glow = ctx.createRadialGradient(32, 60, 4, 32, 56, 30);
    glow.addColorStop(0, 'rgba(255,140,35,0.58)');
    glow.addColorStop(0.55, 'rgba(220,65,15,0.22)');
    glow.addColorStop(1, 'rgba(220,65,15,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(32, 56, 30, 0, Math.PI * 2);
    ctx.fill();

    // Outer crimson/orange flame tongue
    const outer = ctx.createLinearGradient(32, 10, 32, 70);
    outer.addColorStop(0, 'rgba(255,95,25,0.0)');
    outer.addColorStop(0.25, 'rgba(235,78,18,0.88)');
    outer.addColorStop(0.7, 'rgba(255,145,28,0.95)');
    outer.addColorStop(1, 'rgba(255,215,100,0.92)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.moveTo(32, 72);
    ctx.bezierCurveTo(10, 66, 8, 42, 24 + sway * 0.5, 22);
    ctx.quadraticCurveTo(32 + sway, 6, 38 + sway * 0.7, 22);
    ctx.bezierCurveTo(56, 40, 54, 66, 32, 72);
    ctx.fill();

    // Inner bright core
    const inner = ctx.createLinearGradient(32, 26, 32, 70);
    inner.addColorStop(0, 'rgba(255,235,140,0.88)');
    inner.addColorStop(1, 'rgba(255,252,225,0.98)');
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.moveTo(32, 68);
    ctx.bezierCurveTo(20, 64, 21, 46, 30 - sway * 0.4, 30);
    ctx.quadraticCurveTo(34 + sway * 0.3, 24, 37 + sway * 0.3, 35);
    ctx.bezierCurveTo(44, 48, 42, 64, 32, 68);
    ctx.fill();

    tex.addCanvas(key, c);
  }

  // 2. Soft feathered smoke puff
  if (!tex.exists('hazard_smoke')) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    const puffs = [
      {x: 48, y: 48, r: 34, a: 0.42},
      {x: 34, y: 52, r: 24, a: 0.34},
      {x: 62, y: 46, r: 26, a: 0.32},
      {x: 46, y: 34, r: 22, a: 0.28},
    ];
    for (const p of puffs) {
      const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(68,64,58,${p.a})`);
      g.addColorStop(0.55, `rgba(88,82,74,${p.a * 0.65})`);
      g.addColorStop(1, 'rgba(88,82,74,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    tex.addCanvas('hazard_smoke', c);
  }

  // 3. Glowing ember spark
  if (!tex.exists('hazard_ember')) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 7);
    g.addColorStop(0, 'rgba(255,248,200,1)');
    g.addColorStop(0.45, 'rgba(255,145,40,0.9)');
    g.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 16);
    tex.addCanvas('hazard_ember', c);
  }

  // 4. Scorched earth decal
  if (!tex.exists('hazard_scorch')) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 120;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(80, 60, 10, 80, 60, 74);
    g.addColorStop(0, 'rgba(24,18,14,0.68)');
    g.addColorStop(0.55, 'rgba(42,30,22,0.42)');
    g.addColorStop(1, 'rgba(42,30,22,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(80, 60, 76, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    // Subtle ash streaks
    ctx.fillStyle = 'rgba(98,88,78,0.28)';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(80 + Math.cos(a) * 28, 60 + Math.sin(a) * 18, 12, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    tex.addCanvas('hazard_scorch', c);
  }

  // 5. Rope snare trap
  if (!tex.exists('hazard_trap_snare')) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(24, 28, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wooden stake
    ctx.fillStyle = '#5c4028';
    ctx.fillRect(31, 14, 5, 22);
    ctx.fillStyle = '#7c5636';
    ctx.fillRect(32, 15, 2, 19);
    // Nylon/rope loop
    ctx.strokeStyle = '#d4b886';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(20, 26, 12, 8, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#a08456';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(31, 22);
    ctx.quadraticCurveTo(28, 25, 28, 28);
    ctx.stroke();
    // Orange hazard marker ribbon
    ctx.fillStyle = '#e86f34';
    ctx.fillRect(34, 15, 7, 3);
    tex.addCanvas('hazard_trap_snare', c);
  }

  // 6. Tangled abandoned net
  if (!tex.exists('hazard_trap_net')) {
    const c = document.createElement('canvas');
    c.width = 56;
    c.height = 44;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = 'rgba(20,30,24,0.28)';
    ctx.beginPath();
    ctx.ellipse(28, 24, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8fa49a';
    ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(8, 22 + i * 5);
      ctx.quadraticCurveTo(28, 12 + i * 6, 48, 24 + i * 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(28 + i * 8, 8);
      ctx.quadraticCurveTo(26 + i * 6, 22, 30 + i * 7, 36);
      ctx.stroke();
    }
    // Cork floats
    ctx.fillStyle = '#d98f46';
    for (const fx of [14, 28, 42]) {
      ctx.beginPath();
      ctx.arc(fx, 14 + (fx === 28 ? -2 : 2), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    tex.addCanvas('hazard_trap_net', c);
  }

  // 7. Poacher trail / clandestine evidence marker
  if (!tex.exists('hazard_evidence')) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d')!;
    // Boot prints
    ctx.fillStyle = 'rgba(42,30,20,0.68)';
    ctx.beginPath();
    ctx.ellipse(16, 22, 5, 9, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(29, 30, 5, 9, -0.25, 0, Math.PI * 2);
    ctx.fill();
    // Wooden crate / orange tape
    ctx.fillStyle = '#735336';
    ctx.fillRect(26, 10, 14, 10);
    ctx.strokeStyle = '#3d2817';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(26, 10, 14, 10);
    ctx.fillStyle = '#ef7e32';
    ctx.fillRect(10, 32, 9, 4);
    tex.addCanvas('hazard_evidence', c);
  }

  // 8. Painted top-down poacher human silhouette (khaki/slate gear, distinct from vet uniform)
  if (!tex.exists('hazard_poacher')) {
    const c = document.createElement('canvas');
    c.width = 52;
    c.height = 68;
    const ctx = c.getContext('2d')!;
    // Ground contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(26, 58, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Boots
    ctx.fillStyle = '#2d241c';
    ctx.fillRect(17, 50, 7, 10);
    ctx.fillRect(28, 50, 7, 10);
    // Cargo trousers
    ctx.fillStyle = '#474237';
    ctx.fillRect(17, 36, 8, 16);
    ctx.fillRect(27, 36, 8, 16);
    // Dark utility backpack
    ctx.fillStyle = '#2f3530';
    ctx.beginPath();
    ctx.roundRect(14, 21, 24, 17, 4);
    ctx.fill();
    // Muted olive/khaki vest
    ctx.fillStyle = '#6d6245';
    ctx.beginPath();
    ctx.roundRect(15, 22, 22, 18, 5);
    ctx.fill();
    // Strap highlight
    ctx.strokeStyle = '#383024';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(19, 22);
    ctx.lineTo(19, 39);
    ctx.moveTo(33, 22);
    ctx.lineTo(33, 39);
    ctx.stroke();
    // Head & wide-brim dark cap/hat
    ctx.fillStyle = '#b98d68';
    ctx.beginPath();
    ctx.arc(26, 15, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e352a';
    ctx.beginPath();
    ctx.ellipse(26, 11, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(18, 5, 16, 7, 3);
    ctx.fill();
    // Subtle red bandana trim for immediate threat readability
    ctx.fillStyle = '#b84938';
    ctx.fillRect(19, 21, 14, 3);
    tex.addCanvas('hazard_poacher', c);
  }
}
