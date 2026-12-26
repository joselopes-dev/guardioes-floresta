import Phaser from 'phaser';
import {DEPTH_LAYERS, WORLD_CONFIG} from '../engine/constants';
import {GraphicsQuality, TimeOfDayPreset, WeatherPreset} from '../engine/types';
import {
  FIRE_ZONE_AREA,
  LAGOON_ELLIPSE,
  getRiverCenterX,
  getRiverHalfWidth,
} from '../world/mapData';

interface WaterShimmer {
  sprite: Phaser.GameObjects.Rectangle;
  baseX: number;
  baseY: number;
  speed: number;
  phase: number;
  isLagoon?: boolean;
}

interface FloatingLeaf {
  sprite: Phaser.GameObjects.Ellipse;
  vx: number;
  vy: number;
  swayPhase: number;
}

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  baseX: number;
  baseY: number;
  phase: number;
}

interface RainStreak {
  sprite: Phaser.GameObjects.Rectangle;
  speed: number;
}

interface WaterfallStrip {
  sprite: Phaser.GameObjects.Rectangle;
  baseX: number;
  baseY: number;
  speed: number;
  travel: number;
  phase: number;
}

interface SmokeWisp {
  sprite: Phaser.GameObjects.Ellipse;
  baseX: number;
  baseY: number;
  phase: number;
  speedY: number;
}

interface EmberSpark {
  sprite: Phaser.GameObjects.Arc;
  baseX: number;
  baseY: number;
  phase: number;
  speedY: number;
}

interface ColorStop {
  hour: number;
  r: number;
  g: number;
  b: number;
  a: number;
}

const DAY_CYCLE_STOPS: ColorStop[] = [
  {hour: 0, r: 10, g: 22, b: 48, a: 0.44},
  {hour: 5, r: 18, g: 30, b: 56, a: 0.36},
  {hour: 7, r: 156, g: 224, b: 208, a: 0.06},
  {hour: 12, r: 255, g: 252, b: 240, a: 0.0},
  {hour: 16.5, r: 222, g: 160, b: 78, a: 0.065},
  {hour: 18, r: 217, g: 132, b: 54, a: 0.14},
  {hour: 20, r: 22, g: 34, b: 64, a: 0.32},
  {hour: 22, r: 10, g: 22, b: 48, a: 0.44},
  {hour: 24, r: 10, g: 22, b: 48, a: 0.44},
];

function presetToHour(preset: TimeOfDayPreset): number {
  switch (preset) {
    case TimeOfDayPreset.MORNING:
      return 7.0;
    case TimeOfDayPreset.MIDDAY:
      return 12.5;
    case TimeOfDayPreset.NIGHT:
      return 22.0;
    case TimeOfDayPreset.GOLDEN_HOUR:
    default:
      return 17.5;
  }
}

function sampleDayCycleColor(hour: number): {r: number; g: number; b: number; a: number} {
  const h = ((hour % 24) + 24) % 24;
  for (let i = 0; i < DAY_CYCLE_STOPS.length - 1; i++) {
    const s0 = DAY_CYCLE_STOPS[i];
    const s1 = DAY_CYCLE_STOPS[i + 1];
    if (h >= s0.hour && h <= s1.hour) {
      const t = (h - s0.hour) / Math.max(0.001, s1.hour - s0.hour);
      return {
        r: Math.round(s0.r + (s1.r - s0.r) * t),
        g: Math.round(s0.g + (s1.g - s0.g) * t),
        b: Math.round(s0.b + (s1.b - s0.b) * t),
        a: s0.a + (s1.a - s0.a) * t,
      };
    }
  }
  return {r: 217, g: 146, b: 59, a: 0.08};
}

/**
 * Environmental atmosphere controller for Etapa 3:
 * - Continuous Day/Night lighting cycle (with Morning / Midday / Golden Hour / Night presets)
 * - Smooth weather transitions (Clear, Mist, Rain)
 * - Animated Rio Verdejante & Amazon Lagoon water shimmers
 * - Cascading Waterfall strips + splashing mist spray at (560, 170..275)
 * - Residual smoke wisps & glowing amber embers over the Fire Zone
 * - Golden canopy god-rays, drifting mist bands, dust motes, falling leaves, rain streaks
 * - Viewport spatial culling + GraphicsQuality particle scaling
 */
