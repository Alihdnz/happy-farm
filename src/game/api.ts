import { animals, crops, levelForXp, MAX_PLOTS, plotExpansionCost, shopItems, STARTING_PLOTS, type CropKey, type ShopItemKey } from './catalog';
import { calculatePlot } from './engine';
import { claimedToday, inventoryAmount, utcDayKey, type FarmSnapshot, type Neighbor } from './types';

export async function apiRequest<T = FarmSnapshot>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((data as { error?: string }).error || 'Não foi possível completar a ação.');
  }
  return data as T;
}

/** Brand-new guest player starts completely fresh: 0 gold, 6 plots, 4 corn seeds, 0 animals. */
export function createGuestFarm(): FarmSnapshot {
  const now = Date.now();
  return {
    user: {
      id: 'visitante',
      name: 'Visitante',
      coins: 0,
      xp: 0,
      level: 1,
      popularity: 0,
      dailyClaimAt: null,
    },
    missionProgress: { harvests: 0, claimed: false },
    missionDay: utcDayKey(),
    neighborVisits: {},
    expansion: {
      current: STARTING_PLOTS,
      max: MAX_PLOTS,
      nextCost: plotExpansionCost(STARTING_PLOTS),
    },
    plots: Array.from({ length: STARTING_PLOTS }, (_, index) => {
      const num = index + 1;
      return {
        id: `guest-${num}`,
        plotNumber: num,
        crop: null,
        plantedAt: null,
        wateredAt: null,
        pestClearedAt: null,
        soilReady: true,
        state: calculatePlot(
          { plotNumber: num, crop: null, plantedAt: null, wateredAt: null, pestClearedAt: null, soilReady: true },
          now
        ),
      };
    }),
    pens: [],
    inventory: [{ itemKey: 'seed_corn', quantity: 4 }],
  };
}

export function guestNeighbors(farm: FarmSnapshot): Neighbor[] {
  return [
    {
      id: 'visit-1',
      name: 'Sítio Ipê',
      level: 3,
      lastHelpAt: farm.neighborVisits?.['visit-1:help']?.helpAt ?? null,
      lastStealAt: farm.neighborVisits?.['visit-1:steal']?.stealAt ?? null,
    },
    {
      id: 'visit-2',
      name: 'Fazenda do Vale',
      level: 5,
      lastHelpAt: farm.neighborVisits?.['visit-2:help']?.helpAt ?? null,
      lastStealAt: farm.neighborVisits?.['visit-2:steal']?.stealAt ?? null,
    },
  ];
}

