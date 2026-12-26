import {FRESHNESS_DISPLAY, ITEM_CATALOG, getFreshnessLabel, getItemDef} from '../../data/items';
import {
  VeterinarianId,
  type InventoryStack,
  type WaterCanteenState,
  type WaterPurityState,
} from '../../engine/types';

export interface WaterActionResult {
  ok: boolean;
  title: string;
  message: string;
  thirstRestore?: number;
  hydrationRestore?: number;
  stressDelta?: number;
  healthDelta?: number;
}

export interface ConsumeResult {
  ok: boolean;
  title: string;
  message: string;
  hungerRestore?: number;
  thirstRestore?: number;
  hydrationRestore?: number;
  energyRestore?: number;
  healthDelta?: number;
  stressDelta?: number;
}

export function createStarterInventory(vetId: VeterinarianId): InventoryStack[] {
  const base: InventoryStack[] = [
    {itemId: 'estetoscopio', quantity: 1},
    {itemId: 'filtro_portatil', quantity: 1},
    {itemId: 'diario_cap1', quantity: 1},
    {itemId: 'kit_medico_vet', quantity: vetId === VeterinarianId.ELOISE ? 2 : 1},
    {itemId: 'racao_emergencia', quantity: 2},
    {itemId: 'fruta_amazonica', quantity: 2, freshness: 96},
    {itemId: 'agua_potavel', quantity: 1},
    {itemId: 'garrafa_vazia', quantity: 1},
    {itemId: 'luvas_protecao', quantity: 1, durability: 10},
    {itemId: 'curativos', quantity: 2},
  ];
  if (vetId === VeterinarianId.ELOA) {
    base.push({itemId: 'capa_chuva', quantity: 1});
  } else if (vetId === VeterinarianId.NOAH) {
    base.push({itemId: 'rede_descanso', quantity: 1});
  }
  return base;
}

export function createDefaultCanteen(): WaterCanteenState {
  return {
    purity: 'potavel',
    volumeMl: 750,
    capacityMl: 1000,
  };
}

/**
 * Pure, testable inventory & water purification controller enforcing
 * veterinarian slot & weight limits, freshness decay, safety validation,
 * and non-destructive serialization.
 */
export class InventorySystem {
  private stacks: InventoryStack[];
  private maxSlots: number;
  private maxKg: number;
  private canteen: WaterCanteenState;

  constructor(
    initialStacks: InventoryStack[],
    maxSlots: number,
    maxKg: number,
    initialCanteen?: WaterCanteenState,
  ) {
    this.stacks = initialStacks.map((s) => ({...s}));
    this.maxSlots = maxSlots;
    this.maxKg = maxKg;
    this.canteen = initialCanteen ? {...initialCanteen} : createDefaultCanteen();
  }

  setCapacity(maxSlots: number, maxKg: number): void {
    this.maxSlots = maxSlots;
    this.maxKg = maxKg;
  }

  getStacks(): InventoryStack[] {
    return this.stacks.map((s) => ({...s}));
  }

  getCanteen(): WaterCanteenState {
    return {...this.canteen};
  }

  setState(stacks: InventoryStack[], canteen: WaterCanteenState): void {
    this.stacks = stacks.map((s) => ({...s}));
    this.canteen = {...canteen};
  }

  getUsedSlots(): number {
    return this.stacks.length;
  }

  getUsedKg(): number {
    let total = 0;
    for (const s of this.stacks) {
      const def = getItemDef(s.itemId);
      if (def) total += def.weightKg * s.quantity;
    }
    return Number(total.toFixed(2));
  }

  hasItem(itemId: string, minQty = 1): boolean {
    let count = 0;
    for (const s of this.stacks) {
      if (s.itemId === itemId) count += s.quantity;
    }
    return count >= minQty;
  }

