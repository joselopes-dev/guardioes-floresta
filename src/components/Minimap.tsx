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
import {
  CAMP_SUPPLY_DEPOT_COORD,
  RESCUE_ANIMAL_COORDS,
  getCardinalDirectionLabel,
  resolveChapterTargetMarker,
} from '../game/data/worldMarkers';
import {LOCATION_CATALOG, PRIMARY_BIOMES, ZONE_REGIONS} from '../game/world/zoneRegistry';

import {useViewportOrientation} from '../hooks/useViewportOrientation';

interface MinimapProps {
  hud: HudSnapshot;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onClose?: () => void;
  touchControlsVisible?: boolean;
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

  // Camp Supply Depot (Estoque de Suprimentos) cross marker
  const sxDepot = CAMP_SUPPLY_DEPOT_COORD.x * sx;
  const syDepot = CAMP_SUPPLY_DEPOT_COORD.y * sy;
  const crossHalf = detailed ? 5 : 3;
  ctx.fillStyle = '#48b878';
  ctx.strokeStyle = '#071710';
  ctx.lineWidth = detailed ? 1.5 : 1;
  ctx.beginPath();
  ctx.arc(sxDepot, syDepot, detailed ? 7 : 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#f3f2ea';
  ctx.lineWidth = detailed ? 2 : 1.3;
  ctx.beginPath();
  ctx.moveTo(sxDepot - crossHalf + 1, syDepot);
  ctx.lineTo(sxDepot + crossHalf - 1, syDepot);
  ctx.moveTo(sxDepot, syDepot - crossHalf + 1);
  ctx.lineTo(sxDepot, syDepot + crossHalf - 1);
  ctx.stroke();

  // Pending rescue animal markers (red/amber dots for uncompleted Stage 6 missions)
  for (const mission of hud.vetMissions) {
    if (mission.status === 'concluida') continue;
    const pt = RESCUE_ANIMAL_COORDS[mission.id];
    if (!pt) continue;
    const mx = pt.x * sx;
    const my = pt.y * sy;
    ctx.beginPath();
    ctx.arc(mx, my, detailed ? 5.2 : 3.1, 0, Math.PI * 2);
    ctx.fillStyle = mission.severity === 'critica' ? '#e85a48' : '#e89d48';
    ctx.fill();
    ctx.strokeStyle = '#190a07';
    ctx.lineWidth = detailed ? 1.5 : 1;
    ctx.stroke();
  }

  // Active chapter objective marker (high-contrast golden target ring)
  const targetMarker = resolveChapterTargetMarker(hud);
  if (targetMarker) {
    const tx = targetMarker.x * sx;
    const ty = targetMarker.y * sy;
    const rOuter = detailed ? 10 : 6;
    const rInner = detailed ? 5.5 : 3.2;
    ctx.save();
    ctx.strokeStyle = '#f5d26a';
    ctx.lineWidth = detailed ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.arc(tx, ty, rOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245, 210, 106, 0.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tx, ty, rInner, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff8dc';
    ctx.lineWidth = detailed ? 1.4 : 1;
    ctx.stroke();
    if (detailed) {
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#071710';
      ctx.fillText('OBJETIVO', tx + 1, ty + rOuter + 12);
      ctx.fillStyle = '#ffe588';
      ctx.fillText('OBJETIVO', tx, ty + rOuter + 11);
    }
    ctx.restore();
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

export function Minimap({
  hud,
  isOpen,
  onToggleOpen,
  onClose,
  touchControlsVisible = false,
}: MinimapProps) {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const viewport = useViewportOrientation();

  const isControlled = typeof isOpen === 'boolean';
  const mapOpen = isControlled ? isOpen : internalOpen;

  const toggleMap = () => {
    if (onToggleOpen) {
      onToggleOpen();
    } else {
      setInternalOpen((prev) => !prev);
    }
  };

  const closeMap = () => {
    if (onClose) {
      onClose();
    } else {
      setInternalOpen(false);
    }
  };

  // Never render the persistent bottom-left minimap card on mobile, horizontal compact,
  // or touch-control sessions so the virtual joystick can NEVER be covered.
  const showDesktopMiniCard = viewport.isLargeDesktop && !touchControlsVisible;

  useEffect(() => {
    if (showDesktopMiniCard && miniCanvasRef.current) {
      drawWorldCanvas(miniCanvasRef.current, hud, false);
    }
    if (mapOpen && modalCanvasRef.current) {
      drawWorldCanvas(modalCanvasRef.current, hud, true);
    }
  }, [hud, mapOpen, showDesktopMiniCard]);

  const discoveredSet = new Set<LocationId>(hud.discoveredLocationIds);
  const useNonBlockingCompactPanel = !viewport.isLargeDesktop || touchControlsVisible;
  const targetMarker = resolveChapterTargetMarker(hud);
  const targetDir = targetMarker
    ? getCardinalDirectionLabel(hud.position.x, hud.position.y, targetMarker.x, targetMarker.y)
    : null;
  const pendingRescuesCount = hud.vetMissions.filter((m) => m.status !== 'concluida').length;

  return (
    <>
      {/* Tall non-touch desktop compact minimap anchored cleanly in bottom-left */}
      {showDesktopMiniCard && (
        <button
          type="button"
          onClick={toggleMap}
          aria-expanded={mapOpen}
          aria-label={mapOpen ? 'Fechar mapa completo da região' : 'Abrir mapa completo da região'}
          className="flex flex-col fixed bottom-4 left-4 z-30 hud-panel rounded-xl border-[#d9b25f]/30 p-2 shadow-2xl hover:border-[#d9b25f]/65 transition cursor-pointer text-left"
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
      )}

      {/* Expandable Region Map Panel (non-blocking on mobile/landscape so joystick stays usable) */}
      {mapOpen && useNonBlockingCompactPanel && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Mapa da Região Amazônica"
          className={`pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-2.5 sm:px-4 pt-2 sm:pt-3 safe-area-inset`}
        >
          <div
            className={`pointer-events-auto hud-panel flex w-full flex-col overflow-hidden rounded-2xl border-[#d9b25f]/40 bg-[#071911]/95 shadow-2xl ${
              viewport.isPortrait
                ? 'max-w-lg max-h-[calc(100dvh-205px)]'
                : 'max-w-xl max-h-[calc(100dvh-150px)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2 shrink-0 bg-[#0b2318]/90">
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-[#f3f2ea] truncate inline-flex items-center gap-1.5">
                  <MapIcon className="h-3.5 w-3.5 text-[#d9b25f] shrink-0" aria-hidden="true" />
                  <span>Mapa do Setor Amazônico</span>
                </h2>
                <p className="text-[10px] text-[#b9c6b8] truncate">
                  <span className="font-mono-tabular text-[#e6c87a]">
                    {hud.discoveredCount}/{hud.totalLocations}
                  </span>{' '}
                  regiões · {formatClock(hud.worldTimeHour)} · {hud.weatherLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={closeMap}
                aria-label="Fechar mapa"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#e2e8e0] hover:border-[#d9b25f]/50 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div
              className={`grid gap-3 overflow-y-auto overscroll-contain p-3 ${
                viewport.isPortrait ? 'grid-cols-1' : 'grid-cols-[minmax(0,1fr)_185px]'
              }`}
            >
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#081b12]">
                <canvas
                  ref={modalCanvasRef}
                  width={600}
                  height={450}
                  className="block h-auto w-full"
                />
              </div>

              <div className="space-y-1.5 min-w-0">
                {targetMarker && (
                  <div className="rounded-lg border border-[#d9b25f]/40 bg-[#d9b25f]/10 px-2 py-1.5 text-[10px] leading-snug text-[#f5e1a0]">
                    <div className="font-semibold text-[#ffe588] truncate">
                      Alvo: {targetMarker.label}
                    </div>
                    <div className="text-[#d6ceb0]">Direção: {targetDir}</div>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[10px] text-[#cad4c9]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full border border-[#ffe588] bg-[#f5d26a]/30" />
                    Objetivo
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#e85a48]" />
                    Resgate ({pendingRescuesCount})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#48b878]" />
                    Estoque Vet.
                  </span>
                </div>
                <h3 className="text-[10px] font-semibold uppercase tracking-wider text-[#d9b25f]">
                  Regiões (10)
                </h3>
                <ul className="grid grid-cols-2 sm:grid-cols-1 gap-1 text-[11px]">
                  {PRIMARY_BIOMES.map((id) => {
                    const info = LOCATION_CATALOG[id];
                    const zone = ZONE_REGIONS.find((z) => z.id === id);
                    const found = discoveredSet.has(id);
                    return (
                      <li
                        key={id}
                        className={`flex items-center gap-1.5 rounded-md border px-2 py-1 min-w-0 ${
                          found
                            ? 'border-white/10 bg-white/[0.04] text-[#edf0e8]'
                            : 'border-white/5 bg-black/25 text-[#8c9a8e]'
                        }`}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: found
                              ? (zone?.markerColor ?? '#d9b25f')
                              : 'rgba(180,194,182,0.28)',
                          }}
                        />
                        <span className="truncate">{found ? info.name : 'Não explorado'}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Region Map Modal for Large Desktop */}
      {mapOpen && !useNonBlockingCompactPanel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mapa da Região Amazônica"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040f0a]/82 p-3 sm:p-5 backdrop-blur-sm"
          onClick={closeMap}
        >
          <div
            className="hud-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-[#d9b25f]/30 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 shrink-0">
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
                onClick={closeMap}
                aria-label="Fechar mapa"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-[#c5cec4] hover:border-[#d9b25f]/50 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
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
                {targetMarker && (
                  <div className="rounded-lg border border-[#d9b25f]/40 bg-[#d9b25f]/10 px-2.5 py-2 text-[11px] leading-snug text-[#f5e1a0]">
                    <div className="font-semibold text-[#ffe588]">Objetivo atual</div>
                    <div className="truncate">{targetMarker.label}</div>
                    <div className="text-[#d6ceb0]">
                      Direção: {targetDir} · ({targetMarker.x}, {targetMarker.y})
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-[10px] text-[#cad4c9]">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-[#ffe588] bg-[#f5d26a]/30" />
                    Objetivo
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#e85a48]" />
                    Resgate ({pendingRescuesCount})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#48b878]" />
                    Estoque Vet.
                  </span>
                </div>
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
