import {Check, RotateCw, ShieldCheck, X} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {
  DEFAULT_VETERINARIAN_ID,
  VETERINARIAN_PROFILES,
  getVeterinarianProfile,
  type VeterinarianProfile,
} from '../game/data/characters';
import {Direction8, VeterinarianId} from '../game/engine/types';
import {
  ANIM_FRAME_RANGES,
  CHAR_FRAME_H,
  CHAR_FRAME_W,
  drawVeterinarianFrame,
  getPoseForAnimFrame,
  type CharacterAnimStateKey,
} from '../game/rendering/characterTextures';

interface CharacterSelectModalProps {
  initialId?: VeterinarianId;
  onConfirm: (id: VeterinarianId) => void;
  onCancel: () => void;
}

const PREVIEW_ANIMS: Array<{key: CharacterAnimStateKey; label: string}> = [
  {key: 'idle', label: 'Parado'},
  {key: 'walk', label: 'Andando'},
  {key: 'run', label: 'Correndo'},
  {key: 'treat', label: 'Tratando'},
  {key: 'carry', label: 'Carregando'},
];

const ATTRIBUTE_ROWS: Array<{
  key: keyof VeterinarianProfile['attributes'];
  label: string;
  barClass: string;
}> = [
  {key: 'medicine', label: 'Medicina', barClass: 'bg-[#34b878]'},
  {key: 'survival', label: 'Sobrevivência', barClass: 'bg-[#c99e46]'},
  {key: 'stamina', label: 'Resistência', barClass: 'bg-[#e0a84b]'},
  {key: 'speed', label: 'Velocidade', barClass: 'bg-[#4ab2cf]'},
  {key: 'carrying', label: 'Transporte', barClass: 'bg-[#b38c62]'},
];

