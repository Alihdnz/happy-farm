'use client';

import { useState } from 'react';
import { animalSpritePath, assetManifest, cropSpritePath } from '@/game/assets';
import { animals, crops, formatGrowDuration, MAX_PLOTS, plotExpansionCost, shopItems, type CropKey, type ShopItemKey } from '@/game/catalog';
import {
  claimedToday,
  itemNames,
  withinDay,
  type AppNotification,
  type DecorConfig,
  type DecorTheme,
  type FarmSnapshot,
  type FenceStyle,
  type ModalId,
  type Neighbor,
} from '@/game/types';
import { Sprite } from './Sprite';
import styles from './Modals.module.scss';

type ShopTab = 'veggie' | 'fruit' | 'flower' | 'tool' | 'animal';

type FarmModalsProps = {
  modal: ModalId;
  farm: FarmSnapshot;
  neighbors: Neighbor[];
  decor: DecorConfig;
  notifications: AppNotification[];
  notifPermission: 'default' | 'granted' | 'denied' | 'unsupported';
  busy: boolean;
  tick: number;
  onClose: () => void;
  onBuy: (itemKey: ShopItemKey, quantity: number) => void;
  onExpand: () => void;
  onSell: (itemKey?: string, quantity?: number) => void;
  onClaimDaily: () => void;
  onClaimMission: () => void;
  onVisitNeighbor: (neighbor: Neighbor) => void;
  onNeighborAction: (neighbor: Neighbor, action: 'help' | 'steal') => void;
  onUpdateDecor: (next: DecorConfig) => void;
  onRequestNotifPermission: () => void;
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  onFocusReadyPlot: (plotId: string) => void;
};

function spriteForKey(itemKey: string): string {
  const clean = itemKey.replace(/^seed_/, '');
  if (clean in crops) return cropSpritePath(clean as CropKey, 'ready');
  if (itemKey === 'egg') return assetManifest.animals.galinha.prop_nest;
  if (itemKey === 'milk') return assetManifest.animals.vaca.prop_bucket;
  if (itemKey === 'pesticide') return assetManifest.tools.pesticide;
  if (itemKey === 'chicken') return animalSpritePath('chicken', 'idle');
  if (itemKey === 'cow') return animalSpritePath('cow', 'idle');
  return assetManifest.hud.warehouse;
}

function unitPriceFor(itemKey: string): number {
  const c = crops[itemKey as CropKey];
  if (c) return c.sellPrice;
  const a = Object.values(animals).find((entry) => entry.product === itemKey);
  return a?.sellPrice ?? 0;
}

