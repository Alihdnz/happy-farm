'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthScreen } from '@/components/AuthScreen';
import { BottomDock } from '@/components/BottomDock';
import { FarmModals } from '@/components/FarmModals';
import { FarmWorld, plotWorldPos } from '@/components/FarmWorld';
import { TopHud } from '@/components/TopHud';
import { apiRequest, applyLocalFarmAction, createGuestFarm, guestNeighbors } from '@/game/api';
import { animals, crops, levelForXp, type CropKey, type ShopItemKey } from '@/game/catalog';
import { calculatePlot } from '@/game/engine';
import { createFx, type FarmFx, type FxKind } from '@/game/effects';
import {
  cropOrder,
  defaultDecor,
  inventoryAmount,
  itemNames,
  withinDay,
  type AppNotification,
  type BeforeInstallPromptEvent,
  type DecorConfig,
  type FarmSnapshot,
  type LogEntry,
  type ModalId,
  type Neighbor,
  type Pen,
  type Plot,
  type ToolId,
} from '@/game/types';
import styles from './page.module.scss';

const DECOR_KEY = 'colheita-decor-v2';
const GUEST_KEY = 'colheita-visitante-v2';

export default function Home() {
  const [mode, setMode] = useState<'loading' | 'auth' | 'cloud' | 'guest'>('loading');
  const [farm, setFarm] = useState<FarmSnapshot | null>(null);
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedTool, setSelectedTool] = useState<ToolId>('inspect');
  const [selectedCrop, setSelectedCrop] = useState<CropKey>('corn');
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalId>(null);
  const [neighbors, setNeighbors] = useState<Neighbor[]>([]);
  const [visitingNeighbor, setVisitingNeighbor] = useState<Neighbor | null>(null);
  const [decor, setDecor] = useState<DecorConfig>(defaultDecor);
  const [fxList, setFxList] = useState<FarmFx[]>([]);
  const [latestLog, setLatestLog] = useState<LogEntry | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifPermission, setNotifPermission] = useState<'default' | 'granted' | 'denied' | 'unsupported'>('default');
  const [toast, setToast] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [tick, setTick] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  const toastTimer = useRef<number | null>(null);
  const notifiedKeysRef = useRef<Set<string>>(new Set());

  const pushLog = useCallback((text: string, tone: LogEntry['tone'] = 'info') => {
    setLatestLog({ id: `${Date.now()}-${Math.random()}`, text, tone, time: Date.now() });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 3400);
  }, []);

  const spawnFx = useCallback((kind: FxKind, x: number, y: number, label?: string, subLabel?: string) => {
    const fx = createFx(kind, x, y, label, subLabel);
    setFxList((prev) => [...prev.slice(-14), fx]);
    window.setTimeout(() => {
      setFxList((prev) => prev.filter((item) => item.id !== fx.id));
    }, 1200);
  }, []);

  const sendBrowserNotification = useCallback(async (title: string, body: string) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && 'showNotification' in reg) {
          await reg.showNotification(title, {
            body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
          });
          return;
        }
      }
      new Notification(title, { body, icon: '/icons/icon-192.png' });
    } catch {}
  }, []);

  const pushNotification = useCallback(
    (entry: Omit<AppNotification, 'id' | 'createdAt' | 'read'>, browserAlert = false) => {
      const notif: AppNotification = {
        ...entry,
        id: `${Date.now()}-${Math.random()}`,
        createdAt: Date.now(),
        read: false,
      };
      setNotifications((prev) => [notif, ...prev].slice(0, 30));
      if (browserAlert) void sendBrowserNotification(entry.title, entry.body);
    },
    [sendBrowserNotification]
  );

  // Client-only initialization
  useEffect(() => {
    setTick(Date.now());
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
    } else {
      setNotifPermission('unsupported');
    }

    try {
      const savedDecor = localStorage.getItem(DECOR_KEY);
      if (savedDecor) setDecor({ ...defaultDecor, ...JSON.parse(savedDecor) });
    } catch {}

    let active = true;
    apiRequest<{ user: { id: string; name: string; coins: number } | null }>('/api/auth/me')
      .then(async ({ user }) => {
        if (!active) return;
        if (user) {
          const snapshot = await apiRequest<FarmSnapshot>('/api/farm');
          if (!active) return;
          setFarm(snapshot);
          setMode('cloud');
          const cornCount = inventoryAmount(snapshot, 'seed_corn');
          if (snapshot.user.coins === 0 && cornCount > 0) {
            pushLog(`Você tem ${cornCount} sementes de milho! Plante e venda para ganhar ouro.`, 'good');
          } else {
            pushLog(`Bem-vinda de volta, ${user.name}!`, 'good');
          }
        } else {
          setMode('auth');
        }
      })
      .catch(() => {
        if (active) setMode('auth');
      });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setShowInstallBanner(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    const interval = window.setInterval(() => setTick(Date.now()), 1000);

    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.clearInterval(interval);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [pushLog]);

  useEffect(() => {
    if (!farm) return;
    if (mode === 'guest') {
      setNeighbors(guestNeighbors(farm));
      return;
    }
    if (modal === 'neighbors' || visitingNeighbor) {
      apiRequest<{ neighbors: Neighbor[] }>('/api/neighbors')
        .then((data) => {
          setNeighbors(data.neighbors);
          if (visitingNeighbor) {
            const fresh = data.neighbors.find((n) => n.id === visitingNeighbor.id);
            if (fresh) setVisitingNeighbor(fresh);
          }
        })
        .catch((err) => showToast(err instanceof Error ? err.message : 'Erro ao carregar vizinhos.'));
    }
  }, [mode, modal, farm, visitingNeighbor?.id, showToast]);

  const liveNow = tick || 0;

  const visiblePlots = useMemo(() => {
    if (!farm || !liveNow) return farm?.plots ?? [];
    return farm.plots.map((plot) => ({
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
        liveNow
      ),
    }));
  }, [farm, liveNow]);

  const visiblePens = useMemo(() => {
    if (!farm || !liveNow) return farm?.pens ?? [];
    return farm.pens.map((pen) => {
      const spec = animals[pen.animal as keyof typeof animals];
      const ready = spec
        ? Math.min(10, Math.floor(Math.max(0, liveNow - new Date(pen.lastProducedAt).getTime()) / spec.productionMs)) *
          pen.count
        : 0;
      return { ...pen, productReady: ready };
    });
  }, [farm, liveNow]);

  // Real-time harvest / water / pest notification watcher (notifies once per cycle)
  useEffect(() => {
    if (!farm || !liveNow || mode === 'auth' || mode === 'loading') return;

    for (const plot of visiblePlots) {
      if (!plot.crop || !plot.plantedAt) continue;
      const spec = crops[plot.crop as CropKey];
      if (!spec) continue;

      if (plot.state.stage === 'ready' && !plot.state.pest) {
        const key = `ready:${plot.id}:${plot.plantedAt}`;
        if (!notifiedKeysRef.current.has(key)) {
          notifiedKeysRef.current.add(key);
          const title = `${spec.name} pronto para colher!`;
          const body = `O canteiro #${plot.plotNumber} terminou de crescer.`;
          pushNotification({ kind: 'harvest', title, body, plotId: plot.id }, true);
          showToast(`🌾 ${title} (#${plot.plotNumber})`);
          pushLog(title, 'good');
        }
      }

      if (plot.state.pest) {
        const key = `pest:${plot.id}:${plot.plantedAt}`;
        if (!notifiedKeysRef.current.has(key)) {
          notifiedKeysRef.current.add(key);
          pushNotification({
            kind: 'pest',
            title: `Praga no canteiro #${plot.plotNumber}`,
            body: `Use pesticida natural para proteger seu ${spec.name}.`,
            plotId: plot.id,
          }, true);
        }
      }

      if (plot.state.thirsty && plot.state.stage !== 'wilted') {
        const key = `water:${plot.id}:${plot.wateredAt ?? plot.plantedAt}`;
        if (!notifiedKeysRef.current.has(key)) {
          notifiedKeysRef.current.add(key);
          pushNotification({
            kind: 'water',
            title: `Canteiro #${plot.plotNumber} com sede`,
            body: `Regue seu ${spec.name} para continuar saudável.`,
            plotId: plot.id,
          });
        }
      }
    }

    for (const pen of visiblePens) {
      if (pen.productReady > 0) {
        const spec = animals[pen.animal as keyof typeof animals];
        if (!spec) continue;
        const key = `pen:${pen.id}:${pen.lastProducedAt}`;
        if (!notifiedKeysRef.current.has(key)) {
          notifiedKeysRef.current.add(key);
          const title = `${spec.productName} pronto para coletar!`;
          const body = `${pen.productReady}× ${spec.productName} disponível na pastagem.`;
          pushNotification({ kind: 'animal', title, body, penId: pen.id }, true);
          showToast(`🥚 ${title}`);
        }
      }
    }
  }, [farm, visiblePlots, visiblePens, liveNow, mode, pushNotification, showToast, pushLog]);

  const updateDecor = (next: DecorConfig) => {
    setDecor(next);
    try {
      localStorage.setItem(DECOR_KEY, JSON.stringify(next));
    } catch {}
    showToast('Decoração atualizada!');
  };

  const runFarmAction = useCallback(
    async (
      action: 'plant' | 'tool' | 'harvest' | 'shop' | 'sell' | 'daily' | 'mission' | 'expand',
      payload: Record<string, unknown>,
      endpoint: string,
      fx?: { kind: FxKind; x: number; y: number; label?: string; subLabel?: string },
      logMsg?: string
    ) => {
      if (!farm || busy) return;
      const previous = farm;
      let optimistic: FarmSnapshot | null = null;

      try {
        optimistic = applyLocalFarmAction(farm, action, payload);
      } catch (validationErr) {
        const msg = validationErr instanceof Error ? validationErr.message : 'Ação indisponível.';
        if (fx) spawnFx('error', fx.x, fx.y, msg);
        else showToast(msg);
        pushLog(msg, 'warn');
        return;
      }

      setFarm(optimistic);
      if (fx) spawnFx(fx.kind, fx.x, fx.y, fx.label, fx.subLabel);

      if (mode === 'guest') {
        try {
          localStorage.setItem(GUEST_KEY, JSON.stringify(optimistic));
        } catch {}
        if (logMsg) pushLog(logMsg, 'good');
        if (action === 'sell' && optimistic.sale) {
          showToast(`Vendido por +${optimistic.sale.coins} moedas de ouro!`);
        } else if (action === 'expand' && optimistic.message) {
          showToast(optimistic.message);
          pushNotification({ kind: 'expand', title: 'Fazenda ampliada!', body: optimistic.message });
        }
        return;
      }

      setBusy(true);
      try {
        const serverSnapshot = await apiRequest<FarmSnapshot>(endpoint, payload);
        setFarm(serverSnapshot);
        if (logMsg) pushLog(logMsg, 'good');
        if (action === 'sell' && serverSnapshot.sale) {
          showToast(`Vendido por +${serverSnapshot.sale.coins} moedas de ouro!`);
        } else if (action === 'expand' && serverSnapshot.message) {
          showToast(serverSnapshot.message);
          pushNotification({ kind: 'expand', title: 'Fazenda ampliada!', body: serverSnapshot.message });
        }
      } catch (err) {
        setFarm(previous);
        const msg = err instanceof Error ? err.message : 'Não foi possível concluir.';
        showToast(msg);
        pushLog(msg, 'warn');
      } finally {
        setBusy(false);
      }
    },
    [farm, busy, mode, spawnFx, showToast, pushLog, pushNotification]
  );

  const handleExpandFarm = (pos?: { x: number; y: number }) => {
    void runFarmAction(
      'expand',
      {},
      '/api/farm/expand',
      pos ? { kind: 'harvest', x: pos.x, y: pos.y - 16, label: 'Novo canteiro!', subLabel: '+12 XP' } : undefined,
      'Fazenda ampliada com sucesso!'
    );
  };

  const handleSelectPlot = (plot: Plot, pos: { x: number; y: number }) => {
    setSelectedPlotId(plot.id);
    if (!farm) return;
    if (selectedTool === 'inspect') return;

    if (selectedTool === 'bag') {
      const spec = crops[selectedCrop];
      void runFarmAction(
        'plant',
        { plotId: plot.id, crop: selectedCrop },
        '/api/farm/plant',
        { kind: 'plant', x: pos.x, y: pos.y - 16, label: `🌱 ${spec.name}` },
        `Plantou ${spec.name} no canteiro #${plot.plotNumber}!`
      );
      return;
    }

    if (selectedTool === 'shovel' || selectedTool === 'weed_remover') {
      void runFarmAction(
        'tool',
        { plotId: plot.id, tool: 'hoe' },
        '/api/farm/tool',
        { kind: 'dirt', x: pos.x, y: pos.y - 12, label: 'Solo limpo!' },
        `Canteiro #${plot.plotNumber} preparado.`
      );
      return;
    }

    if (selectedTool === 'water') {
      void runFarmAction(
        'tool',
        { plotId: plot.id, tool: 'water' },
        '/api/farm/tool',
        { kind: 'water', x: pos.x, y: pos.y - 16, label: 'Regado! 💧' },
        `Regou o canteiro #${plot.plotNumber}.`
      );
      return;
    }

    if (selectedTool === 'pesticide') {
      void runFarmAction(
        'tool',
        { plotId: plot.id, tool: 'pest' },
        '/api/farm/tool',
        { kind: 'pest', x: pos.x, y: pos.y - 18, label: 'Pragas limpas!' },
        `Aplicou pesticida natural no canteiro #${plot.plotNumber}.`
      );
      return;
    }

    if (selectedTool === 'glove') {
      if (plot.crop && plot.state.stage === 'ready' && !plot.state.pest) {
        const spec = crops[plot.crop as CropKey];
        void runFarmAction(
          'harvest',
          { plotId: plot.id },
          '/api/farm/harvest',
          { kind: 'harvest', x: pos.x, y: pos.y - 26, label: `+${spec.yield} ${spec.name}`, subLabel: `+${spec.harvestXp} XP` },
          `Colheu ${spec.yield}× ${spec.name}!`
        );
      } else if (plot.crop && plot.state.pest) {
        showToast('Remova as pragas com o pesticida antes de colher.');
      } else {
        showToast('Use a luva em plantas prontas para colher!');
      }
    }
  };

  const handleQuickAction = (
    action: 'harvest' | 'water' | 'hoe' | 'pest' | 'plant',
    plot: Plot,
    pos: { x: number; y: number }
  ) => {
    if (action === 'harvest' && plot.crop) {
      const spec = crops[plot.crop as CropKey];
      void runFarmAction(
        'harvest',
        { plotId: plot.id },
        '/api/farm/harvest',
        { kind: 'harvest', x: pos.x, y: pos.y - 26, label: `+${spec.yield} ${spec.name}`, subLabel: `+${spec.harvestXp} XP` },
        `Colheu ${spec.yield}× ${spec.name}!`
      );
    } else if (action === 'water') {
      void runFarmAction('tool', { plotId: plot.id, tool: 'water' }, '/api/farm/tool', { kind: 'water', x: pos.x, y: pos.y - 16, label: 'Regado!' }, `Regou o canteiro #${plot.plotNumber}.`);
    } else if (action === 'hoe') {
      void runFarmAction('tool', { plotId: plot.id, tool: 'hoe' }, '/api/farm/tool', { kind: 'dirt', x: pos.x, y: pos.y - 12, label: 'Solo limpo!' }, `Canteiro #${plot.plotNumber} limpo.`);
    } else if (action === 'pest') {
      void runFarmAction('tool', { plotId: plot.id, tool: 'pest' }, '/api/farm/tool', { kind: 'pest', x: pos.x, y: pos.y - 18, label: 'Sem pragas!' }, `Removeu pragas do canteiro #${plot.plotNumber}.`);
    } else if (action === 'plant') {
      const spec = crops[selectedCrop];
      void runFarmAction('plant', { plotId: plot.id, crop: selectedCrop }, '/api/farm/plant', { kind: 'plant', x: pos.x, y: pos.y - 16, label: `🌱 ${spec.name}` }, `Plantou ${spec.name}!`);
    }
  };

  const handleCollectPen = (pen: Pen, pos: { x: number; y: number }) => {
    const spec = animals[pen.animal as keyof typeof animals];
    if (!spec) return;
    if (!pen.productReady) {
      showToast(`${spec.name} está produzindo ${spec.productName}.`);
      return;
    }
    void runFarmAction(
      'harvest',
      { penId: pen.id },
      '/api/farm/harvest',
      { kind: 'harvest', x: pos.x, y: pos.y - 24, label: `+${pen.productReady} ${spec.productName}`, subLabel: `+${spec.xp} XP` },
      `Coletou ${pen.productReady}× ${spec.productName}!`
    );
  };

  const handleNeighborAction = async (
    neighbor: Neighbor,
    action: 'help' | 'steal',
    pos?: { x: number; y: number }
  ) => {
    if (!farm) return;
    if (mode === 'guest') {
      const key = `${neighbor.id}:${action}`;
      const visits = farm.neighborVisits ?? {};
      const prev = action === 'help' ? visits[key]?.helpAt ?? null : visits[key]?.stealAt ?? null;
      if (withinDay(prev, Date.now())) {
        showToast('Você já fez essa visita hoje.');
        return;
      }
      const next = structuredClone(farm);
      next.neighborVisits ??= {};
      next.neighborVisits[key] = {
        helpAt: action === 'help' ? new Date().toISOString() : visits[key]?.helpAt ?? null,
        stealAt: action === 'steal' ? new Date().toISOString() : visits[key]?.stealAt ?? null,
      };
      if (action === 'help') {
        next.user.xp += 5;
        next.user.popularity += 1;
        showToast(`Você ajudou ${neighbor.name}! +5 XP · +1 Pop`);
        pushLog(`Ajudou ${neighbor.name}!`, 'good');
        if (pos) spawnFx('heart', pos.x, pos.y, '+1 Pop', '+5 XP');
      } else {
        const itemKey = neighbor.level % 2 ? 'egg' : 'turnip';
        const existing = next.inventory.find((i) => i.itemKey === itemKey);
        if (existing) existing.quantity += 1;
        else next.inventory.push({ itemKey, quantity: 1 });
        showToast(`Encontrou 1 ${itemNames[itemKey]} em ${neighbor.name}!`);
        pushLog(`Trouxe 1 ${itemNames[itemKey]} de ${neighbor.name}.`, 'good');
        if (pos) spawnFx('harvest', pos.x, pos.y, `+1 ${itemNames[itemKey]}`);
      }
      next.user.level = levelForXp(next.user.xp);
      setFarm(next);
      try { localStorage.setItem(GUEST_KEY, JSON.stringify(next)); } catch {}
      const updated = guestNeighbors(next);
      setNeighbors(updated);
      if (visitingNeighbor?.id === neighbor.id) setVisitingNeighbor(updated.find((n) => n.id === neighbor.id) ?? null);
      return;
    }

    setBusy(true);
    try {
      const result = await apiRequest<FarmSnapshot>(`/api/neighbors/${neighbor.id}/interact`, { action });
      setFarm(result);
      const list = await apiRequest<{ neighbors: Neighbor[] }>('/api/neighbors');
      setNeighbors(list.neighbors);
      if (visitingNeighbor?.id === neighbor.id) setVisitingNeighbor(list.neighbors.find((n) => n.id === neighbor.id) ?? null);
      const msg = result.message || 'Visita concluída!';
      showToast(msg);
      pushLog(msg, 'good');
      if (pos) spawnFx(action === 'help' ? 'heart' : 'harvest', pos.x, pos.y, action === 'help' ? '+1 Pop' : '+1 item');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Visita indisponível.';
      showToast(msg);
      pushLog(msg, 'warn');
    } finally {
      setBusy(false);
    }
  };

  const handleAuth = async (
    authMode: 'login' | 'register',
    values: { name: string; email: string; password: string }
  ) => {
    setAuthError('');
    setBusy(true);
    try {
      const data = await apiRequest<{ user: { id: string; name: string; coins: number } }>(
        `/api/auth/${authMode}`,
        values
      );
      const snapshot = await apiRequest<FarmSnapshot>('/api/farm');
      notifiedKeysRef.current.clear();
      setNotifications([]);
      setFarm(snapshot);
      setMode('cloud');
      if (authMode === 'register') {
        pushLog('Você começou com 6 espaços e 4 sementes de milho! Boa colheita!', 'good');
      } else {
        pushLog(`Bem-vinda, ${data.user.name}!`, 'good');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Não foi possível entrar.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartGuest = () => {
    notifiedKeysRef.current.clear();
    setNotifications([]);
    try {
      const saved = localStorage.getItem(GUEST_KEY);
      if (saved) setFarm(JSON.parse(saved) as FarmSnapshot);
      else setFarm(createGuestFarm());
    } catch {
      setFarm(createGuestFarm());
    }
    setSelectedCrop('corn');
    setMode('guest');
    pushLog('Comece plantando suas 4 sementes de milho e venda para ganhar ouro!', 'good');
  };

  const handleRequestNotifPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifPermission('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      showToast('Alertas ativados! Avisaremos quando suas plantas ficarem prontas.');
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) {
      showToast('Use o menu do navegador (⋮) → "Instalar app".');
      return;
    }
    await installPrompt.prompt();
    setInstallPrompt(null);
    setShowInstallBanner(false);
  };

  const handleLogout = async () => {
    setVisitingNeighbor(null);
    setModal(null);
    if (mode === 'cloud') {
      await apiRequest('/api/auth/logout', {}).catch(() => undefined);
    }
    setFarm(null);
    setMode('auth');
  };

  const readyCount = visiblePlots.filter((p) => p.state.stage === 'ready' && !p.state.pest).length +
    visiblePens.reduce((sum, pen) => sum + (pen.productReady > 0 ? 1 : 0), 0);
  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const productCount = useMemo(() => {
    if (!farm) return 0;
    return farm.inventory.reduce((sum, item) => {
      if (item.itemKey.startsWith('seed_') || item.itemKey === 'pesticide') return sum;
      return sum + item.quantity;
    }, 0);
  }, [farm]);

  if (mode === 'loading') {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loadingSpinner}>🌻</div>
        <p>Preparando sua fazenda…</p>
      </div>
    );
  }

  if (mode === 'auth') {
    return (
      <AuthScreen
        busy={busy}
        error={authError}
        onSubmit={handleAuth}
        onGuest={handleStartGuest}
        onClearError={() => setAuthError('')}
      />
    );
  }

  if (!farm) return null;

  return (
    <main className={styles.gameViewport}>
      <TopHud
        farm={farm}
        mode={mode}
        latestLog={latestLog}
        readyCount={readyCount}
        productCount={productCount}
        unreadNotifications={unreadNotifications}
        visitingNeighborName={visitingNeighbor?.name ?? null}
        canInstall={Boolean(installPrompt)}
        onInstall={handleInstall}
        onOpenModal={(m) => {
          setModal(m);
          if (m === 'notifications') {
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          }
        }}
        onMyFarm={() => {
          setVisitingNeighbor(null);
          setSelectedPlotId(null);
          setResetSignal((n) => n + 1);
          pushLog('De volta à sua fazenda!', 'info');
        }}
        onLogout={handleLogout}
      />

      <FarmWorld
        plots={visiblePlots}
        pens={visiblePens}
        coins={farm.user.coins}
        tick={liveNow}
        selectedTool={selectedTool}
        selectedCrop={selectedCrop}
        selectedPlotId={selectedPlotId}
        onSelectPlot={handleSelectPlot}
        onExpandFarm={handleExpandFarm}
        onCollectPen={handleCollectPen}
        onQuickAction={handleQuickAction}
        onOpenShop={() => setModal('shop')}
        onOpenWarehouse={() => setModal('warehouse')}
        decor={decor}
        fxList={fxList}
        visitingNeighbor={visitingNeighbor}
        onNeighborAction={handleNeighborAction}
        onExitNeighbor={() => {
          setVisitingNeighbor(null);
          setSelectedTool('inspect');
        }}
        busy={busy}
        resetSignal={resetSignal}
      />

      <BottomDock
        farm={farm}
        selectedTool={selectedTool}
        selectedCrop={selectedCrop}
        isVisiting={Boolean(visitingNeighbor)}
        onSelectTool={(tool) => {
          setSelectedTool(tool);
          if (tool === 'glove' && !visitingNeighbor) {
            const ready = visiblePlots.find((p) => p.state.stage === 'ready' && !p.state.pest);
            if (ready) {
              const pos = plotWorldPos(ready.plotNumber);
              setSelectedPlotId(ready.id);
              pushLog('Toque na planta pronta para colher!', 'good');
              spawnFx('harvest', pos.x, pos.y - 24);
            }
          }
          if (tool === 'bag' && inventoryAmount(farm, `seed_${selectedCrop}`) < 1) {
            const fallback = cropOrder.find((c) => inventoryAmount(farm, `seed_${c}`) > 0);
            if (fallback) setSelectedCrop(fallback);
          }
        }}
        onSelectCrop={setSelectedCrop}
      />

      <FarmModals
        modal={modal}
        farm={farm}
        neighbors={neighbors}
        decor={decor}
        notifications={notifications}
        notifPermission={notifPermission}
        busy={busy}
        tick={liveNow}
        onClose={() => setModal(null)}
        onBuy={(itemKey, quantity) =>
          void runFarmAction(
            'shop',
            { itemKey, quantity },
            '/api/farm/shop',
            { kind: 'coin', x: 590, y: 260, label: 'Compra feita!' },
            'Compra adicionada à fazenda!'
          )
        }
        onExpand={() => handleExpandFarm({ x: 590, y: 310 })}
        onSell={(itemKey, quantity) =>
          void runFarmAction(
            'sell',
            itemKey ? { itemKey, quantity } : {},
            '/api/farm/sell',
            { kind: 'coin', x: 590, y: 250, label: '+Ouro!' },
            'Colheita vendida no depósito!'
          )
        }
        onClaimDaily={() =>
          void runFarmAction(
            'daily',
            {},
            '/api/farm/daily-bonus',
            { kind: 'coin', x: 590, y: 240, label: '+100 Ouro!', subLabel: '+10 XP' },
            'Bônus diário resgatado!'
          )
        }
        onClaimMission={() =>
          void runFarmAction(
            'mission',
            {},
            '/api/farm/mission',
            { kind: 'harvest', x: 590, y: 240, label: '+75 Ouro!', subLabel: '+20 XP' },
            'Missão concluída!'
          )
        }
        onVisitNeighbor={(neighbor) => {
          setVisitingNeighbor(neighbor);
          setSelectedTool('glove');
          pushLog(`Visitando ${neighbor.name}.`, 'info');
        }}
        onNeighborAction={(neighbor, action) => void handleNeighborAction(neighbor, action)}
        onUpdateDecor={updateDecor}
        onRequestNotifPermission={() => void handleRequestNotifPermission()}
        onMarkAllRead={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
        onClearNotifications={() => setNotifications([])}
        onFocusReadyPlot={(plotId) => {
          setSelectedPlotId(plotId);
          setSelectedTool('glove');
        }}
      />

      {showInstallBanner && installPrompt && (
        <div className={styles.installBanner}>
          <span>🌻 Instale o <b>Colheita Feliz</b> na tela inicial!</span>
          <button type="button" onClick={handleInstall}>Instalar</button>
          <button type="button" className={styles.dismissBtn} onClick={() => setShowInstallBanner(false)} aria-label="Fechar">×</button>
        </div>
      )}

      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
