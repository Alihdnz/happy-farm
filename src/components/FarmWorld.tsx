'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { animalSpritePath, assetManifest, cropFolderMap, cropSpritePath, cropStageKey, type GroundSpriteKey } from '@/game/assets';
import { animals, crops, MAX_PLOTS, PLOT_COLS, plotExpansionCost, type CropKey } from '@/game/catalog';
import { calculatePlot } from '@/game/engine';
import type { FarmFx } from '@/game/effects';
import { prettyTime, withinDay, type DecorConfig, type Neighbor, type Pen, type Plot, type ToolId } from '@/game/types';
import { Sprite } from './Sprite';
import styles from './FarmWorld.module.scss';

// Classic 2:1 isometric dimensions inside the world canvas (fits up to 8x6 = 48 plots comfortably!)
export const WORLD_W = 1280;
export const WORLD_H = 880;
const TILE_W = 114;
const TILE_H = 57;
const COLS = PLOT_COLS;
const GRID_ORIGIN_X = 596;
const GRID_ORIGIN_Y = 266;

export function plotWorldPos(plotNumber: number) {
  const idx = plotNumber - 1;
  const row = Math.floor(idx / COLS);
  const col = idx % COLS;
  const x = GRID_ORIGIN_X + (col - row) * (TILE_W / 2);
  const y = GRID_ORIGIN_Y + (col + row) * (TILE_H / 2);
  return { x, y, row, col };
}

function groundKeyForPlot(plot: Plot): GroundSpriteKey {
  const s = plot.state;
  if (!plot.crop) {
    if (s.needsHoe) return 'weed';
    return 'empty';
  }
  if (s.stage === 'wilted') return 'withered';
  if (s.pest) return 'pest';
  if (s.stage === 'ready') return 'cover_green';
  if (s.thirsty) return 'dry';
  if (s.progress >= 0.25) return 'cover_green';
  return 'watered';
}

type FarmWorldProps = {
  plots: Plot[];
  pens: Pen[];
  coins: number;
  tick: number;
  selectedTool: ToolId;
  selectedCrop: CropKey;
  selectedPlotId: string | null;
  onSelectPlot: (plot: Plot, worldPos: { x: number; y: number }) => void;
  onExpandFarm: (worldPos: { x: number; y: number }) => void;
  onCollectPen: (pen: Pen, worldPos: { x: number; y: number }) => void;
  onQuickAction: (action: 'harvest' | 'water' | 'hoe' | 'pest' | 'plant', plot: Plot, worldPos: { x: number; y: number }) => void;
  onOpenShop: () => void;
  onOpenWarehouse: () => void;
  decor: DecorConfig;
  fxList: FarmFx[];
  visitingNeighbor: Neighbor | null;
  onNeighborAction: (neighbor: Neighbor, action: 'help' | 'steal', worldPos: { x: number; y: number }) => void;
  onExitNeighbor: () => void;
  busy: boolean;
  resetSignal: number;
};

type Camera = { x: number; y: number; zoom: number };

const DEFAULT_NEIGHBOR_CROPS: CropKey[] = ['sunflower', 'watermelon', 'grape', 'rose', 'orange', 'lavender'];