  addItem(itemId: string, quantity = 1, freshness?: number): {ok: boolean; reason?: string} {
    const def = getItemDef(itemId);
    if (!def) return {ok: false, reason: 'Item desconhecido.'};

    const addWeight = def.weightKg * quantity;
    if (this.getUsedKg() + addWeight > this.maxKg + 0.001) {
      return {
        ok: false,
        reason: `Capacidade de peso atingida (${this.getUsedKg()}/${this.maxKg} kg).`,
      };
    }

    let remaining = quantity;
    for (const s of this.stacks) {
      if (s.itemId === itemId && s.quantity < def.maxStack) {
        const space = def.maxStack - s.quantity;
        const put = Math.min(space, remaining);
        s.quantity += put;
        if (def.perishable) {
          s.freshness = Math.round(((s.freshness ?? 95) + (freshness ?? 95)) * 0.5);
        }
        remaining -= put;
        if (remaining <= 0) return {ok: true};
      }
    }

    while (remaining > 0) {
      if (this.stacks.length >= this.maxSlots) {
        return {
          ok: false,
          reason: `Mochila cheia (${this.stacks.length}/${this.maxSlots} espaços).`,
        };
      }
      const put = Math.min(def.maxStack, remaining);
      const stack: InventoryStack = {itemId, quantity: put};
      if (def.perishable) stack.freshness = freshness ?? 96;
      if (def.maxDurability) stack.durability = def.maxDurability;
      this.stacks.push(stack);
      remaining -= put;
    }
    return {ok: true};
  }

  /** Reduces remaining durability on reusable veterinary gear by 1 use */
  useDurability(itemId: string, amount = 1): boolean {
    const idx = this.stacks.findIndex((s) => s.itemId === itemId);
    if (idx === -1) return false;
    const def = getItemDef(itemId);
    if (!def?.maxDurability) return true;
    const stack = this.stacks[idx];
    const next = (stack.durability ?? def.maxDurability) - amount;
    if (next <= 0) {
      if (stack.quantity > 1) {
        stack.quantity -= 1;
        stack.durability = def.maxDurability;
      } else {
        this.stacks.splice(idx, 1);
      }
    } else {
      stack.durability = next;
    }
    return true;
  }

  removeItem(itemId: string, quantity = 1): boolean {
    if (!this.hasItem(itemId, quantity)) return false;
    let remaining = quantity;
    for (let i = this.stacks.length - 1; i >= 0 && remaining > 0; i--) {
      const s = this.stacks[i];
      if (s.itemId !== itemId) continue;
      const take = Math.min(s.quantity, remaining);
      s.quantity -= take;
      remaining -= take;
      if (s.quantity <= 0) {
        this.stacks.splice(i, 1);
      }
    }
    return true;
  }

  decayFreshness(dtSeconds: number): void {
    const dtMin = dtSeconds / 60;
    for (const s of this.stacks) {
      const def = getItemDef(s.itemId);
      if (!def?.perishable) continue;
      const rate = def.decayRatePerMin ?? 1.0;
      s.freshness = Math.max(0, (s.freshness ?? 100) - rate * dtMin);
    }
  }