function SpriteLivePreview({
  profile,
  animKey,
  direction,
}: {
  profile: VeterinarianProfile;
  animKey: CharacterAnimStateKey;
  direction: Direction8;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    const def = ANIM_FRAME_RANGES[animKey];
    let rafId = 0;
    let lastTime = performance.now();
    const frameInterval = 1000 / Math.max(4, def.fps);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.scale(1.75, 1.75);
      drawVeterinarianFrame(
        ctx,
        (canvas.width / 1.75 - CHAR_FRAME_W) / 2,
        (canvas.height / 1.75 - CHAR_FRAME_H) / 2,
        direction,
        getPoseForAnimFrame(animKey, frame % def.count),
        profile.spritePalette,
      );
      ctx.restore();
    };

    draw();
    const tick = (now: number) => {
      if (now - lastTime >= frameInterval) {
        lastTime = now;
        frame += 1;
        draw();
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [profile, animKey, direction]);

  return (
    <canvas
      ref={canvasRef}
      width={126}
      height={146}
      aria-label={`Animação de apresentação de ${profile.name}`}
      className="h-[112px] w-[96px] sm:h-[132px] sm:w-[114px] shrink-0"
    />
  );
}

export function CharacterSelectModal({
  initialId = DEFAULT_VETERINARIAN_ID,
  onConfirm,
  onCancel,
}: CharacterSelectModalProps) {
  const [selectedId, setSelectedId] = useState<VeterinarianId>(initialId);
  const [previewAnim, setPreviewAnim] = useState<CharacterAnimStateKey>('idle');
  const [previewDir, setPreviewDir] = useState<Direction8>(Direction8.S);
  const selected = getVeterinarianProfile(selectedId);

  const rotatePreview = () => {
    setPreviewDir((prev) => (((prev + 1) % 8) as Direction8));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Seleção de Veterinário"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04100a]/92 p-2.5 sm:p-5 backdrop-blur-md"
    >
      <div className="hud-panel flex max-h-[96vh] w-full max-w-6xl flex-col rounded-2xl border-[#d9b25f]/30 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-3.5 sm:px-7">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-[#d9b25f]">
              Seleção de Protagonista · Versão 1.0
            </p>
            <h2 className="font-display mt-0.5 text-lg sm:text-2xl font-bold text-[#f5f3ea]">
              Escolha seu Veterinário
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Voltar ao menu"
            className="p-2 text-[#b8c2b6] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: 3 Character Selector Strip + Detailed Spotlight */}
        <div className="overflow-y-auto px-4 py-4 sm:px-7 sm:py-5 space-y-5">
          {/* Row of all 3 characters visible simultaneously */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {VETERINARIAN_PROFILES.map((profile) => {
              const isSelected = profile.id === selectedId;
              return (
                <div
                  key={profile.id}
                  onClick={() => setSelectedId(profile.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(profile.id);
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`flex flex-col overflow-hidden rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'border-[#e6c473] bg-[#143324]/95 shadow-[0_0_0_1px_rgba(230,196,115,0.45)]'
                      : 'border-white/12 bg-black/28 hover:border-[#d9b25f]/50 hover:bg-[#0f291c]/75'
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3.5 p-2.5 sm:p-3">
                    <div className="h-12 w-12 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-lg border border-[#d9b25f]/35 bg-[#081a12]">
                      <img
                        src={profile.portrait}
                        alt={`Retrato de ${profile.name}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-sm sm:text-lg font-bold text-[#f5f3ea] truncate">
                          {profile.name}
                        </span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[#f0cf80] shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <div className="text-[10px] sm:text-xs text-[#d9b25f] truncate">
                        {profile.roleLabel}
                      </div>
                      <div className="hidden md:block mt-0.5 text-[11px] text-[#aeb9ad] truncate">
                        {profile.personality}
                      </div>
                    </div>
                  </div>
                  <div className="border-t border-white/10 px-2.5 py-2 sm:px-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(profile.id);
                      }}
                      className={`w-full rounded-md py-1.5 text-[11px] sm:text-xs font-semibold tracking-wide transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#d9b25f] text-[#102016]'
                          : 'bg-white/8 text-[#e4e9e2] hover:bg-white/14'
                      }`}
                    >
                      {isSelected ? 'SELECIONADO' : 'SELECIONAR'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Spotlight Detail Panel for Active Veterinarian */}
          <div
            key={selected.id}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 rounded-2xl border border-white/10 bg-black/26 p-4 sm:p-5"
          >
            {/* Left: Full-body 2D Model Illustration */}
            <div className="lg:col-span-4 relative flex items-end justify-center overflow-hidden rounded-xl border border-[#d9b25f]/20 bg-[#0a1f15] min-h-[280px] sm:min-h-[340px]">
              <img
                src={selected.fullBodyArt}
                alt={`Modelo de corpo inteiro de ${selected.name}, ${selected.roleLabel}`}
                referrerPolicy="no-referrer"
                className="h-full max-h-[390px] w-full object-contain object-bottom transition-transform duration-300"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#071710]/90 to-transparent"
              />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#f5f3ea] leading-none">
                    {selected.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#d9b25f]">
                    {selected.genderLabel} · {selected.roleLabel}
                  </p>
                </div>
              </div>
            </div>

            {/* Middle: Personality, Specialty & Skills */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={selected.portrait}
                    alt={selected.name}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-lg border border-[#d9b25f]/40 object-cover object-top shrink-0"
                  />
                  <div>
                    <div className="text-[11px] font-medium text-[#d9b25f]">Especialidade</div>
                    <div className="text-sm sm:text-base font-semibold text-[#f3f2ea]">
                      {selected.specialty}
                    </div>
                    <div className="text-xs text-[#b8c2b6]">
                      Personalidade: {selected.personality}
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#d2dad0] leading-relaxed">{selected.bio}</p>

                <div className="space-y-2 border-t border-white/10 pt-3">
                  <h4 className="text-xs font-semibold tracking-wider text-[#d9b25f]">
                    Habilidades Exclusivas
                  </h4>
                  {selected.skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="rounded-lg border border-white/10 bg-[#0b2318]/75 px-3.5 py-2.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-[#f3f2ea]">
                          {skill.name}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#7edaa9] shrink-0">
                          {skill.bonusLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#b4bfb3] leading-relaxed">
                        {skill.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Balanced Attribute Bars */}
              <div className="space-y-2 border-t border-white/10 pt-3">
                <h4 className="text-xs font-semibold tracking-wider text-[#d9b25f]">Atributos</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2">
                  {ATTRIBUTE_ROWS.map((row) => {
                    const value = selected.attributes[row.key];
                    return (
                      <div key={row.key}>
                        <div className="flex justify-between text-[11px] leading-none mb-1">
                          <span className="text-[#c5cec4]">{row.label}</span>
                          <span className="font-mono-tabular font-semibold text-[#f3f2ea]">
                            {value}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full transition-transform duration-300 origin-left ${row.barClass}`}
                            style={{transform: `scaleX(${value / 100})`}}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Live Animated 8-Direction Presentation Preview */}
            <div className="lg:col-span-3 flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#081c13]/85 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#d9b25f]">
                  Animação no Jogo
                </span>
                <button
                  type="button"
                  onClick={rotatePreview}
                  title="Girar personagem (8 direções)"
                  aria-label="Girar personagem"
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[11px] text-[#dce2da] hover:border-[#d9b25f]/50 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3 text-[#d9b25f]" aria-hidden="true" />
                  <span>Girar</span>
                </button>
              </div>

              <div className="flex items-center justify-center rounded-lg bg-[#0d2a1c] py-3">
                <SpriteLivePreview
                  profile={selected}
                  animKey={previewAnim}
                  direction={previewDir}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {PREVIEW_ANIMS.map((anim) => (
                  <button
                    key={anim.key}
                    type="button"
                    onClick={() => setPreviewAnim(anim.key)}
                    className={`rounded-md py-1.5 px-2 text-[11px] font-medium transition cursor-pointer ${
                      previewAnim === anim.key
                        ? 'bg-[#d9b25f] text-[#102016]'
                        : 'bg-white/6 text-[#cbd4ca] hover:bg-white/12'
                    }`}
                  >
                    {anim.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={onCancel}
            className="game-btn-secondary rounded-lg px-5 py-2.5 text-sm font-medium min-h-[44px] cursor-pointer"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={() => onConfirm(selectedId)}
            className="game-btn-primary inline-flex items-center justify-center gap-2 rounded-lg px-7 py-3 text-sm font-bold tracking-wide min-h-[46px] whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>CONFIRMAR PERSONAGEM · {selected.name.toUpperCase()}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