export function FarmModals({
  modal,
  farm,
  neighbors,
  decor,
  notifications,
  notifPermission,
  busy,
  tick,
  onClose,
  onBuy,
  onExpand,
  onSell,
  onClaimDaily,
  onClaimMission,
  onVisitNeighbor,
  onNeighborAction,
  onUpdateDecor,
  onRequestNotifPermission,
  onMarkAllRead,
  onClearNotifications,
  onFocusReadyPlot,
}: FarmModalsProps) {
  const [shopTab, setShopTab] = useState<ShopTab>('veggie');
  const [qty, setQty] = useState<number>(1);

  if (!modal) return null;

  const sellableItems = farm.inventory.filter((item) => unitPriceFor(item.itemKey) > 0 && item.quantity > 0);
  const totalSellValue = sellableItems.reduce((sum, item) => sum + unitPriceFor(item.itemKey) * item.quantity, 0);
  const dailyDone = claimedToday(farm.user.dailyClaimAt, tick);
  const currentPlots = farm.plots.length;
  const nextExpandCost = currentPlots < MAX_PLOTS ? plotExpansionCost(currentPlots) : null;
  const readyPlots = farm.plots.filter((p) => p.state.stage === 'ready' && !p.state.pest);
  const readyPens = farm.pens.filter((p) => p.productReady > 0);

  return (
    <div
      className={styles.scrim}
      role="dialog"
      aria-modal="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={styles.card}>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Fechar">
          ×
        </button>

        {/* LOJA */}
        {modal === 'shop' && (
          <>
            <div className={styles.header}>
              <Sprite src={assetManifest.hud.shop} className={styles.headerIcon} />
              <div>
                <span className={styles.kicker}>LOJINHA DO CAMPO</span>
                <h2>Hortaliças, frutas, flores e animais</h2>
              </div>
            </div>

            <div className={styles.balanceBar}>
              <span>Saldo em ouro</span>
              <strong>
                <Sprite src={assetManifest.hud.coin} className={styles.miniCoin} />
                {farm.user.coins.toLocaleString('pt-BR')}
              </strong>
            </div>

            {/* Expand Farm Card inside Shop */}
            <div className={styles.expandCard}>
              <div>
                <b>🌱 Ampliar Fazenda ({currentPlots}/{MAX_PLOTS})</b>
                <small>
                  {nextExpandCost !== null
                    ? `Desbloqueie mais 1 quadrado de terra (+12 XP)`
                    : 'Você já desbloqueou todos os espaços!'}
                </small>
              </div>
              {nextExpandCost !== null && (
                <button
                  type="button"
                  className={styles.buyBtn}
                  disabled={busy || farm.user.coins < nextExpandCost}
                  onClick={onExpand}
                >
                  <Sprite src={assetManifest.hud.coin} className={styles.btnCoin} />
                  {nextExpandCost}
                </button>
              )}
            </div>

            <div className={styles.tabs}>
              {(
                [
                  ['veggie', 'Hortas'],
                  ['fruit', 'Frutas'],
                  ['flower', 'Flores'],
                  ['tool', 'Itens'],
                  ['animal', 'Animais'],
                ] as Array<[ShopTab, string]>
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  className={shopTab === tab ? styles.tabActive : ''}
                  onClick={() => {
                    setShopTab(tab);
                    if (tab === 'animal') setQty(1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {shopTab !== 'animal' && (
              <div className={styles.qtyRow}>
                <span>Quantidade:</span>
                {[1, 5, 10].map((n) => (
                  <button key={n} type="button" className={qty === n ? styles.qtyActive : ''} onClick={() => setQty(n)}>
                    ×{n}
                  </button>
                ))}
              </div>
            )}

            <div className={styles.list}>
              {(Object.entries(shopItems) as Array<[ShopItemKey, (typeof shopItems)[ShopItemKey]]>)
                .filter(([, item]) => {
                  if (shopTab === 'tool' || shopTab === 'animal') return item.category === shopTab;
                  if ('crop' in item) return crops[item.crop].kind === shopTab;
                  return false;
                })
                .map(([key, item]) => {
                  const buyQty = item.category === 'animal' ? 1 : qty;
                  const total = item.price * buyQty;
                  const meta =
                    'crop' in item
                      ? `${formatGrowDuration(crops[item.crop].growMs)} · Colhe ${crops[item.crop].yield} (${crops[item.crop].sellPrice} ouro/un)`
                      : 'animal' in item
                        ? `Produz ${animals[item.animal].productName} a cada ${formatGrowDuration(animals[item.animal].productionMs)}`
                        : 'Remove pragas e minhocas';
                  return (
                    <article key={key} className={styles.row}>
                      <Sprite src={spriteForKey(key)} className={styles.rowIcon} />
                      <div className={styles.rowInfo}>
                        <b>{item.name}</b>
                        <small>{meta}</small>
                      </div>
                      <button
                        type="button"
                        className={styles.buyBtn}
                        disabled={busy || farm.user.coins < total}
                        onClick={() => onBuy(key, buyQty)}
                      >
                        <Sprite src={assetManifest.hud.coin} className={styles.btnCoin} />
                        {total}
                      </button>
                    </article>
                  );
                })}
            </div>
          </>
        )}

        {/* DEPÓSITO */}
        {modal === 'warehouse' && (
          <>
            <div className={styles.header}>
              <Sprite src={assetManifest.hud.warehouse} className={styles.headerIcon} />
              <div>
                <span className={styles.kicker}>DEPÓSITO &amp; VENDA</span>
                <h2>Sua colheita guardada</h2>
              </div>
            </div>

            {sellableItems.length === 0 ? (
              <div className={styles.emptyBox}>
                <Sprite src={assetManifest.crops.milho.ready} className={styles.emptySprite} />
                <p>Seu depósito está vazio no momento. Colha plantas ou colete ovos e leite para vender!</p>
              </div>
            ) : (
              <>
                <div className={styles.list}>
                  {sellableItems.map((item) => {
                    const price = unitPriceFor(item.itemKey);
                    const total = price * item.quantity;
                    return (
                      <article key={item.itemKey} className={styles.row}>
                        <Sprite src={spriteForKey(item.itemKey)} className={styles.rowIcon} />
                        <div className={styles.rowInfo}>
                          <b>
                            {itemNames[item.itemKey] || item.itemKey} <em>×{item.quantity}</em>
                          </b>
                          <small>{price} ouro/un · Total {total}</small>
                        </div>
                        <button
                          type="button"
                          className={styles.sellItemBtn}
                          disabled={busy}
                          onClick={() => onSell(item.itemKey, item.quantity)}
                        >
                          Vender +{total}
                        </button>
                      </article>
                    );
                  })}
                </div>

                <div className={styles.totalBar}>
                  <span>Valor total em lote</span>
                  <strong>
                    <Sprite src={assetManifest.hud.coin} className={styles.miniCoin} />
                    {totalSellValue.toLocaleString('pt-BR')}
                  </strong>
                </div>
                <button
                  type="button"
                  className={styles.primaryCta}
                  disabled={busy || totalSellValue <= 0}
                  onClick={() => onSell()}
                >
                  Vender tudo no depósito (+{totalSellValue} ouro)
                </button>
              </>
            )}
          </>
        )}

        {/* NOTIFICAÇÕES */}
        {modal === 'notifications' && (
          <>
            <div className={styles.header}>
              <span className={styles.ninaBig}>🔔</span>
              <div>
                <span className={styles.kicker}>AVISOS DA COLHEITA</span>
                <h2>Central de notificações</h2>
              </div>
            </div>

            <div className={styles.notifPermCard}>
              <div>
                <b>Alertas no navegador / Android</b>
                <small>
                  {notifPermission === 'granted'
                    ? 'Ativado! Você será avisado quando algo estiver pronto.'
                    : notifPermission === 'denied'
                      ? 'Bloqueado nas configurações do navegador.'
                      : notifPermission === 'unsupported'
                        ? 'Alertas em tempo real ativos dentro do app.'
                        : 'Receba aviso mesmo quando mudar de aba.'}
                </small>
              </div>
              {notifPermission === 'default' && (
                <button type="button" onClick={onRequestNotifPermission}>
                  Ativar
                </button>
              )}
            </div>

            {(readyPlots.length > 0 || readyPens.length > 0) && (
              <div className={styles.readySummary}>
                <b>Pronto para colher agora ({readyPlots.length + readyPens.length}):</b>
                <div className={styles.readyChips}>
                  {readyPlots.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onFocusReadyPlot(p.id);
                        onClose();
                      }}
                    >
                      #{p.plotNumber} {p.crop ? crops[p.crop as CropKey]?.name : ''}
                    </button>
                  ))}
                  {readyPens.map((pen) => {
                    const spec = animals[pen.animal as keyof typeof animals];
                    return (
                      <span key={pen.id} className={styles.readyAnimalChip}>
                        {spec?.productName}: {pen.productReady}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className={styles.notifBar}>
              <button type="button" onClick={onMarkAllRead}>Marcar lidas</button>
              <button type="button" onClick={onClearNotifications}>Limpar histórico</button>
            </div>

            {notifications.length === 0 ? (
              <div className={styles.emptyBox}>
                <p>Sem alertas no histórico ainda. Assim que suas plantas terminarem de crescer, aparecerão aqui!</p>
              </div>
            ) : (
              <div className={styles.list}>
                {notifications.map((n) => (
                  <article key={n.id} className={`${styles.notifRow} ${n.read ? '' : styles.notifUnread}`}>
                    <span className={styles.notifEmoji}>
                      {n.kind === 'harvest' ? '🌾' : n.kind === 'animal' ? '🥚' : n.kind === 'water' ? '💧' : n.kind === 'pest' ? '🐛' : n.kind === 'expand' ? '📐' : '🐥'}
                    </span>
                    <div className={styles.rowInfo}>
                      <b>{n.title}</b>
                      <small>{n.body}</small>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* VIZINHOS */}
        {modal === 'neighbors' && (
          <>
            <div className={styles.header}>
              <Sprite src={assetManifest.hud.neighbors} className={styles.headerIcon} />
              <div>
                <span className={styles.kicker}>COMUNIDADE</span>
                <h2>Vizinhos da região</h2>
              </div>
            </div>
            <p className={styles.sub}>
              Visite o sítio do vizinho para usar a luva ao vivo, ajudar (XP + popularidade) ou pegar 1 produto.
            </p>
            <div className={styles.list}>
              {neighbors.map((neighbor) => {
                const helped = withinDay(neighbor.lastHelpAt, tick);
                const stolen = withinDay(neighbor.lastStealAt, tick);
                return (
                  <article key={neighbor.id} className={styles.neighborCard}>
                    <div className={styles.neighborHead}>
                      <Sprite src={assetManifest.props.house} className={styles.rowIcon} />
                      <div className={styles.rowInfo}>
                        <b>{neighbor.name}</b>
                        <small>Fazenda vizinha · Nível {neighbor.level}</small>
                      </div>
                      <button
                        type="button"
                        className={styles.visitBtn}
                        onClick={() => {
                          onVisitNeighbor(neighbor);
                          onClose();
                        }}
                      >
                        Visitar
                      </button>
                    </div>
                    <div className={styles.neighborActions}>
                      <button
                        type="button"
                        className={styles.helpBtn}
                        disabled={busy || helped}
                        onClick={() => onNeighborAction(neighbor, 'help')}
                      >
                        {helped ? 'Ajudado hoje ✓' : '🤝 Ajudar (+XP / +Pop)'}
                      </button>
                      <button
                        type="button"
                        className={styles.stealBtn}
                        disabled={busy || stolen}
                        onClick={() => onNeighborAction(neighbor, 'steal')}
                      >
                        {stolen ? 'Colhido hoje ✓' : '🧤 Furtar 1 produto'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {/* DECORAÇÃO */}
        {modal === 'decor' && (
          <>
            <div className={styles.header}>
              <Sprite src={assetManifest.hud.decor} className={styles.headerIcon} />
              <div>
                <span className={styles.kicker}>VISUAL DA FAZENDA</span>
                <h2>Decoração gratuita</h2>
              </div>
            </div>
            <p className={styles.sub}>Personalize o estilo do gramado, cercas e enfeites. Tudo grátis!</p>

            <div className={styles.decorSection}>
              <b>Clima do gramado</b>
              <div className={styles.choiceGrid}>
                {(
                  [
                    ['sunny', 'Sol Vivo'],
                    ['spring', 'Primavera'],
                    ['golden', 'Fim de Tarde'],
                  ] as Array<[DecorTheme, string]>
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={decor.theme === value ? styles.choiceActive : ''}
                    onClick={() => onUpdateDecor({ ...decor, theme: value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.decorSection}>
              <b>Estilo das cercas</b>
              <div className={styles.choiceGrid}>
                {(
                  [
                    ['wood', 'Madeira'],
                    ['white', 'Branca'],
                    ['stone', 'Pedra'],
                  ] as Array<[FenceStyle, string]>
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={decor.fence === value ? styles.choiceActive : ''}
                    onClick={() => onUpdateDecor({ ...decor, fence: value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.toggleGrid}>
              {(
                [
                  ['showSign', 'Placa de entrada'],
                  ['showChest', 'Baú de suprimentos'],
                  ['showFlowers', 'Flores silvestres'],
                  ['showPond', 'Lago cristalino'],
                  ['showLanterns', 'Lanternas mágicas'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className={styles.toggleItem}>
                  <input
                    type="checkbox"
                    checked={decor[field]}
                    onChange={(e) => onUpdateDecor({ ...decor, [field]: e.target.checked })}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </>
        )}

        {/* ASSISTENTE NINA */}
        {modal === 'assistant' && (
          <>
            <div className={styles.header}>
              <span className={styles.ninaBig}>🐥</span>
              <div>
                <span className={styles.kicker}>ASSISTENTE NINA</span>
                <h2>Diário da fazenda</h2>
              </div>
            </div>

            <div className={styles.rewardCard}>
              <div>
                <b>🎁 Bônus diário</b>
                <small>+100 moedas de ouro e +10 XP</small>
              </div>
              <button type="button" disabled={busy || dailyDone} onClick={onClaimDaily}>
                {dailyDone ? 'Recebido ✓' : 'Resgatar'}
              </button>
            </div>

            <div className={styles.rewardCard}>
              <div>
                <b>🌼 Missão: Colha 3 parcelas hoje</b>
                <small>
                  Progresso: {Math.min(3, farm.missionProgress.harvests)} / 3 · +75 ouro + 20 XP
                </small>
                <div className={styles.missionBar}>
                  <i style={{ width: `${Math.min(100, (farm.missionProgress.harvests / 3) * 100)}%` }} />
                </div>
              </div>
              <button
                type="button"
                disabled={busy || farm.missionProgress.claimed || farm.missionProgress.harvests < 3}
                onClick={onClaimMission}
              >
                {farm.missionProgress.claimed ? 'Feita ✓' : 'Resgatar'}
              </button>
            </div>

            <div className={styles.tipsBox}>
              <p><b>Início do zero:</b> Plante suas sementes de milho, colha e venda no depósito para ganhar ouro.</p>
              <p><b>Ampliar fazenda:</b> Toque nos quadrados bloqueados com <b>+ouro</b> ou use a Loja para crescer até 48 parcelas!</p>
              <p><b>Frutas e Flores:</b> Culturas mais caras demoram mais para crescer, mas rendem muito ouro e XP.</p>
              <p><b>Notificações:</b> Ative o sininho 🔔 para ser avisado assim que algo estiver pronto para colher.</p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