  consumeItem(itemId: string, medicalEfficiency = 1): ConsumeResult {
    const idx = this.stacks.findIndex((s) => s.itemId === itemId);
    if (idx === -1) {
      return {ok: false, title: 'Item indisponível', message: 'Este item não está na mochila.'};
    }
    const def = getItemDef(itemId);
    if (!def || !def.consumable) {
      return {
        ok: false,
        title: def?.name ?? 'Equipamento',
        message: 'Este item não é consumível diretamente.',
      };
    }

    const stack = this.stacks[idx];
    const freshnessState = def.perishable ? getFreshnessLabel(stack.freshness) : 'fresco';

    // Differentiate unsafe/unknown botanical items explicitly!
    if (def.safety === 'unsafe') {
      this.removeItem(itemId, 1);
      return {
        ok: true,
        title: `${def.name} — Risco!`,
        message:
          'Este item é impróprio para consumo humano e causou mal-estar. Evite água não tratada e fungos desconhecidos.',
        healthDelta: -10,
        stressDelta: 18,
      };
    }

    if (def.safety === 'unknown') {
      this.removeItem(itemId, 1);
      return {
        ok: true,
        title: `${def.name} — Não identificada`,
        message:
          'Consumir espécies desconhecidas é arriscado. Pouca nutrição obtida e leve desconforto gástrico.',
        hungerRestore: 4,
        stressDelta: 12,
      };
    }

    this.removeItem(itemId, 1);

    // Spoiled perishable food loses benefit and adds risk
    if (freshnessState === 'estragado') {
      return {
        ok: true,
        title: `${def.name} (Estragado)`,
        message: 'O alimento deteriorou e provocou leve mal-estar em vez de nutrir.',
        healthDelta: -8,
        stressDelta: 14,
      };
    }

    const freshMult = freshnessState === 'deteriorando' ? 0.65 : freshnessState === 'maduro' ? 0.9 : 1.0;
    const isMedical = def.category === 'medical';
    const heal = def.healthRestore
      ? Math.round(def.healthRestore * (isMedical ? medicalEfficiency : 1))
      : undefined;

    return {
      ok: true,
      title: `${def.name}${def.perishable ? ` (${FRESHNESS_DISPLAY[freshnessState]})` : ''}`,
      message: isMedical && medicalEfficiency > 1
        ? `Cuidado aplicado com +${Math.round((medicalEfficiency - 1) * 100)}% de eficiência médica.`
        : `${def.description}`,
      hungerRestore: def.hungerRestore ? Math.round(def.hungerRestore * freshMult) : undefined,
      thirstRestore: def.thirstRestore ? Math.round(def.thirstRestore * freshMult) : undefined,
      hydrationRestore: def.hydrationRestore ? Math.round(def.hydrationRestore * freshMult) : undefined,
      energyRestore: def.energyRestore ? Math.round(def.energyRestore * freshMult) : undefined,
      healthDelta: heal,
      stressDelta: def.stressReduce ? -def.stressReduce : undefined,
    };
  }

  /** Collects water into canteen using the source's true purity state */
  collectWater(source: 'rio' | 'lagoa' | 'cachoeira' | 'chuva' | 'reservatorio'): WaterActionResult {
    const purityBySource: Record<typeof source, WaterPurityState> = {
      rio: 'contaminada',
      lagoa: 'contaminada',
      cachoeira: 'coletada',
      chuva: 'coletada',
      reservatorio: 'potavel',
    };
    const nextPurity = purityBySource[source];
    this.canteen.purity = nextPurity;
    this.canteen.volumeMl = this.canteen.capacityMl;

    if (nextPurity === 'potavel') {
      return {
        ok: true,
        title: 'Cantil Reabastecido',
        message: 'Água potável coletada do reservatório protegido (1000 ml).',
      };
    }
    return {
      ok: true,
      title: 'Água Coletada — Purificação Necessária',
      message:
        'A água do cantil não é potável ainda. Use o filtro portátil na mochila ou ferva na fogueira antes de beber.',
    };
  }

  /** Filters canteen water or an untreated bottle using portable filter or charcoal */
  filterWater(): WaterActionResult {
    const hasFilter = this.hasItem('filtro_portatil');
    const hasCharcoal = this.hasItem('carvao_ativo');
    if (!hasFilter && !hasCharcoal) {
      return {
        ok: false,
        title: 'Sem equipamento de filtragem',
        message: 'Tenha o filtro portátil ou carvão vegetal para filtrar a água.',
      };
    }

    if (
      this.canteen.volumeMl > 0 &&
      (this.canteen.purity === 'contaminada' || this.canteen.purity === 'coletada')
    ) {
      this.canteen.purity = 'filtrada';
      if (!hasFilter) this.removeItem('carvao_ativo', 1);
      return {
        ok: true,
        title: 'Água Filtrada',
        message: 'Água do cantil purificada com sucesso. Agora é segura para hidratação.',
      };
    }

    if (this.hasItem('agua_contaminada')) {
      this.removeItem('agua_contaminada', 1);
      this.addItem('agua_filtrada', 1);
      if (!hasFilter) this.removeItem('carvao_ativo', 1);
      return {
        ok: true,
        title: 'Garrafa Filtrada',
        message: 'Uma garrafa de água não tratada foi convertida em Água Filtrada.',
      };
    }

    return {
      ok: false,
      title: 'Nada para filtrar',
      message: 'A água armazenada já está potável ou o cantil está vazio.',
    };
  }

