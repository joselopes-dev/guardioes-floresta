import type Phaser from 'phaser';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function addTex(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (!scene.textures.exists(key)) {
    scene.textures.addCanvas(key, canvas);
  }
}

/**
 * Generates detailed hand-crafted 2D Canvas textures for the Veterinary Camp:
 * canvas field tent, expedition tents, storage tarp, field desk, supply crates,
 * solar panel, campfire ring, wooden lantern posts, signposts, wooden pier & canoe.
 */
export function registerCampTextures(scene: Phaser.Scene): void {
  // 1. Main Veterinary Field Tent (Tenda de Atendimento)
  {
    const [c, ctx] = makeCanvas(300, 220);

    // Ground contact shadow
    ctx.fillStyle = 'rgba(10, 20, 12, 0.44)';
    ctx.beginPath();
    ctx.ellipse(152, 168, 126, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    // Guy ropes extending to stakes
    ctx.strokeStyle = 'rgba(218, 206, 174, 0.65)';
    ctx.lineWidth = 1.6;
    const ropes: Array<[number, number, number, number]> = [
      [38, 124, 14, 172],
      [262, 124, 286, 172],
      [54, 86, 26, 118],
      [246, 86, 274, 118],
    ];
    for (const [x1, y1, x2, y2] of ropes) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = '#5a3d24';
      ctx.fillRect(x2 - 2, y2 - 4, 4, 8);
    }

    // Rear & side interior dark olive walls
    ctx.fillStyle = '#3e442f';
    ctx.beginPath();
    ctx.moveTo(38, 118);
    ctx.lineTo(262, 118);
    ctx.lineTo(256, 172);
    ctx.lineTo(44, 172);
    ctx.closePath();
    ctx.fill();

    // Warm lit open interior entrance showing medical desk & crate
    const innerGlow = ctx.createRadialGradient(150, 142, 10, 150, 145, 76);
    innerGlow.addColorStop(0, 'rgba(248, 202, 112, 0.85)');
    innerGlow.addColorStop(0.55, 'rgba(130, 98, 52, 0.72)');
    innerGlow.addColorStop(1, 'rgba(34, 38, 26, 0.92)');
    ctx.fillStyle = innerGlow;
    ctx.fillRect(96, 112, 108, 60);

    // Interior exam table silhouette
    ctx.fillStyle = '#cfd6cc';
    ctx.fillRect(118, 142, 62, 10);
    ctx.fillStyle = '#5a432f';
    ctx.fillRect(122, 152, 5, 18);
    ctx.fillRect(172, 152, 5, 18);
    // Medkit box inside tent
    ctx.fillStyle = '#f2f0e6';
    ctx.fillRect(102, 150, 14, 12);
    ctx.fillStyle = '#c83e32';
    ctx.fillRect(107, 152, 4, 8);
    ctx.fillRect(105, 154, 8, 4);

    // Wooden vertical tent poles
    ctx.fillStyle = '#6c4d2e';
    ctx.fillRect(42, 116, 6, 58);
    ctx.fillRect(252, 116, 6, 58);
    ctx.fillRect(94, 114, 5, 58);
    ctx.fillRect(201, 114, 5, 58);

    // Rolled canvas flaps framing doorway
    ctx.fillStyle = '#b9b18c';
    ctx.beginPath();
    ctx.moveTo(46, 114);
    ctx.quadraticCurveTo(90, 118, 96, 146);
    ctx.lineTo(96, 114);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(254, 114);
    ctx.quadraticCurveTo(210, 118, 204, 146);
    ctx.lineTo(204, 114);
    ctx.closePath();
    ctx.fill();

    // Pitched canvas roof (two slopes with sunlit top)
    const roofFront = ctx.createLinearGradient(0, 34, 0, 122);
    roofFront.addColorStop(0, '#dbd2ad');
    roofFront.addColorStop(0.55, '#beb68f');
    roofFront.addColorStop(1, '#98916d');
    ctx.fillStyle = roofFront;
    ctx.beginPath();
    ctx.moveTo(150, 26);
    ctx.lineTo(272, 108);
    ctx.lineTo(266, 126);
    ctx.lineTo(34, 126);
    ctx.lineTo(28, 108);
    ctx.closePath();
    ctx.fill();

    // Subtle canvas ridge seams & ribs
    ctx.strokeStyle = 'rgba(72, 68, 46, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, 26);
    ctx.lineTo(86, 124);
    ctx.moveTo(150, 26);
    ctx.lineTo(214, 124);
    ctx.moveTo(150, 26);
    ctx.lineTo(150, 124);
    ctx.stroke();

    // Left / right overhang shadow hem
    ctx.fillStyle = '#7c7656';
    ctx.beginPath();
    ctx.moveTo(32, 116);
    ctx.lineTo(268, 116);
    ctx.lineTo(266, 126);
    ctx.lineTo(34, 126);
    ctx.closePath();
    ctx.fill();

    // Clean veterinary medical cross emblem on canvas roof
    ctx.fillStyle = '#f5f4ec';
    ctx.beginPath();
    ctx.arc(150, 78, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c43e32';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#c43e32';
    ctx.fillRect(145, 65, 10, 26);
    ctx.fillRect(137, 73, 26, 10);

    // Timber ridge finial & hanging amber lantern
    ctx.fillStyle = '#5c4028';
    ctx.fillRect(146, 20, 8, 10);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(150, 128, 6, 0, Math.PI * 2);
    ctx.fill();

    addTex(scene, 'camp_vet_tent', c);
  }

  // 2. Explorer Tent A (olive-ochre expedition tent)
  {
    const drawSmallTent = (primary: string, shade: string, accent: string) => {
      const [c, ctx] = makeCanvas(160, 124);
      ctx.fillStyle = 'rgba(10, 20, 12, 0.42)';
      ctx.beginPath();
      ctx.ellipse(82, 96, 62, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear tent body
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(26, 90);
      ctx.quadraticCurveTo(80, 18, 134, 90);
      ctx.lineTo(122, 102);
      ctx.lineTo(38, 102);
      ctx.closePath();
      ctx.fill();

      // Main curved rainfly
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(22, 92);
      ctx.quadraticCurveTo(80, 14, 138, 92);
      ctx.quadraticCurveTo(80, 80, 22, 92);
      ctx.closePath();
      ctx.fill();

      // Accent stripe
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(52, 56);
      ctx.quadraticCurveTo(80, 42, 108, 56);
      ctx.stroke();

      // Dark mesh door flap
      ctx.fillStyle = '#252d26';
      ctx.beginPath();
      ctx.moveTo(62, 92);
      ctx.quadraticCurveTo(80, 56, 98, 92);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d4c9a2';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(80, 62);
      ctx.lineTo(80, 92);
      ctx.stroke();
      return c;
    };
    addTex(scene, 'camp_explorer_tent_a', drawSmallTent('#5a7a5c', '#364d38', '#d9a74a'));
    addTex(scene, 'camp_explorer_tent_b', drawSmallTent('#b08a52', '#705531', '#426b4c'));
  }

  // 3. Storage Tarp with Crates & Water Drums
  {
    const [c, ctx] = makeCanvas(196, 138);
    ctx.fillStyle = 'rgba(10, 20, 12, 0.42)';
    ctx.beginPath();
    ctx.ellipse(98, 106, 82, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wooden crates beneath tarp
    const drawCrate = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = '#8d653c';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#4e351d';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
      ctx.moveTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.stroke();
    };
    drawCrate(34, 72, 42, 34);
    drawCrate(82, 74, 38, 32);

    // Blue water drum
    ctx.fillStyle = '#2d6884';
    ctx.fillRect(128, 66, 28, 40);
    ctx.fillStyle = '#4890b0';
    ctx.beginPath();
    ctx.ellipse(142, 66, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b3e4f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(128, 82);
    ctx.lineTo(156, 82);
    ctx.stroke();

    // Support poles
    ctx.fillStyle = '#5c3f24';
    ctx.fillRect(24, 38, 5, 76);
    ctx.fillRect(166, 38, 5, 76);

    // Canvas tarp canopy overhead
    const tarp = ctx.createLinearGradient(0, 20, 0, 74);
    tarp.addColorStop(0, '#5a6e4c');
    tarp.addColorStop(1, '#3d4c33');
    ctx.fillStyle = tarp;
    ctx.beginPath();
    ctx.moveTo(20, 38);
    ctx.lineTo(176, 32);
    ctx.lineTo(182, 68);
    ctx.lineTo(16, 74);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 224, 198, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    addTex(scene, 'camp_storage_tarp', c);
  }

  // 4. Field Desk with Map & Radio
  {
    const [c, ctx] = makeCanvas(108, 76);
    ctx.fillStyle = 'rgba(10, 20, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(54, 58, 42, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = '#503721';
    ctx.fillRect(18, 34, 6, 26);
    ctx.fillRect(84, 34, 6, 26);
    // Tabletop
    ctx.fillStyle = '#8b633c';
    ctx.fillRect(14, 22, 80, 18);
    ctx.strokeStyle = '#4e351e';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 22, 80, 18);

    // Unrolled map sheet
    ctx.fillStyle = '#e7ddc2';
    ctx.fillRect(24, 24, 28, 12);
    ctx.strokeStyle = '#608660';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(28, 32);
    ctx.quadraticCurveTo(38, 25, 48, 30);
    ctx.stroke();

    // Field radio with antenna
    ctx.fillStyle = '#313a36';
    ctx.fillRect(66, 14, 18, 16);
    ctx.fillStyle = '#4ec982';
    ctx.fillRect(69, 18, 6, 4);
    ctx.strokeStyle = '#1e2422';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, 14);
    ctx.lineTo(84, 2);
    ctx.stroke();

    addTex(scene, 'camp_field_desk', c);
  }

  // 5. Supply Crates Stack
  {
    const [c, ctx] = makeCanvas(92, 76);
    ctx.fillStyle = 'rgba(10, 20, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(46, 56, 36, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const box = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#45301a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.beginPath();
      ctx.moveTo(x, y + h * 0.5);
      ctx.lineTo(x + w, y + h * 0.5);
      ctx.stroke();
    };
    box(14, 30, 34, 28, '#986e43');
    box(44, 34, 34, 24, '#7d5a36');
    box(26, 10, 30, 22, '#a87d4e');
    addTex(scene, 'camp_supply_crates', c);
  }

  // 6. Solar Panel Station
  {
    const [c, ctx] = makeCanvas(86, 80);
    ctx.fillStyle = 'rgba(10, 20, 12, 0.35)';
    ctx.beginPath();
    ctx.ellipse(43, 62, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4f5a5c';
    ctx.fillRect(40, 34, 6, 30);
    ctx.save();
    ctx.translate(43, 28);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#1b385a';
    ctx.fillRect(-30, -16, 60, 32);
    ctx.strokeStyle = '#a4b2b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(-30, -16, 60, 32);
    ctx.strokeStyle = 'rgba(148, 198, 236, 0.45)';
    ctx.lineWidth = 1;
    for (let x = -18; x <= 18; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, -16);
      ctx.lineTo(x, 16);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.restore();
    addTex(scene, 'camp_solar_panel', c);
  }

  // 7. Campfire Ring (stone ring with soft embers)
  {
    const [c, ctx] = makeCanvas(76, 56);
    ctx.fillStyle = '#362d26';
    ctx.beginPath();
    ctx.ellipse(38, 30, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Crossed charred logs
    ctx.strokeStyle = '#47301e';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, 24);
    ctx.lineTo(50, 36);
    ctx.moveTo(50, 24);
    ctx.lineTo(26, 36);
    ctx.stroke();
    // Warm ember glow
    const ember = ctx.createRadialGradient(38, 30, 2, 38, 30, 12);
    ember.addColorStop(0, '#ffd473');
    ember.addColorStop(0.5, '#d96926');
    ember.addColorStop(1, 'rgba(140, 48, 12, 0)');
    ctx.fillStyle = ember;
    ctx.beginPath();
    ctx.arc(38, 30, 12, 0, Math.PI * 2);
    ctx.fill();
    // Ring of river stones
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#787b72' : '#585c54';
      ctx.beginPath();
      ctx.ellipse(38 + Math.cos(a) * 23, 30 + Math.sin(a) * 14, 7, 5.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    addTex(scene, 'camp_campfire_ring', c);
  }

  // 8. Hanging Lantern Post
  {
    const [c, ctx] = makeCanvas(64, 96);
    ctx.fillStyle = 'rgba(10, 20, 12, 0.32)';
    ctx.beginPath();
    ctx.ellipse(32, 82, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(26, 20, 6, 62);
    ctx.fillRect(26, 20, 22, 5);
    // Amber glow halo
    const glow = ctx.createRadialGradient(45, 36, 2, 45, 36, 22);
    glow.addColorStop(0, 'rgba(255, 224, 132, 0.95)');
    glow.addColorStop(0.45, 'rgba(242, 166, 62, 0.45)');
    glow.addColorStop(1, 'rgba(242, 166, 62, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(45, 36, 22, 0, Math.PI * 2);
    ctx.fill();
    // Lantern frame
    ctx.fillStyle = '#2d2924';
    ctx.fillRect(40, 26, 10, 4);
    ctx.fillRect(40, 40, 10, 3);
    ctx.fillStyle = '#ffe59c';
    ctx.fillRect(42, 30, 6, 10);
    addTex(scene, 'camp_lantern_post', c);
  }

  // 9. Wooden Signpost Base
  {
    const [c, ctx] = makeCanvas(96, 78);
    ctx.fillStyle = 'rgba(10, 20, 12, 0.36)';
    ctx.beginPath();
    ctx.ellipse(48, 66, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#563922';
    ctx.fillRect(44, 24, 8, 44);
    // Wooden arrow plaque
    ctx.fillStyle = '#926a40';
    ctx.beginPath();
    ctx.moveTo(14, 20);
    ctx.lineTo(74, 20);
    ctx.lineTo(84, 32);
    ctx.lineTo(74, 44);
    ctx.lineTo(14, 44);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a311c';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    addTex(scene, 'camp_signpost', c);
  }

  // 10. Wooden River Pier (Cais)
  {
    const [c, ctx] = makeCanvas(244, 112);
    // Shadow cast on water
    ctx.fillStyle = 'rgba(6, 24, 24, 0.45)';
    ctx.fillRect(10, 26, 222, 78);

    // Timber pilings going down into water
    for (let x = 22; x <= 214; x += 62) {
      ctx.fillStyle = '#3f2c1c';
      ctx.fillRect(x, 78, 12, 26);
      ctx.fillStyle = 'rgba(220, 244, 236, 0.38)';
      ctx.beginPath();
      ctx.ellipse(x + 6, 102, 11, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main weathered plank deck
    for (let x = 8; x < 230; x += 14) {
      const tone = (x / 14) % 3 === 0 ? '#8c6946' : (x / 14) % 2 === 0 ? '#7d5c3d' : '#96714d';
      ctx.fillStyle = tone;
      ctx.fillRect(x, 18, 12, 68);
      ctx.fillStyle = 'rgba(42, 28, 16, 0.45)';
      ctx.fillRect(x + 12, 18, 2, 68);
      // Nail dots
      ctx.fillStyle = '#3b2b1e';
      ctx.fillRect(x + 4, 24, 2, 2);
      ctx.fillRect(x + 4, 78, 2, 2);
    }

    // Top/bottom timber beams
    ctx.fillStyle = '#5c4028';
    ctx.fillRect(8, 16, 224, 6);
    ctx.fillRect(8, 82, 224, 6);

    // Mooring bollards
    for (const bx of [20, 214]) {
      ctx.fillStyle = '#6c4d31';
      ctx.fillRect(bx, 6, 12, 18);
      ctx.fillStyle = '#9c7752';
      ctx.beginPath();
      ctx.ellipse(bx + 6, 6, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6c4d31';
      ctx.fillRect(bx, 74, 12, 18);
      ctx.fillStyle = '#9c7752';
      ctx.beginPath();
      ctx.ellipse(bx + 6, 74, 6, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    addTex(scene, 'camp_pier', c);
  }

  // 11. Wooden Expedition Canoe (Canoa)
  {
    const [c, ctx] = makeCanvas(136, 56);
    ctx.fillStyle = 'rgba(6, 24, 24, 0.45)';
    ctx.beginPath();
    ctx.ellipse(70, 32, 58, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer hull
    const hull = ctx.createLinearGradient(0, 12, 0, 44);
    hull.addColorStop(0, '#96663c');
    hull.addColorStop(0.55, '#6e4726');
    hull.addColorStop(1, '#3d2614');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(8, 28);
    ctx.quadraticCurveTo(38, 6, 68, 6);
    ctx.quadraticCurveTo(98, 6, 128, 28);
    ctx.quadraticCurveTo(98, 48, 68, 48);
    ctx.quadraticCurveTo(38, 48, 8, 28);
    ctx.closePath();
    ctx.fill();

    // Inner hollow cavity
    ctx.fillStyle = '#472c18';
    ctx.beginPath();
    ctx.moveTo(22, 28);
    ctx.quadraticCurveTo(44, 13, 68, 13);
    ctx.quadraticCurveTo(92, 13, 114, 28);
    ctx.quadraticCurveTo(92, 42, 68, 42);
    ctx.quadraticCurveTo(44, 42, 22, 28);
    ctx.closePath();
    ctx.fill();

    // Benches & paddle
    ctx.fillStyle = '#9c734b';
    ctx.fillRect(46, 15, 7, 26);
    ctx.fillRect(82, 15, 7, 26);
    ctx.strokeStyle = '#c9a678';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, 30);
    ctx.lineTo(100, 22);
    ctx.stroke();
    addTex(scene, 'camp_canoe', c);
  }
}