export function FarmWorld({
  plots,
  pens,
  coins,
  tick,
  selectedTool,
  selectedCrop,
  selectedPlotId,
  onSelectPlot,
  onExpandFarm,
  onCollectPen,
  onQuickAction,
  onOpenShop,
  onOpenWarehouse,
  decor,
  fxList,
  visitingNeighbor,
  onNeighborAction,
  onExitNeighbor,
  busy,
  resetSignal,
}: FarmWorldProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPlotId, setHoveredPlotId] = useState<string | null>(null);
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0, zoom: 1 });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({ active: false, pointerId: null, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; startZoom: number } | null>(null);

  const fitCamera = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const isMobile = rect.width < 640;
    const zoom = isMobile
      ? Math.max(0.46, Math.min(0.66, rect.width / 820))
      : Math.max(0.8, Math.min(1.14, Math.min(rect.width / 1080, rect.height / 700)));
    setCamera({ x: isMobile ? 2 : -18, y: isMobile ? 26 : 36, zoom });
  }, []);

  useEffect(() => {
    fitCamera();
    window.addEventListener('resize', fitCamera);
    return () => window.removeEventListener('resize', fitCamera);
  }, [fitCamera]);

  useEffect(() => {
    if (resetSignal > 0) fitCamera();
  }, [resetSignal, fitCamera]);

  const clampZoom = (z: number) => Math.max(0.42, Math.min(1.9, z));

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button[data-ui="true"]')) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchRef.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), startZoom: camera.zoom };
      dragRef.current.active = false;
      return;
    }
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: camera.x,
      originY: camera.y,
      moved: false,
    };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const [a, b] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const nextZoom = clampZoom(pinchRef.current.startZoom * (dist / Math.max(20, pinchRef.current.dist)));
      setCamera((prev) => ({ ...prev, zoom: nextZoom }));
      return;
    }
    if (!dragRef.current.active || dragRef.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - dragRef.current.startX;
    const dy = event.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true;
    if (dragRef.current.moved) {
      const limitX = 460 * camera.zoom;
      const limitY = 360 * camera.zoom;
      setCamera((prev) => ({
        ...prev,
        x: Math.max(-limitX, Math.min(limitX, dragRef.current.originX + dx)),
        y: Math.max(-limitY, Math.min(limitY, dragRef.current.originY + dy)),
      }));
    }
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (dragRef.current.pointerId === event.pointerId) {
      window.setTimeout(() => {
        dragRef.current.active = false;
        dragRef.current.pointerId = null;
      }, 0);
    }
  };

  const onWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const factor = event.deltaY < 0 ? 1.09 : 0.92;
    setCamera((prev) => ({ ...prev, zoom: clampZoom(prev.zoom * factor) }));
  };

  const displayPlots = useMemo(() => {
    if (!visitingNeighbor) return plots;
    return Array.from({ length: 18 }, (_, idx) => {
      const n = idx + 1;
      const crop = DEFAULT_NEIGHBOR_CROPS[(n + visitingNeighbor.level) % DEFAULT_NEIGHBOR_CROPS.length];
      const isReady = n % 3 === 0 || n % 5 === 0;
      const plantedAt = new Date(tick - (isReady ? 200 * 60_000 : 12 * 60_000));
      const state = calculatePlot(
        { plotNumber: n, crop, plantedAt, wateredAt: new Date(tick - 60_000), pestClearedAt: new Date(tick), soilReady: true },
        tick
      );
      return {
        id: `neighbor-plot-${n}`,
        plotNumber: n,
        crop,
        plantedAt: plantedAt.toISOString(),
        wateredAt: new Date(tick - 60_000).toISOString(),
        pestClearedAt: new Date(tick).toISOString(),
        soilReady: true,
        state: { ...state, stage: isReady ? 'ready' : 'growing', progress: isReady ? 1 : 0.65, pest: false, thirsty: n === 4 || n === 11 },
      } as Plot;
    });
  }, [visitingNeighbor, plots, tick]);

  // Show next locked expandable slots right on the isometric grid (up to next full row + 1 row preview, capped at MAX_PLOTS)
  const lockedSlots = useMemo(() => {
    if (visitingNeighbor) return [];
    const currentCount = plots.length;
    if (currentCount >= MAX_PLOTS) return [];
    const occupied = new Set(plots.map((p) => p.plotNumber));
    const maxVisible = Math.min(MAX_PLOTS, Math.ceil((currentCount + 1) / COLS) * COLS + 6);
    const list: Array<{ plotNumber: number; isNext: boolean; cost: number }> = [];
    let foundNext = false;
    for (let n = 1; n <= maxVisible; n++) {
      if (occupied.has(n)) continue;
      if (!foundNext) {
        foundNext = true;
        list.push({ plotNumber: n, isNext: true, cost: plotExpansionCost(currentCount) });
      } else if (list.length < 6) {
        list.push({ plotNumber: n, isNext: false, cost: plotExpansionCost(currentCount + list.length) });
      }
    }
    return list;
  }, [visitingNeighbor, plots]);

  const chickenPen = pens.find((p) => p.animal === 'chicken') ?? null;
  const cowPen = pens.find((p) => p.animal === 'cow') ?? null;

  const focusedPlot = displayPlots.find((p) => p.id === (selectedPlotId ?? hoveredPlotId)) ?? null;
  const focusedPos = focusedPlot ? plotWorldPos(focusedPlot.plotNumber) : null;

  const fenceFilter =
    decor.fence === 'white'
      ? 'brightness(1.38) saturate(0.28) contrast(0.95)'
      : decor.fence === 'stone'
        ? 'grayscale(0.75) brightness(0.95) contrast(1.12)'
        : undefined;

  const canHelpNeighbor = visitingNeighbor ? !withinDay(visitingNeighbor.lastHelpAt, tick) : false;
  const canStealNeighbor = visitingNeighbor ? !withinDay(visitingNeighbor.lastStealAt, tick) : false;

  const themeClass =
    decor.theme === 'golden'
      ? styles.themeGolden
      : decor.theme === 'spring'
        ? styles.themeSpring
        : styles.themeSunny;

  return (
    <div
      ref={viewportRef}
      className={`${styles.viewport} ${themeClass} ${styles[`cursor_${selectedTool}`] ?? ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
    >
      <div className={styles.ambientSky} aria-hidden="true">
        <div className={styles.sunGlow} />
        <div className={styles.cloudA} />
        <div className={styles.cloudB} />
        <div className={styles.pollenA} />
        <div className={styles.pollenB} />
        <div className={styles.pollenC} />
      </div>

      {visitingNeighbor && (
        <div className={styles.neighborBanner} data-ui="true">
          <span className={styles.neighborDot} />
          <div>
            <b>Visitando: {visitingNeighbor.name}</b>
            <small>Nível {visitingNeighbor.level} · Use a luva ou toque nas opções</small>
          </div>
          <div className={styles.neighborBtns}>
            <button
              data-ui="true"
              disabled={!canHelpNeighbor || busy}
              className={styles.helpBtn}
              onClick={() => onNeighborAction(visitingNeighbor, 'help', { x: 590, y: 270 })}
            >
              {canHelpNeighbor ? '🤝 Ajudar' : 'Ajudado ✓'}
            </button>
            <button
              data-ui="true"
              disabled={!canStealNeighbor || busy}
              className={styles.stealBtn}
              onClick={() => onNeighborAction(visitingNeighbor, 'steal', { x: 630, y: 310 })}
            >
              {canStealNeighbor ? '🧤 Furtar 1' : 'Visitado ✓'}
            </button>
            <button data-ui="true" className={styles.backBtn} onClick={onExitNeighbor}>
              ← Minha Fazenda
            </button>
          </div>
        </div>
      )}

      <div
        className={styles.worldStage}
        style={{
          width: WORLD_W,
          height: WORLD_H,
          transform: `translate(-50%, -50%) translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
        }}
      >
        <div className={styles.lawnBase} aria-hidden="true">
          <div className={styles.lawnStripes} />
          <div className={styles.stonePath} />
          {decor.showPond && (
            <div className={styles.pond}>
              <i className={styles.pondShimmer} />
              <span className={styles.lilyPad} />
            </div>
          )}
          <div className={`${styles.bush} ${styles.bush1}`} />
          <div className={`${styles.bush} ${styles.bush2}`} />
          <div className={`${styles.bush} ${styles.bush3}`} />
          <div className={`${styles.bush} ${styles.bush4}`} />
          <div className={`${styles.bush} ${styles.bush5}`} />
          <span className={styles.butterfly1}>🦋</span>
          <span className={styles.butterfly2}>✨</span>
          {decor.showFlowers && (
            <div className={styles.wildflowers}>
              <i style={{ left: 310, top: 235, background: '#ffeb5e' }} />
              <i style={{ left: 330, top: 248, background: '#ff8da1' }} />
              <i style={{ left: 830, top: 205, background: '#ffffff' }} />
              <i style={{ left: 860, top: 222, background: '#ffeb5e' }} />
              <i style={{ left: 755, top: 610, background: '#ff8da1' }} />
              <i style={{ left: 265, top: 530, background: '#ffffff' }} />
              <i style={{ left: 288, top: 542, background: '#ffd94a' }} />
              <i style={{ left: 950, top: 470, background: '#ff8da1' }} />
            </div>
          )}
          {decor.showLanterns && (
            <>
              <span className={styles.lantern} style={{ left: 448, top: 250 }} />
              <span className={styles.lantern} style={{ left: 814, top: 348 }} />
              <span className={styles.lantern} style={{ left: 340, top: 472 }} />
            </>
          )}
        </div>

        {/* Back Fences */}
        <div className={styles.propsBack} style={{ filter: fenceFilter }}>
          <Sprite src={assetManifest.props.fence_v} className={styles.fence} style={{ left: 398, top: 210 }} />
          <Sprite src={assetManifest.props.fence_v} className={styles.fence} style={{ left: 474, top: 172 }} />
          <Sprite src={assetManifest.props.fence_v} className={styles.fence} style={{ left: 550, top: 134 }} />
          <Sprite src={assetManifest.props.fence_h} className={styles.fence} style={{ left: 672, top: 146 }} />
          <Sprite src={assetManifest.props.fence_h} className={styles.fence} style={{ left: 752, top: 186 }} />
          <Sprite src={assetManifest.props.fence_h} className={styles.fence} style={{ left: 832, top: 226 }} />
        </div>

        {/* Cozy Farmhouse */}
        <button
          type="button"
          className={styles.houseButton}
          style={{ left: 598, top: 54 }}
          onClick={() => {
            if (!dragRef.current.moved && !visitingNeighbor) onOpenWarehouse();
          }}
          aria-label="Abrir Depósito"
          title="Abrir Depósito"
        >
          <Sprite src={assetManifest.props.house} className={styles.houseSprite} />
          {!visitingNeighbor && <span className={styles.propTag}>Depósito</span>}
        </button>

        {/* Farm Sign (positioned clearly away from pond & plots) */}
        {decor.showSign && (
          <button
            type="button"
            className={styles.signButton}
            style={{ left: 368, top: 256 }}
            onClick={() => {
              if (!dragRef.current.moved && !visitingNeighbor) onOpenShop();
            }}
            aria-label="Lojinha do Campo"
            title="Lojinha do Campo"
          >
            <Sprite src={assetManifest.props.sign} className={styles.signSprite} />
          </button>
        )}

        {/* Supply / Storage Chest */}
        {decor.showChest && (
          <button
            type="button"
            className={styles.chestButton}
            style={{ left: 814, top: 256 }}
            onClick={() => {
              if (!dragRef.current.moved && !visitingNeighbor) onOpenWarehouse();
            }}
            aria-label="Baú do Depósito"
            title="Baú do Depósito"
          >
            <Sprite src={assetManifest.props.chest} className={styles.chestSprite} />
          </button>
        )}

        {/* Unlocked 2:1 Isometric Plots */}
        <div className={styles.plotLayer}>
          {displayPlots.map((plot) => {
            const { x, y, row, col } = plotWorldPos(plot.plotNumber);
            const groundKey = groundKeyForPlot(plot);
            const crop = plot.crop ? crops[plot.crop as CropKey] : null;
            const stageSprite = crop ? cropSpritePath(crop.key, cropStageKey(plot.state.stage, plot.state.progress)) : null;
            const isSelected = selectedPlotId === plot.id;
            const isHovered = hoveredPlotId === plot.id;
            const isAlt = (row + col) % 2 === 1;
            const isReady = plot.state.stage === 'ready' && !plot.state.pest;
            const isWilted = plot.state.stage === 'wilted';

            return (
              <div
                key={plot.id}
                role="button"
                tabIndex={0}
                aria-label={`Parcela ${plot.plotNumber}${crop ? `, ${crop.name}` : ''}`}
                className={`${styles.tile} ${isAlt ? styles.tileAlt : ''} ${isSelected ? styles.tileSelected : ''} ${isHovered ? styles.tileHover : ''} ${isReady ? styles.tileReady : ''}`}
                style={{
                  left: x - TILE_W / 2 - 7,
                  top: y - TILE_H / 2 - 12,
                  width: TILE_W + 14,
                  height: TILE_H + 34,
                  zIndex: 10 + row + col,
                }}
                onMouseEnter={() => setHoveredPlotId(plot.id)}
                onMouseLeave={() => setHoveredPlotId((prev) => (prev === plot.id ? null : prev))}
                onClick={() => {
                  if (dragRef.current.moved) return;
                  if (visitingNeighbor) {
                    if (selectedTool === 'glove' || isReady) {
                      onNeighborAction(visitingNeighbor, canHelpNeighbor ? 'help' : 'steal', { x, y });
                    }
                    return;
                  }
                  onSelectPlot(plot, { x, y });
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (!visitingNeighbor) onSelectPlot(plot, { x, y });
                  }
                }}
              >
                <Sprite
                  src={assetManifest.ground[groundKey]}
                  fallbackKey={groundKey === 'cover_green' ? 'field' : 'soil'}
                  className={styles.groundSprite}
                />

                {(isSelected || isHovered) && <div className={styles.diamondOutline} />}

                {!crop && !plot.state.needsHoe && (
                  <span className={styles.emptyPlotHint} aria-hidden="true">
                    {selectedTool === 'bag' ? '+' : ''}
                  </span>
                )}

                {crop && stageSprite && (
                  <div
                    className={`${styles.cropWrap} ${isReady ? styles.cropReady : ''} ${isWilted ? styles.cropWilted : ''} ${plot.state.stage === 'growing' ? styles.cropGrowing : ''}`}
                    style={{ animationDelay: `${(plot.plotNumber % 5) * 0.35}s` }}
                  >
                    <Sprite src={stageSprite} fallbackKey={crop.icon} className={styles.cropSprite} />
                  </div>
                )}

                <div className={styles.tileBadges}>
                  {isReady && (
                    <span className={styles.badgeReady} title="Pronta para colher!">
                      ★
                    </span>
                  )}
                  {plot.crop && plot.state.thirsty && !isWilted && (
                    <span className={styles.badgeWater} title="Precisa de água">
                      💧
                    </span>
                  )}
                  {plot.crop && plot.state.pest && (
                    <span className={styles.badgePest} title="Com pragas!">
                      🐛
                    </span>
                  )}
                  {!plot.crop && plot.state.needsHoe && (
                    <span className={styles.badgeWeed} title="Limpar com enxada">
                      🌿
                    </span>
                  )}
                </div>

                {plot.crop && plot.state.stage === 'growing' && (
                  <span className={styles.microBar}>
                    <i style={{ width: `${Math.max(8, plot.state.progress * 100)}%` }} />
                  </span>
                )}
              </div>
            );
          })}

          {/* Locked Expansion Slots right on the Isometric Grid */}
          {lockedSlots.map((slot) => {
            const { x, y, row, col } = plotWorldPos(slot.plotNumber);
            const affordable = slot.isNext && coins >= slot.cost;
            return (
              <button
                key={`locked-${slot.plotNumber}`}
                type="button"
                data-ui={slot.isNext ? 'true' : undefined}
                aria-label={
                  slot.isNext
                    ? `Comprar espaço ${slot.plotNumber} por ${slot.cost} moedas`
                    : `Espaço bloqueado ${slot.plotNumber}`
                }
                className={`${styles.lockedTile} ${slot.isNext ? styles.lockedNext : ''} ${affordable ? styles.lockedAffordable : ''}`}
                style={{
                  left: x - TILE_W / 2,
                  top: y - TILE_H / 2 + 8,
                  width: TILE_W,
                  height: TILE_H,
                  zIndex: 9 + row + col,
                }}
                disabled={!slot.isNext || busy}
                onClick={() => {
                  if (dragRef.current.moved || !slot.isNext) return;
                  onExpandFarm({ x, y });
                }}
              >
                <span className={styles.lockedDiamond} />
                {slot.isNext ? (
                  <span className={styles.buySlotBadge}>
                    <span>＋</span>
                    <b>{slot.cost}</b>
                  </span>
                ) : (
                  <span className={styles.lockedIcon}>🔒</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Animal Pasture Zone */}
        <div className={styles.pastureZone}>
          <div className={styles.pastureGround} />
          <div style={{ filter: fenceFilter }}>
            <Sprite src={assetManifest.props.fence_h} className={styles.pastureFence} style={{ left: 840, top: 472 }} />
            <Sprite src={assetManifest.props.fence_v} className={styles.pastureFence} style={{ left: 960, top: 458 }} />
          </div>

          <button
            type="button"
            className={`${styles.animalUnit} ${chickenPen?.productReady ? styles.animalReady : ''} ${!chickenPen || !chickenPen.count ? styles.animalEmpty : ''}`}
            style={{ left: 848, top: 374 }}
            disabled={busy}
            onClick={() => {
              if (dragRef.current.moved) return;
              if (visitingNeighbor) {
                onNeighborAction(visitingNeighbor, canStealNeighbor ? 'steal' : 'help', { x: 910, y: 410 });
                return;
              }
              if (chickenPen && chickenPen.count > 0) onCollectPen(chickenPen, { x: 910, y: 420 });
              else onOpenShop();
            }}
            aria-label="Galinheiro"
          >
            {chickenPen && chickenPen.count > 0 ? (
              <>
                <Sprite src={assetManifest.animals.galinha.prop_nest} className={styles.propNest} />
                <Sprite
                  src={animalSpritePath('chicken', chickenPen.productReady ? 'ready' : 'idle')}
                  fallbackKey="chicken"
                  className={styles.chickenSprite}
                />
                {chickenPen.count > 1 && (
                  <Sprite src={animalSpritePath('chicken', 'idle')} fallbackKey="chicken" className={styles.chickenExtra} />
                )}
                <Sprite src={assetManifest.animals.galinha.prop_bucket} className={styles.bucketProp} />
                <span className={styles.animalBadge}>
                  {chickenPen.productReady
                    ? `🥚 ${chickenPen.productReady} pront${chickenPen.productReady === 1 ? 'o' : 'os'}!`
                    : `Galinha${chickenPen.count > 1 ? ` ×${chickenPen.count}` : ''}`}
                </span>
              </>
            ) : (
              <>
                <Sprite src={assetManifest.animals.galinha.prop_nest} className={styles.nestEmpty} />
                <span className={styles.animalAdoptBadge}>＋ Galinha (90)</span>
              </>
            )}
          </button>

          <button
            type="button"
            className={`${styles.animalUnit} ${cowPen?.productReady ? styles.animalReady : ''} ${!cowPen || !cowPen.count ? styles.animalEmpty : ''}`}
            style={{ left: 914, top: 288 }}
            disabled={busy}
            onClick={() => {
              if (dragRef.current.moved) return;
              if (visitingNeighbor) {
                onNeighborAction(visitingNeighbor, canHelpNeighbor ? 'help' : 'steal', { x: 970, y: 340 });
                return;
              }
              if (cowPen && cowPen.count > 0) onCollectPen(cowPen, { x: 970, y: 340 });
              else onOpenShop();
            }}
            aria-label="Cercado da Vaca"
          >
            {cowPen && cowPen.count > 0 ? (
              <>
                <Sprite src={assetManifest.animals.vaca.prop_nest} className={styles.propHay} />
                <Sprite
                  src={animalSpritePath('cow', cowPen.productReady ? 'ready' : 'idle')}
                  fallbackKey="cow"
                  className={styles.cowSprite}
                />
                <Sprite src={assetManifest.animals.vaca.prop_bucket} className={styles.milkBucketProp} />
                <span className={styles.animalBadge}>
                  {cowPen.productReady
                    ? `🥛 ${cowPen.productReady} pront${cowPen.productReady === 1 ? 'o' : 'os'}!`
                    : `Vaca${cowPen.count > 1 ? ` ×${cowPen.count}` : ''}`}
                </span>
              </>
            ) : (
              <>
                <Sprite src={assetManifest.animals.vaca.prop_bucket} className={styles.milkBucketEmpty} />
                <span className={styles.animalAdoptBadge}>＋ Vaca (220)</span>
              </>
            )}
          </button>
        </div>

        {/* Tooltip above selected/hovered plot */}
        {focusedPlot && focusedPos && !visitingNeighbor && (
          <div data-ui="true" className={styles.plotTooltip} style={{ left: focusedPos.x, top: focusedPos.y - 78 }}>
            <div className={styles.tooltipHead}>
              <b>
                #{String(focusedPlot.plotNumber).padStart(2, '0')} ·{' '}
                {focusedPlot.crop
                  ? crops[focusedPlot.crop as CropKey]?.name
                  : focusedPlot.state.needsHoe
                    ? 'Solo com mato'
                    : 'Terra pronta'}
              </b>
              {focusedPlot.crop && (
                <span className={focusedPlot.state.stage === 'ready' ? styles.ttReady : styles.ttTime}>
                  {focusedPlot.state.stage === 'wilted'
                    ? 'Murcha'
                    : focusedPlot.state.stage === 'ready'
                      ? 'Pronta!'
                      : prettyTime(focusedPlot.state.remainingMs)}
                </span>
              )}
            </div>

            {focusedPlot.crop && (
              <div className={styles.tooltipBar}>
                <i style={{ width: `${Math.max(4, focusedPlot.state.progress * 100)}%` }} />
              </div>
            )}

            <div className={styles.tooltipStatus}>
              {focusedPlot.crop ? (
                <>
                  {focusedPlot.state.thirsty && <span>💧 Sede</span>}
                  {focusedPlot.state.pest && <span>🐛 Praga</span>}
                  {focusedPlot.state.stage === 'ready' && !focusedPlot.state.pest && <span>✨ Colher</span>}
                  {!focusedPlot.state.thirsty && !focusedPlot.state.pest && focusedPlot.state.stage === 'growing' && (
                    <span>🌿 Saudável</span>
                  )}
                </>
              ) : focusedPlot.state.needsHoe ? (
                <span>Passe a enxada ou removedor</span>
              ) : (
                <span>Plantar {crops[selectedCrop].name}</span>
              )}
            </div>

            {selectedPlotId === focusedPlot.id && (
              <div className={styles.tooltipActions}>
                {focusedPlot.crop && focusedPlot.state.stage === 'ready' && !focusedPlot.state.pest && (
                  <button data-ui="true" onClick={() => onQuickAction('harvest', focusedPlot, focusedPos)}>
                    Colher
                  </button>
                )}
                {focusedPlot.crop && focusedPlot.state.pest && (
                  <button data-ui="true" onClick={() => onQuickAction('pest', focusedPlot, focusedPos)}>
                    Aplicar spray
                  </button>
                )}
                {focusedPlot.crop && focusedPlot.state.thirsty && focusedPlot.state.stage !== 'wilted' && (
                  <button data-ui="true" onClick={() => onQuickAction('water', focusedPlot, focusedPos)}>
                    Regar
                  </button>
                )}
                {((focusedPlot.crop && focusedPlot.state.stage === 'wilted') || (!focusedPlot.crop && focusedPlot.state.needsHoe)) && (
                  <button data-ui="true" onClick={() => onQuickAction('hoe', focusedPlot, focusedPos)}>
                    Limpar
                  </button>
                )}
                {!focusedPlot.crop && !focusedPlot.state.needsHoe && (
                  <button data-ui="true" onClick={() => onQuickAction('plant', focusedPlot, focusedPos)}>
                    Plantar {crops[selectedCrop].name}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* FX Layer */}
        <div className={styles.fxLayer} aria-hidden="true">
          {fxList.map((fx) => (
            <div key={fx.id} className={`${styles.fxItem} ${styles[`fx_${fx.kind}`]}`} style={{ left: fx.x, top: fx.y }}>
              {fx.kind === 'water' && <div className={styles.fxDroplets}><i /><i /><i /><i /><i /></div>}
              {fx.kind === 'dirt' && <div className={styles.fxPuff}><i /><i /><i /><i /></div>}
              {fx.kind === 'plant' && <div className={styles.fxSeeds}><i /><i /><i /></div>}
              {fx.kind === 'pest' && <div className={styles.fxSpray}><i /><i /><i /><i /></div>}
              {fx.kind === 'harvest' && <div className={styles.fxSparkles}><span>✦</span><span>★</span><span>✦</span><span>★</span></div>}
              {fx.kind === 'heart' && <span className={styles.fxHeart}>💚</span>}
              {fx.kind === 'coin' && <span className={styles.fxCoin}>🪙</span>}
              {fx.label && <strong className={styles.fxLabel}>{fx.label}</strong>}
              {fx.subLabel && <small className={styles.fxSub}>{fx.subLabel}</small>}
            </div>
          ))}
        </div>
      </div>

      <div className={styles.camControls} data-ui="true">
        <button data-ui="true" onClick={() => setCamera((p) => ({ ...p, zoom: clampZoom(p.zoom + 0.16) }))} aria-label="Aproximar">＋</button>
        <button data-ui="true" onClick={() => setCamera((p) => ({ ...p, zoom: clampZoom(p.zoom - 0.16) }))} aria-label="Afastar">－</button>
        <button data-ui="true" onClick={fitCamera} aria-label="Centralizar fazenda" title="Centralizar">⌖</button>
      </div>
    </div>
  );
}

export { cropFolderMap, animals };