  /** Boils canteen water or untreated bottle near a campfire */
  boilWater(nearFire: boolean): WaterActionResult {
    if (!nearFire) {
      return {
        ok: false,
        title: 'Fogueira necessária',
        message: 'Aproxime-se da fogueira protegida no acampamento para ferver a água.',
      };
    }

    if (
      this.canteen.volumeMl > 0 &&
      (this.canteen.purity === 'contaminada' ||
        this.canteen.purity === 'coletada' ||
        this.canteen.purity === 'filtrada')
    ) {
      this.canteen.purity = 'fervida';
      return {
        ok: true,
        title: 'Água Fervida',
        message: 'Água do cantil fervida e segura para consumo imediato.',
      };
    }

    if (this.hasItem('agua_contaminada')) {
      this.removeItem('agua_contaminada', 1);
      this.addItem('agua_fervida', 1);
      return {
        ok: true,
        title: 'Garrafa Fervida',
        message: 'Água fervida na fogueira — pronta para hidratação segura.',
      };
    }

    return {
      ok: false,
      title: 'Cantil pronto ou vazio',
      message: 'Colete água primeiro antes de ferver.',
    };
  }

  /** Drinks 250 ml from canteen, warning clearly if water is unsafe */
  drinkFromCanteen(): WaterActionResult {
    if (this.canteen.volumeMl < 100) {
      return {
        ok: false,
        title: 'Cantil vazio',
        message: 'Colete água no rio, lagoa, cachoeira ou durante a chuva.',
      };
    }
    const sip = Math.min(250, this.canteen.volumeMl);
    this.canteen.volumeMl -= sip;

    if (this.canteen.purity === 'contaminada' || this.canteen.purity === 'coletada') {
      return {
        ok: true,
        title: 'Água Não Purificada!',
        message:
          'Você bebeu água não tratada! Risco de contaminação — purifique filtrando ou fervendo na fogueira.',
        thirstRestore: 14,
        hydrationRestore: 10,
        healthDelta: -8,
        stressDelta: 16,
      };
    }

    const bonus = this.canteen.purity === 'fervida' || this.canteen.purity === 'potavel' ? 38 : 34;
    return {
      ok: true,
      title: 'Hidratação Recuperada',
      message: `Você bebeu ${sip} ml de água ${this.canteen.purity}. Restam ${this.canteen.volumeMl} ml no cantil.`,
      thirstRestore: bonus,
      hydrationRestore: bonus,
      stressDelta: -4,
    };
  }

  /** Prepares a warm camp meal using fruit/nuts near campfire */
  cookCampMeal(nearFire: boolean): {ok: boolean; title: string; message: string} {
    if (!nearFire) {
      return {
        ok: false,
        title: 'Fogueira necessária',
        message: 'Aproxime-se da fogueira protegida para preparar uma refeição quente.',
      };
    }
    const hasFruit = this.hasItem('fruta_amazonica', 1);
    const hasNuts = this.hasItem('castanha_para', 1);
    if (!hasFruit || !hasNuts) {
      return {
        ok: false,
        title: 'Ingredientes insuficientes',
        message: 'Colete 1 Frutas Amazônicas e 1 Castanhas-do-Pará para preparar uma refeição.',
      };
    }
    this.removeItem('fruta_amazonica', 1);
    this.removeItem('castanha_para', 1);
    const added = this.addItem('refeicao_camp', 1, 100);
    if (!added.ok) {
      this.addItem('fruta_amazonica', 1, 95);
      this.addItem('castanha_para', 1, 95);
      return {ok: false, title: 'Sem espaço na mochila', message: added.reason ?? 'Mochila cheia.'};
    }
    return {
      ok: true,
      title: 'Refeição Preparada',
      message: 'Você preparou 1 Refeição do Acampamento quente na fogueira.',
    };
  }
}

export {ITEM_CATALOG};