export function applyLocalFarmAction(
  farm: FarmSnapshot,
  action: 'plant' | 'tool' | 'harvest' | 'shop' | 'sell' | 'daily' | 'mission' | 'expand',
  payload: Record<string, unknown>
): FarmSnapshot {
  const now = Date.now();
  const next: FarmSnapshot = structuredClone(farm);
  if (next.missionDay !== utcDayKey(new Date(now))) {
    next.missionDay = utcDayKey(new Date(now));
    next.missionProgress = { harvests: 0, claimed: false };
  }

  const updateInventory = (key: string, delta: number) => {
    const item = next.inventory.find((entry) => entry.itemKey === key);
    if (item) item.quantity += delta;
    else next.inventory.push({ itemKey: key, quantity: delta });
    next.inventory = next.inventory.filter((entry) => entry.quantity > 0);
  };

  if (action === 'expand') {
    const current = next.plots.length;
    if (current >= MAX_PLOTS) throw new Error('Sua fazenda já atingiu o tamanho máximo!');
    const cost = plotExpansionCost(current);
    if (next.user.coins < cost) throw new Error(`Você precisa de ${cost} moedas de ouro para ampliar a fazenda.`);
    const existing = new Set(next.plots.map((p) => p.plotNumber));
    let nextNumber = 1;
    while (existing.has(nextNumber) && nextNumber <= MAX_PLOTS) nextNumber++;
    next.user.coins -= cost;
    next.user.xp += 12;
    next.plots.push({
      id: `guest-${nextNumber}`,
      plotNumber: nextNumber,
      crop: null,
      plantedAt: null,
      wateredAt: null,
      pestClearedAt: null,
      soilReady: true,
      state: calculatePlot(
        { plotNumber: nextNumber, crop: null, plantedAt: null, wateredAt: null, pestClearedAt: null, soilReady: true },
        now
      ),
    });
    next.plots.sort((a, b) => a.plotNumber - b.plotNumber);
    next.message = `Novo espaço #${nextNumber} desbloqueado por ${cost} moedas!`;
  } else if (action === 'plant') {
    const plot = next.plots.find((entry) => entry.id === payload.plotId);
    const key = payload.crop as CropKey;
    if (!plot || plot.crop || !plot.soilReady) throw new Error('Limpe a parcela com a enxada antes de plantar.');
    if (inventoryAmount(next, `seed_${key}`) < 1) throw new Error('Você não tem essa semente.');
    updateInventory(`seed_${key}`, -1);
    plot.crop = key;
    plot.plantedAt = new Date(now).toISOString();
    plot.wateredAt = plot.plantedAt;
    plot.pestClearedAt = null;
    plot.soilReady = true;
  } else if (action === 'tool') {
    const plot = next.plots.find((entry) => entry.id === payload.plotId);
    if (!plot) throw new Error('Parcela não encontrada.');
    const state = calculatePlot(
      {
        plotNumber: plot.plotNumber,
        crop: plot.crop,
        plantedAt: plot.plantedAt ? new Date(plot.plantedAt) : null,
        wateredAt: plot.wateredAt ? new Date(plot.wateredAt) : null,
        pestClearedAt: plot.pestClearedAt ? new Date(plot.pestClearedAt) : null,
        soilReady: plot.soilReady,
      },
      now
    );
    if (payload.tool === 'water') {
      if (!plot.crop) throw new Error('Plante algo antes de regar.');
      plot.wateredAt = new Date(now).toISOString();
    } else if (payload.tool === 'hoe') {
      if (plot.crop && state.stage !== 'wilted') {
        throw new Error('A enxada só limpa uma parcela vazia ou uma planta murcha.');
      }
      plot.crop = null;
      plot.plantedAt = null;
      plot.wateredAt = null;
      plot.pestClearedAt = null;
      plot.soilReady = true;
    } else if (payload.tool === 'pest') {
      if (!state.pest) throw new Error('Essa parcela não está com pragas.');
      if (inventoryAmount(next, 'pesticide') < 1) throw new Error('Você precisa de pesticida natural.');
      updateInventory('pesticide', -1);
      plot.pestClearedAt = new Date(now).toISOString();
    }
  } else if (action === 'harvest' && payload.plotId) {
    const plot = next.plots.find((entry) => entry.id === payload.plotId);
    if (!plot?.crop) throw new Error('Essa parcela está vazia.');
    const state = calculatePlot(
      {
        plotNumber: plot.plotNumber,
        crop: plot.crop,
        plantedAt: plot.plantedAt ? new Date(plot.plantedAt) : null,
        wateredAt: plot.wateredAt ? new Date(plot.wateredAt) : null,
        pestClearedAt: plot.pestClearedAt ? new Date(plot.pestClearedAt) : null,
        soilReady: plot.soilReady,
      },
      now
    );
    if (state.stage !== 'ready' || state.pest) {
      throw new Error(state.pest ? 'Remova as pragas antes de colher.' : 'Ainda não está pronta para colher.');
    }
    const spec = crops[plot.crop as CropKey];
    updateInventory(spec.key, spec.yield);
    next.user.xp += spec.harvestXp;
    next.missionProgress.harvests += 1;
    plot.crop = null;
    plot.plantedAt = null;
    plot.wateredAt = null;
    plot.pestClearedAt = null;
    plot.soilReady = false;
  } else if (action === 'harvest' && payload.penId) {
    const pen = next.pens.find((entry) => entry.id === payload.penId);
    if (!pen) throw new Error('O cercado está vazio.');
    const spec = animals[pen.animal as keyof typeof animals];
    const cycles = Math.min(10, Math.floor((now - new Date(pen.lastProducedAt).getTime()) / spec.productionMs));
    if (cycles < 1) throw new Error('A produção ainda está acontecendo.');
    updateInventory(spec.product, cycles * pen.count);
    pen.lastProducedAt = new Date(new Date(pen.lastProducedAt).getTime() + cycles * spec.productionMs).toISOString();
    pen.productReady = 0;
    next.user.xp += spec.xp;
  } else if (action === 'shop') {
    const key = payload.itemKey as ShopItemKey;
    const item = shopItems[key];
    const quantity = Number(payload.quantity ?? 1);
    if (!item) throw new Error('Produto não encontrado.');
    if (item.category === 'animal' && quantity !== 1) throw new Error('Compre um animal por vez.');
    const total = item.price * quantity;
    if (next.user.coins < total) throw new Error('Moedas insuficientes.');
    next.user.coins -= total;
    if ('animal' in item) {
      const pen = next.pens.find((entry) => entry.animal === item.animal);
      if (pen) pen.count += 1;
      else next.pens.push({ id: `guest-${item.animal}`, animal: item.animal, count: 1, lastProducedAt: new Date(now).toISOString(), productReady: 0 });
    } else {
      updateInventory(key, quantity);
    }
  } else if (action === 'sell') {
    const targetKey = payload.itemKey as string | undefined;
    const targetQty = payload.quantity as number | undefined;
    let coins = 0;
    const sold: Array<{ itemKey: string; quantity: number }> = [];
    for (const item of [...next.inventory]) {
      if (targetKey && item.itemKey !== targetKey) continue;
      const crop = crops[item.itemKey as CropKey];
      const animal = Object.values(animals).find((entry) => entry.product === item.itemKey);
      const unitPrice = crop?.sellPrice ?? animal?.sellPrice ?? 0;
      if (!unitPrice) continue;
      const qty = Math.min(item.quantity, targetQty ?? item.quantity);
      if (qty < 1) continue;
      coins += unitPrice * qty;
      sold.push({ itemKey: item.itemKey, quantity: qty });
      updateInventory(item.itemKey, -qty);
      if (targetQty !== undefined) break;
    }
    if (!coins) throw new Error('Não há produtos para vender.');
    next.user.coins += coins;
    next.user.xp += Math.max(1, Math.floor(coins / 20));
    next.sale = { coins, sold };
  } else if (action === 'daily') {
    if (claimedToday(next.user.dailyClaimAt, now)) throw new Error('O bônus de hoje já foi resgatado.');
    next.user.coins += 100;
    next.user.xp += 10;
    next.user.dailyClaimAt = new Date(now).toISOString();
  } else if (action === 'mission') {
    if (next.missionProgress.claimed) throw new Error('A missão de hoje já foi concluída.');
    if (next.missionProgress.harvests < 3) throw new Error('Colha 3 parcelas hoje para concluir a missão.');
    next.missionProgress.claimed = true;
    next.user.coins += 75;
    next.user.xp += 20;
  }

  next.user.level = levelForXp(next.user.xp);
  next.expansion = {
    current: next.plots.length,
    max: MAX_PLOTS,
    nextCost: next.plots.length < MAX_PLOTS ? plotExpansionCost(next.plots.length) : null,
  };
  next.plots = next.plots.map((plot) => ({
    ...plot,
    state: calculatePlot(
      {
        plotNumber: plot.plotNumber,
        crop: plot.crop,
        plantedAt: plot.plantedAt ? new Date(plot.plantedAt) : null,
        wateredAt: plot.wateredAt ? new Date(plot.wateredAt) : null,
        pestClearedAt: plot.pestClearedAt ? new Date(plot.pestClearedAt) : null,
        soilReady: plot.soilReady,
      },
      now
    ),
  }));
  next.pens = next.pens.map((pen) => {
    const spec = animals[pen.animal as keyof typeof animals];
    return {
      ...pen,
      productReady: Math.min(10, Math.floor(Math.max(0, now - new Date(pen.lastProducedAt).getTime()) / spec.productionMs)) * pen.count,
    };
  });
  return next;
}
