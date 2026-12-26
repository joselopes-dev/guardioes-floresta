import {Compass, Map as MapIcon, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {WORLD_CONFIG} from '../game/engine/constants';
import {Direction8, type HudSnapshot, type LocationId} from '../game/engine/types';
import {
  FIRE_ZONE_AREA,
  IGAPO_POOL,
  LAGOON_ELLIPSE,
  PRESERVATION_AREA,
  RESEARCH_AREA,
  TRAIL_PATHS,
  WATERFALL_POOL,
  WOODEN_BRIDGES,
  getRiverCenterX,
  getRiverHalfWidth,
} from '../game/world/mapData';
import {LOCATION_CATALOG, PRIMARY_BIOMES, ZONE_REGIONS} from '../game/world/zoneRegistry';

interface MinimapProps {
  hud: HudSnapshot;
}

const DIRECTION_ANGLES: Record<Direction8, number> = {
  [Direction8.S]: Math.PI * 0.5,
  [Direction8.SW]: Math.PI * 0.75,
  [Direction8.W]: Math.PI,
  [Direction8.NW]: -Math.PI * 0.75,
  [Direction8.N]: -Math.PI * 0.5,
  [Direction8.NE]: -Math.PI * 0.25,
  [Direction8.E]: 0,
  [Direction8.SE]: Math.PI * 0.25,
};

function formatClock(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const hh = Math.floor(normalized);
  const mm = Math.floor((normalized - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function drawWorldCanvas(
  canvas: HTMLCanvasElement,
  hud: HudSnapshot,
  detailed: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const sx = w / WORLD_CONFIG.WIDTH;
  const sy = h / WORLD_CONFIG.HEIGHT;
  const discoveredSet = new Set<LocationId>(hud.discoveredLocationIds);

  // Base dense canopy background
  ctx.fillStyle = '#0d2618';
  ctx.fillRect(0, 0, w, h);

  // Rio Verdejante channel
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_CONFIG.HEIGHT; wy += 60) {
    const x = (getRiverCenterX(wy) + getRiverHalfWidth(wy)) * sx;
    if (wy === 0) ctx.moveTo(x, 0);
    else ctx.lineTo(x, wy * sy);
  }
  for (let wy = WORLD_CONFIG.HEIGHT; wy >= 0; wy -= 60) {
    const x = (getRiverCenterX(wy) - getRiverHalfWidth(wy)) * sx;
    ctx.lineTo(x, wy * sy);
  }
  ctx.closePath();
  ctx.fillStyle = '#1f6a76';
  ctx.fill();

  // Amazon Lagoon
  ctx.beginPath();
  ctx.ellipse(
    LAGOON_ELLIPSE.x * sx,
    LAGOON_ELLIPSE.y * sy,
    LAGOON_ELLIPSE.rx * sx,
    LAGOON_ELLIPSE.ry * sy,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = '#258796';
  ctx.fill();

  // Waterfall plunge pool
  ctx.beginPath();
  ctx.ellipse(
    WATERFALL_POOL.x * sx,
    WATERFALL_POOL.y * sy,
    WATERFALL_POOL.rx * sx,
    WATERFALL_POOL.ry * sy,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = '#62c4d6';
  ctx.fill();

  // Igapó flooded wetlands
  ctx.beginPath();
  ctx.ellipse(
    IGAPO_POOL.x * sx,
    IGAPO_POOL.y * sy,
    IGAPO_POOL.rx * sx,
    IGAPO_POOL.ry * sy,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(42, 88, 76, 0.85)';
  ctx.fill();

  // Fire Zone scorched area
  ctx.beginPath();
  ctx.ellipse(
    FIRE_ZONE_AREA.x * sx,
    FIRE_ZONE_AREA.y * sy,
    FIRE_ZONE_AREA.rx * sx,
    FIRE_ZONE_AREA.ry * sy,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(130, 62, 42, 0.72)';
  ctx.fill();

  // Research clearing & Preservation sanctuary tint
  ctx.beginPath();
  ctx.ellipse(
    RESEARCH_AREA.x * sx,
    RESEARCH_AREA.y * sy,
    RESEARCH_AREA.rx * sx,
    RESEARCH_AREA.ry * sy,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(128, 118, 86, 0.65)';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(
    PRESERVATION_AREA.x * sx,
    PRESERVATION_AREA.y * sy,
    PRESERVATION_AREA.rx * sx,
    PRESERVATION_AREA.ry * sy,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = 'rgba(54, 138, 74, 0.68)';
  ctx.fill();

  // Connected dirt trails
  ctx.strokeStyle = 'rgba(202, 168, 112, 0.62)';
  ctx.lineWidth = detailed ? 2.6 : 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const path of TRAIL_PATHS) {
    ctx.beginPath();
    path.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x * sx, p.y * sy);
      else ctx.lineTo(p.x * sx, p.y * sy);
    });
    ctx.stroke();
  }

  // Wooden bridges
  ctx.fillStyle = '#c89b62';
  for (const b of WOODEN_BRIDGES) {
    ctx.fillRect(
      (b.x - b.width / 2) * sx,
      (b.y - b.height / 2) * sy,
      Math.max(3, b.width * sx),
      Math.max(2, b.height * sy),
    );
  }

  // Subtle fog-of-war veil over unexplored primary biomes
  const primaryZones = ZONE_REGIONS.filter((z) => z.isPrimaryBiome);
  for (const zone of primaryZones) {
    if (discoveredSet.has(zone.id)) continue;
    ctx.beginPath();
    ctx.arc(zone.x * sx, zone.y * sy, zone.radius * sx * 0.92, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(5, 16, 11, 0.64)';
    ctx.fill();
  }

  // Biome POI markers
  for (const zone of primaryZones) {
    const isFound = discoveredSet.has(zone.id);
    const zx = zone.x * sx;
    const zy = zone.y * sy;
    ctx.beginPath();
    ctx.arc(zx, zy, detailed ? 5 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = isFound ? (zone.markerColor ?? '#d9b25f') : 'rgba(180, 194, 182, 0.32)';
    ctx.fill();
    if (detailed) {
      ctx.strokeStyle = '#071710';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isFound ? '#f3f2ea' : 'rgba(196, 206, 198, 0.55)';
      const shortName = LOCATION_CATALOG[zone.id].name.replace('Acampamento ', 'Acamp. ');
      ctx.fillText(isFound ? shortName : 'Não explorado', zx, zy - 9);
    }
  }

  // Live directional player arrow
  const px = hud.position.x * sx;
  const py = hud.position.y * sy;
  const angle = DIRECTION_ANGLES[hud.position.direction] ?? Math.PI * 0.5;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(detailed ? 8 : 5.5, 0);
  ctx.lineTo(detailed ? -6 : -4, detailed ? -5 : -3.5);
  ctx.lineTo(detailed ? -3 : -2, 0);
  ctx.lineTo(detailed ? -6 : -4, detailed ? 5 : 3.5);
  ctx.closePath();
  ctx.fillStyle = '#fff6d6';
  ctx.strokeStyle = '#1b2c1e';
  ctx.lineWidth = 1.2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function Minimap({hud}: MinimapProps) {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => {
    if (miniCanvasRef.current) {
      drawWorldCanvas(miniCanvasRef.current, hud, false);
    }
    if (mapOpen && modalCanvasRef.current) {
      drawWorldCanvas(modalCanvasRef.current, hud, true);
    }
  }, [hud, mapOpen]);

  const discoveredSet = new Set<LocationId>(hud.discoveredLocationIds);

  return (
    <>
      {/* Desktop compact minimap anchored cleanly in bottom-left */}
      <button
        type="button"
        onClick={() => setMapOpen(true)}
        aria-label="Abrir mapa completo da região"
        className="hidden sm:flex flex-col fixed bottom-4 left-4 z-30 hud-panel rounded-xl border-[#d9b25f]/30 p-2 shadow-2xl hover:border-[#d9b25f]/65 transition cursor-pointer text-left"
      >
        <div className="mb-1.5 flex items-center justify-between gap-3 px-0.5 text-[10px]">
          <span className="inline-flex items-center gap-1 font-semibold tracking-wider text-[#d9b25f]">
            <Compass className="h-3 w-3" aria-hidden="true" />
            MAPA
          </span>
          <span className="font-mono-tabular text-[#d6dfd4]">
            {formatClock(hud.worldTimeHour)} · {hud.weatherLabel}
          </span>
        </div>
        <canvas
          ref={miniCanvasRef}
          width={176}
          height={132}
          className="block rounded-lg border border-white/10"
        />
        <div className="mt-1.5 flex items-center justify-between px-0.5 text-[10px] text-[#c5d0c4]">
          <span className="truncate max-w-[120px]">{hud.location.name}</span>
          <span className="font-mono-tabular text-[#e6c87a]">
            {hud.discoveredCount}/{hud.totalLocations}
          </span>
        </div>
      </button>

      {/* Mobile compact toggle positioned safely away from virtual joystick & action buttons */}
      <button
        type="button"
        onClick={() => setMapOpen(true)}
        aria-label="Abrir mapa da região"
        className="sm:hidden fixed top-16 right-3 z-30 hud-panel inline-flex items-center gap-1.5 rounded-lg border-[#d9b25f]/30 px-2.5 py-1.5 text-[11px] font-medium text-[#f0cf80] shadow-lg cursor-pointer"
      >
        <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-mono-tabular">
          {hud.discoveredCount}/{hud.totalLocations}
        </span>
      </button>

      {/* Expandable Full Region Map Modal */}
      {mapOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mapa da Região Amazônica"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040f0a]/82 p-3 sm:p-5 backdrop-blur-sm"
        >
          <div className="hud-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-[#d9b25f]/30 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#f3f2ea]">
                  Mapa do Setor Amazônico
                </h2>
                <p className="text-[11px] text-[#b9c6b8]">
                  <span className="font-mono-tabular text-[#e6c87a]">
                    {hud.discoveredCount}/{hud.totalLocations}
                  </span>{' '}
                  regiões descobertas · {formatClock(hud.worldTimeHour)} · {hud.weatherLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapOpen(false)}
                aria-label="Fechar mapa"
                className="p-2 text-[#b8c2b6] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 overflow-y-auto p-4 sm:p-5 md:grid-cols-[1fr_240px]">
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#081b12]">
                <canvas
                  ref={modalCanvasRef}
                  width={600}
                  height={450}
                  className="block h-auto w-full"
                />
              </div>

              <div className="space-y-2">
                <h3 className="text-[11px] font-semibold tracking-wider text-[#d9b25f]">
                  Regiões Conectadas (10)
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {PRIMARY_BIOMES.map((id) => {
                    const info = LOCATION_CATALOG[id];
                    const zone = ZONE_REGIONS.find((z) => z.id === id);
                    const found = discoveredSet.has(id);
                    return (
                      <li
                        key={id}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${
                          found
                            ? 'border-white/10 bg-white/[0.04] text-[#edf0e8]'
                            : 'border-white/5 bg-black/25 text-[#8c9a8e]'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: found
                                ? (zone?.markerColor ?? '#d9b25f')
                                : 'rgba(180,194,182,0.28)',
                            }}
                          />
                          <span className="truncate">{found ? info.name : 'Não explorado'}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
