import {useEffect, useState} from 'react';
import {ChevronRight, MessageSquare, X} from 'lucide-react';
import {getVeterinarianProfile} from '../game/data/characters';
import {getNpcProfile} from '../game/data/npcs';
import type {
  DialogueOption,
  DialogueSequence,
  NpcId,
  VeterinarianId,
} from '../game/engine/types';

interface DialogueModalProps {
  dialogue: DialogueSequence | null;
  veterinarianId: VeterinarianId;
  onClose: () => void;
  onComplete: (dialogueId: string) => void;
  onChooseOption: (params: {
    dialogueId: string;
    option: DialogueOption;
    speakerNpcId?: NpcId;
  }) => void;
}

export function DialogueModal({
  dialogue,
  veterinarianId,
  onClose,
  onComplete,
  onChooseOption,
}: DialogueModalProps) {
  const [nodeId, setNodeId] = useState<string | null>(null);

  useEffect(() => {
    if (dialogue && dialogue.nodes.length > 0) {
      setNodeId(dialogue.nodes[0].id);
    } else {
      setNodeId(null);
    }
  }, [dialogue]);

  if (!dialogue || !nodeId) return null;

  const nodeIndex = Math.max(
    0,
    dialogue.nodes.findIndex((n) => n.id === nodeId),
  );
  const node = dialogue.nodes[nodeIndex] ?? dialogue.nodes[0];
  const vetProfile = getVeterinarianProfile(veterinarianId);

  let speakerName = node.speakerName ?? 'Narrador';
  let speakerRole = 'Registro de Expedição';
  let portrait: string | null = null;
  let npcIdForTrust: NpcId | undefined;

  if (node.speakerId === 'protagonist') {
    speakerName = vetProfile.name;
    speakerRole = vetProfile.roleLabel;
    portrait = vetProfile.portrait;
  } else if (node.speakerId !== 'narrator') {
    const npc = getNpcProfile(node.speakerId);
    speakerName = npc.name;
    speakerRole = npc.role;
    portrait = npc.portrait;
    npcIdForTrust = npc.id;
  }

  const handleContinue = () => {
    if (node.nextNodeId) {
      setNodeId(node.nextNodeId);
    } else {
      onComplete(dialogue.id);
      onClose();
    }
  };

  const handlePickOption = (opt: DialogueOption) => {
    onChooseOption({
      dialogueId: dialogue.id,
      option: opt,
      speakerNpcId: npcIdForTrust,
    });
    if (opt.nextNodeId) {
      setNodeId(opt.nextNodeId);
    } else {
      onComplete(dialogue.id);
      onClose();
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 sm:p-5 safe-area-inset"
      role="dialog"
      aria-modal="true"
      aria-label={`Diálogo: ${dialogue.title}`}
    >
      <div className="pointer-events-auto hud-panel w-full max-w-3xl rounded-2xl border-[#d9b25f]/45 bg-[#071911]/95 shadow-2xl overflow-hidden">
        {/* Top ribbon */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-white/10 bg-[#0b2318]/90">
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare className="w-3.5 h-3.5 text-[#d9b25f] shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#e6c87a] truncate">
              {dialogue.title}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-[11px] text-[#aeb9ad]">
              {nodeIndex + 1}/{dialogue.nodes.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar diálogo"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-[#b8c4b8] hover:text-white hover:border-[#d9b25f]/40 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-col sm:flex-row gap-3.5 sm:gap-4 p-4">
          {portrait && (
            <div className="shrink-0 flex sm:flex-col items-center gap-3 sm:gap-1.5">
              <div className="h-16 w-16 sm:h-24 sm:w-24 overflow-hidden rounded-xl border border-[#d9b25f]/45 bg-[#0b2217] shadow-lg">
                <img
                  src={portrait}
                  alt={speakerName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="sm:hidden leading-tight">
                <div className="font-display text-sm font-semibold text-[#f3f2ea]">
                  {speakerName}
                </div>
                <div className="text-[11px] text-[#c0cabf]">{speakerRole}</div>
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
            <div>
              <div className={`${portrait ? 'hidden sm:block' : 'block'} mb-1`}>
                <span className="font-display text-sm sm:text-base font-semibold text-[#f3f2ea]">
                  {speakerName}
                </span>
                <span className="ml-2 text-[11px] text-[#aeb9ad]">· {speakerRole}</span>
              </div>
              <p className="text-sm leading-relaxed text-[#e3e9e1]">{node.text}</p>
            </div>

            {node.options && node.options.length > 0 ? (
              <div className="space-y-2 pt-1">
                {node.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handlePickOption(opt)}
                    className="w-full text-left rounded-xl border border-[#d9b25f]/35 bg-[#102c1e]/85 hover:bg-[#173c29] hover:border-[#f0cf80]/70 px-3.5 py-2.5 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#f3f2ea]">
                      <span>{opt.label}</span>
                      <ChevronRight className="w-4 h-4 text-[#d9b25f] shrink-0" aria-hidden="true" />
                    </div>
                    {opt.effectSummary && (
                      <div className="mt-0.5 text-[11px] text-[#d9c48c]">{opt.effectSummary}</div>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleContinue}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#d9b25f] px-4 py-2 text-xs font-bold text-[#102016] hover:bg-[#e5c372] transition cursor-pointer"
                >
                  <span>{node.nextNodeId ? 'Continuar' : 'Encerrar'}</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