export class AtmosphereController {
  private scene: Phaser.Scene;
  private waterShimmers: WaterShimmer[] = [];
  private leaves: FloatingLeaf[] = [];
  private motes: DustMote[] = [];
  private rainDrops: RainStreak[] = [];
  private waterfallStrips: WaterfallStrip[] = [];
  private waterfallMist: Phaser.GameObjects.Ellipse[] = [];
  private smokeWisps: SmokeWisp[] = [];
  private embers: EmberSpark[] = [];
  private rays: Phaser.GameObjects.Rectangle[] = [];
  private mistBands: Phaser.GameObjects.Ellipse[] = [];
  private lightingOverlay: Phaser.GameObjects.Rectangle;

  private quality: GraphicsQuality = GraphicsQuality.HIGH;
  private weather: WeatherPreset = WeatherPreset.CLEAR;
  private timeOfDay: TimeOfDayPreset = TimeOfDayPreset.GOLDEN_HOUR;
  private autoDayNightCycle = true;
  private worldHour = 17.5;
  private weatherRainMix = 0;
  private weatherMistMix = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.lightingOverlay = scene.add
      .rectangle(0, 0, 100, 100, 0xd9923b, 0.08)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH_LAYERS.LIGHTING_TINT);

    this.buildWaterShimmers();
    this.buildWaterfallEffects();
    this.buildFireZoneAtmosphere();
    this.buildGodRays();
    this.buildMistBands();
    this.buildParticles();
    this.applyAppearance(this.quality, this.weather, this.timeOfDay, this.autoDayNightCycle);
  }

  getWorldHour(): number {
    return this.worldHour;
  }

  setWorldHour(hour: number): void {
    this.worldHour = ((hour % 24) + 24) % 24;
  }

  advanceWorldHours(deltaHours: number): void {
    this.worldHour = ((this.worldHour + deltaHours) % 24 + 24) % 24;
  }

  getRainMix(): number {
    return this.weatherRainMix;
  }

  getMistMix(): number {
    return this.weatherMistMix;
  }

  getWeatherLabel(): string {
    if (this.weather === WeatherPreset.RAIN) return 'Chuva';
    if (this.weather === WeatherPreset.MIST) return 'Neblina';
    return 'Limpo';
  }

  private buildWaterShimmers(): void {
    // Rio Verdejante flowing shimmers
    for (let i = 0; i < 78; i++) {
      const y = (i / 78) * WORLD_CONFIG.HEIGHT + Math.random() * 25;
      const center = getRiverCenterX(y);
      const hw = getRiverHalfWidth(y) * 0.78;
      const x = center + (Math.random() * 2 - 1) * hw;
      const w = 18 + Math.random() * 36;
      const rect = this.scene.add
        .rectangle(x, y, w, 2.5, 0xcff8ec, 0.24)
        .setDepth(DEPTH_LAYERS.WATER_DETAILS - 1);
      this.waterShimmers.push({
        sprite: rect,
        baseX: x,
        baseY: y,
        speed: 20 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Amazon Lagoon calm sparkling ripples
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * 0.74;
      const x = LAGOON_ELLIPSE.x + Math.cos(a) * LAGOON_ELLIPSE.rx * d;
      const y = LAGOON_ELLIPSE.y + Math.sin(a) * LAGOON_ELLIPSE.ry * d;
      const rect = this.scene.add
        .rectangle(x, y, 20 + Math.random() * 28, 2.2, 0xd8f8ff, 0.22)
        .setDepth(DEPTH_LAYERS.WATER_DETAILS - 1);
      this.waterShimmers.push({
        sprite: rect,
        baseX: x,
        baseY: y,
        speed: 0,
        phase: Math.random() * Math.PI * 2,
        isLagoon: true,
      });
    }
  }

  private buildWaterfallEffects(): void {
    // Cascading white-cyan water ribbons falling from cliff crest (560, 145..265)
    for (let i = 0; i < 18; i++) {
      const x = 472 + i * 10 + (Math.random() - 0.5) * 6;
      const h = 28 + Math.random() * 32;
      const strip = this.scene.add
        .rectangle(x, 150 + Math.random() * 90, 4 + Math.random() * 4, h, 0xe8fbff, 0.56)
        .setDepth(DEPTH_LAYERS.WATER_DETAILS + 2);
      this.waterfallStrips.push({
        sprite: strip,
        baseX: x,
        baseY: 145,
        speed: 140 + Math.random() * 90,
        travel: 112,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Splashing foam & rising spray clouds at base of cascade
    for (let i = 0; i < 6; i++) {
      const cloud = this.scene.add
        .ellipse(
          485 + i * 32,
          262 + (Math.random() - 0.5) * 14,
          72 + Math.random() * 44,
          36 + Math.random() * 18,
          0xeefbfc,
          0.24,
        )
        .setDepth(DEPTH_LAYERS.WATER_DETAILS + 4);
      this.waterfallMist.push(cloud);
    }
  }

  private buildFireZoneAtmosphere(): void {
    // Residual grey-warm smoke wisps drifting slowly over Fire Zone (Etapa 8 preview)
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * 0.78;
      const x = FIRE_ZONE_AREA.x + Math.cos(a) * FIRE_ZONE_AREA.rx * d;
      const y = FIRE_ZONE_AREA.y + Math.sin(a) * FIRE_ZONE_AREA.ry * d;
      const wisp = this.scene.add
        .ellipse(x, y, 120 + Math.random() * 95, 58 + Math.random() * 42, 0x736966, 0.16)
        .setDepth(DEPTH_LAYERS.ATMOSPHERE_RAYS - 1);
      this.smokeWisps.push({
        sprite: wisp,
        baseX: x,
        baseY: y,
        phase: Math.random() * Math.PI * 2,
        speedY: 10 + Math.random() * 12,
      });
    }

    // Sparse glowing amber embers rising above charred stumps
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * 0.72;
      const x = FIRE_ZONE_AREA.x + Math.cos(a) * FIRE_ZONE_AREA.rx * d;
      const y = FIRE_ZONE_AREA.y + Math.sin(a) * FIRE_ZONE_AREA.ry * d;
      const ember = this.scene.add
        .circle(x, y, 2.2 + Math.random() * 1.4, 0xff9a44, 0.72)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH_LAYERS.PARTICLES);
      this.embers.push({
        sprite: ember,
        baseX: x,
        baseY: y,
        phase: Math.random() * Math.PI * 2,
        speedY: 22 + Math.random() * 24,
      });
    }
  }

  private buildGodRays(): void {
    const rayPositions = [
      {x: 1240, y: 920, w: 95, h: 460},
      {x: 1470, y: 420, w: 120, h: 500},
      {x: 840, y: 1020, w: 80, h: 440},
      {x: 1940, y: 920, w: 105, h: 460},
      {x: 2420, y: 540, w: 130, h: 500},
      {x: 3180, y: 2100, w: 135, h: 520},
    ];
    for (const r of rayPositions) {
      const ray = this.scene.add
        .rectangle(r.x, r.y, r.w, r.h, 0xffe4a0, 0.065)
        .setAngle(-26)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH_LAYERS.ATMOSPHERE_RAYS);
      this.rays.push(ray);
    }
  }

  private buildMistBands(): void {
    // River valley mist bands + Igapó & Waterfall drifting haze
    for (let i = 0; i < 12; i++) {
      const y = 200 + i * 220;
      const x = getRiverCenterX(y) + (Math.random() - 0.3) * 180;
      const mist = this.scene.add
        .ellipse(x, y, 420 + Math.random() * 200, 140 + Math.random() * 60, 0xd8ece4, 0.08)
        .setDepth(DEPTH_LAYERS.ATMOSPHERE_RAYS - 2);
      this.mistBands.push(mist);
    }
    const extraMist = [
      {x: 1040, y: 2160, w: 560, h: 200},
      {x: 2420, y: 540, w: 460, h: 170},
      {x: 560, y: 310, w: 380, h: 160},
    ];
    for (const em of extraMist) {
      this.mistBands.push(
        this.scene.add
          .ellipse(em.x, em.y, em.w, em.h, 0xdcf0eb, 0.09)
          .setDepth(DEPTH_LAYERS.ATMOSPHERE_RAYS - 2),
      );
    }
  }

  private buildParticles(): void {
    // Falling rainforest leaves
    for (let i = 0; i < 36; i++) {
      const colors = [0x6ab84f, 0x3f8c3c, 0xc79d42];
      const leaf = this.scene.add
        .ellipse(
          420 + Math.random() * (WORLD_CONFIG.WIDTH - 520),
          Math.random() * WORLD_CONFIG.HEIGHT,
          9,
          4.2,
          colors[i % colors.length],
          0.78,
        )
        .setDepth(DEPTH_LAYERS.PARTICLES);
      this.leaves.push({
        sprite: leaf,
        vx: 14 + Math.random() * 18,
        vy: 16 + Math.random() * 22,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }

    // Floating warm sunlit dust motes across the expanded world
    for (let i = 0; i < 52; i++) {
      const x = 680 + Math.random() * (WORLD_CONFIG.WIDTH - 860);
      const y = 260 + Math.random() * (WORLD_CONFIG.HEIGHT - 520);
      const mote = this.scene.add
        .circle(x, y, 1.8 + Math.random() * 1.8, 0xfff0be, 0.45)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH_LAYERS.PARTICLES);
      this.motes.push({sprite: mote, baseX: x, baseY: y, phase: Math.random() * Math.PI * 2});
    }

    // Screen-space rain streaks
    for (let i = 0; i < 110; i++) {
      const drop = this.scene.add
        .rectangle(Math.random() * 1600, Math.random() * 900, 1.5, 22 + Math.random() * 18, 0xd4eef5, 0.36)
        .setAngle(14)
        .setScrollFactor(0)
        .setVisible(false)
        .setDepth(DEPTH_LAYERS.PARTICLES + 10);
      this.rainDrops.push({sprite: drop, speed: 680 + Math.random() * 280});
    }
  }

  applyAppearance(
    quality: GraphicsQuality,
    weather: WeatherPreset,
    timeOfDay: TimeOfDayPreset,
    autoDayNightCycle = true,
  ): void {
    this.quality = quality;
    this.weather = weather;
    this.autoDayNightCycle = autoDayNightCycle;

    if (timeOfDay !== this.timeOfDay || !autoDayNightCycle) {
      this.timeOfDay = timeOfDay;
      this.worldHour = presetToHour(timeOfDay);
    }

    const showHeavy = quality !== GraphicsQuality.LOW;
    const isRain = weather === WeatherPreset.RAIN;

    this.leaves.forEach((l, i) => {
      l.sprite.setVisible(quality === GraphicsQuality.HIGH || i % 2 === 0);
    });

    this.motes.forEach((m, i) => {
      m.sprite.setVisible(quality === GraphicsQuality.HIGH && !isRain && (showHeavy || i % 2 === 0));
    });

    this.smokeWisps.forEach((w, i) => {
      w.sprite.setVisible(quality !== GraphicsQuality.LOW || i % 2 === 0);
    });

    this.embers.forEach((e, i) => {
      e.sprite.setVisible(quality === GraphicsQuality.HIGH || i % 2 === 0);
    });

    this.rainDrops.forEach((d, i) => {
      const visible = isRain && (quality === GraphicsQuality.HIGH || i % 2 === 0);
      d.sprite.setVisible(visible);
    });
  }

  resize(width: number, height: number): void {
    this.lightingOverlay.setSize(width, height);
  }

  update(
    timeSec: number,
    dt: number,
    reducedMotion: boolean,
    viewRect?: Phaser.Geom.Rectangle,
  ): void {
    const viewW = this.scene.scale.width;
    const viewH = this.scene.scale.height;
    this.lightingOverlay.setSize(viewW, viewH);

    // Smooth continuous Day/Night clock (1 full in-game day ≈ 16 real minutes)
    if (this.autoDayNightCycle && !reducedMotion) {
      this.worldHour = (this.worldHour + dt * 0.025) % 24;
    }

    // Smooth weather transitions
    const targetRain = this.weather === WeatherPreset.RAIN ? 1 : 0;
    const targetMist = this.weather === WeatherPreset.MIST ? 1 : targetRain * 0.7;
    const lerpSpeed = Math.min(1, dt * 1.4);
    this.weatherRainMix += (targetRain - this.weatherRainMix) * lerpSpeed;
    this.weatherMistMix += (targetMist - this.weatherMistMix) * lerpSpeed;

    // Combine Day/Night ambient tint with Rain wash
    const c = sampleDayCycleColor(this.worldHour);
    const rr = Math.round(c.r * (1 - this.weatherRainMix * 0.55) + 22 * (this.weatherRainMix * 0.55));
    const rg = Math.round(c.g * (1 - this.weatherRainMix * 0.55) + 48 * (this.weatherRainMix * 0.55));
    const rb = Math.round(c.b * (1 - this.weatherRainMix * 0.55) + 56 * (this.weatherRainMix * 0.55));
    const ra = Math.min(0.52, c.a + this.weatherRainMix * 0.16);
    const colorInt = (rr << 16) | (rg << 8) | rb;
    this.lightingOverlay.setFillStyle(colorInt, ra);

    const isNight = this.worldHour < 6 || this.worldHour > 19.2;
    const showHeavy = this.quality !== GraphicsQuality.LOW;
    const pad = 200;
    const inView = (x: number, y: number): boolean => {
      if (!viewRect) return true;
      return (
        x >= viewRect.x - pad &&
        x <= viewRect.right + pad &&
        y >= viewRect.y - pad &&
        y <= viewRect.bottom + pad
      );
    };

    // God rays fade at night or during heavy rain
    const dayRayFactor = isNight ? 0 : Math.max(0, 1 - this.weatherRainMix);
    const rayAlpha = dayRayFactor * (this.worldHour >= 15.5 && this.worldHour <= 18.8 ? 0.085 : 0.05);
    for (const r of this.rays) {
      r.setVisible(showHeavy && rayAlpha > 0.008 && inView(r.x, r.y));
      r.setAlpha(rayAlpha);
    }

    const flowScale = reducedMotion ? 0.3 : 1;

    // River & Lagoon shimmers (viewport culled)
    for (const s of this.waterShimmers) {
      if (!s.isLagoon) {
        s.sprite.y += s.speed * dt * flowScale;
        if (s.sprite.y > WORLD_CONFIG.HEIGHT) s.sprite.y = -10;
        const rc = getRiverCenterX(s.sprite.y);
        const offsetRatio =
          (s.baseX - getRiverCenterX(s.baseY)) / Math.max(1, getRiverHalfWidth(s.baseY));
        s.sprite.x =
          rc + offsetRatio * getRiverHalfWidth(s.sprite.y) + Math.sin(timeSec * 1.4 + s.phase) * 5;
      }
      const vis = inView(s.sprite.x, s.sprite.y);
      s.sprite.setVisible(vis);
      if (vis) {
        s.sprite.alpha = (isNight ? 0.08 : 0.14) + Math.sin(timeSec * 2.2 + s.phase) * 0.1;
      }
    }

    // Waterfall cascading strips & splashing spray (only animate when near camera)
    if (inView(560, 220)) {
      for (const st of this.waterfallStrips) {
        st.sprite.setVisible(true);
        st.sprite.y += st.speed * dt * flowScale;
        if (st.sprite.y > st.baseY + st.travel) {
          st.sprite.y = st.baseY;
        }
        st.sprite.x = st.baseX + Math.sin(timeSec * 6 + st.phase) * 2;
        st.sprite.alpha = 0.38 + Math.sin(timeSec * 5 + st.phase) * 0.16;
      }
      for (let i = 0; i < this.waterfallMist.length; i++) {
        const m = this.waterfallMist[i];
        m.setVisible(true);
        m.alpha = 0.18 + Math.sin(timeSec * 2.4 + i) * 0.08;
        m.scaleX = 0.94 + Math.sin(timeSec * 1.7 + i) * 0.08;
      }
    } else {
      for (const st of this.waterfallStrips) st.sprite.setVisible(false);
      for (const m of this.waterfallMist) m.setVisible(false);
    }

    // Fire Zone smoke wisps & rising embers (culled when far away)
    if (inView(FIRE_ZONE_AREA.x, FIRE_ZONE_AREA.y)) {
      for (let i = 0; i < this.smokeWisps.length; i++) {
        const w = this.smokeWisps[i];
        if (this.quality === GraphicsQuality.LOW && i % 2 !== 0) continue;
        w.sprite.setVisible(true);
        w.sprite.y -= w.speedY * dt * flowScale;
        w.sprite.x = w.baseX + Math.sin(timeSec * 0.55 + w.phase) * 26;
        if (w.sprite.y < w.baseY - 120) {
          w.sprite.y = w.baseY + 20;
        }
        const progress = (w.baseY + 20 - w.sprite.y) / 140;
        w.sprite.alpha = Math.max(0, Math.sin(progress * Math.PI) * 0.2);
      }
      for (let i = 0; i < this.embers.length; i++) {
        const e = this.embers[i];
        if (this.quality !== GraphicsQuality.HIGH && i % 2 !== 0) continue;
        e.sprite.setVisible(true);
        e.sprite.y -= e.speedY * dt * flowScale;
        e.sprite.x = e.baseX + Math.sin(timeSec * 2.1 + e.phase) * 14;
        if (e.sprite.y < e.baseY - 95) {
          e.sprite.y = e.baseY + 12;
        }
        e.sprite.alpha = (isNight ? 0.92 : 0.6) * (0.5 + 0.5 * Math.sin(timeSec * 7 + e.phase));
      }
    } else {
      for (const w of this.smokeWisps) w.sprite.setVisible(false);
      for (const e of this.embers) e.sprite.setVisible(false);
    }

    // Drifting mist bands
    const mistAlpha = 0.055 + this.weatherMistMix * 0.13;
    for (let i = 0; i < this.mistBands.length; i++) {
      const m = this.mistBands[i];
      const vis = (showHeavy || this.weatherMistMix > 0.15) && inView(m.x, m.y);
      m.setVisible(vis);
      if (vis) {
        m.setAlpha(mistAlpha);
        m.x += Math.sin(timeSec * 0.18 + i) * 6 * dt;
      }
    }

    // Falling leaves (always step position smoothly, cull render)
    for (let i = 0; i < this.leaves.length; i++) {
      if (this.quality !== GraphicsQuality.HIGH && i % 2 !== 0) continue;
      const l = this.leaves[i];
      l.sprite.x += (l.vx + Math.sin(timeSec * 1.8 + l.swayPhase) * 14) * dt * flowScale;
      l.sprite.y += l.vy * dt * flowScale;
      l.sprite.rotation = Math.sin(timeSec * 2.1 + l.swayPhase) * 0.6;
      if (l.sprite.y > WORLD_CONFIG.HEIGHT) {
        l.sprite.y = -20;
        l.sprite.x = 520 + Math.random() * (WORLD_CONFIG.WIDTH - 620);
      }
      if (l.sprite.x > WORLD_CONFIG.WIDTH + 30) {
        l.sprite.x = 520;
      }
      l.sprite.setVisible(inView(l.sprite.x, l.sprite.y));
    }

    // Floating dust motes (fireflies at night!)
    if (this.quality === GraphicsQuality.HIGH && this.weatherRainMix < 0.7) {
      for (const m of this.motes) {
        m.sprite.x = m.baseX + Math.sin(timeSec * 0.6 + m.phase) * 18;
        m.sprite.y = m.baseY + Math.cos(timeSec * 0.5 + m.phase) * 14;
        const vis = inView(m.sprite.x, m.sprite.y);
        m.sprite.setVisible(vis);
        if (vis) {
          m.sprite.fillColor = isNight ? 0xbef578 : 0xfff0be;
          m.sprite.alpha =
            (isNight ? 0.35 : 0.22) + (Math.sin(timeSec * 1.9 + m.phase) * 0.5 + 0.5) * 0.36;
        }
      }
    } else {
      for (const m of this.motes) m.sprite.setVisible(false);
    }

    // Rainfall streaks (smooth opacity fade)
    if (this.weatherRainMix > 0.02) {
      for (let i = 0; i < this.rainDrops.length; i++) {
        const active = this.quality === GraphicsQuality.HIGH || i % 2 === 0;
        const d = this.rainDrops[i];
        d.sprite.setVisible(active);
        if (!active) continue;
        d.sprite.alpha = 0.36 * this.weatherRainMix;
        d.sprite.x -= d.speed * 0.23 * dt;
        d.sprite.y += d.speed * dt;
        if (d.sprite.y > viewH + 30 || d.sprite.x < -30) {
          d.sprite.y = -20 - Math.random() * 60;
          d.sprite.x = Math.random() * (viewW + 180);
        }
      }
    } else {
      for (const d of this.rainDrops) d.sprite.setVisible(false);
    }
  }
}
