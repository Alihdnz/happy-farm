'use client';

import { assetManifest } from '@/game/assets';
import type { FarmSnapshot, LogEntry, ModalId } from '@/game/types';
import { Sprite } from './Sprite';
import styles from './Hud.module.scss';

type TopHudProps = {
  farm: FarmSnapshot;
  mode: 'cloud' | 'guest';
  latestLog: LogEntry | null;
  readyCount: number;
  productCount: number;
  unreadNotifications: number;
  visitingNeighborName: string | null;
  canInstall: boolean;
  onInstall: () => void;
  onOpenModal: (modal: ModalId) => void;
  onMyFarm: () => void;
  onLogout: () => void;
};

export function TopHud({
  farm,
  mode,
  latestLog,
  readyCount,
  productCount,
  unreadNotifications,
  visitingNeighborName,
  canInstall,
  onInstall,
  onOpenModal,
  onMyFarm,
  onLogout,
}: TopHudProps) {
  const xpIntoLevel = farm.user.xp % 50;
  const xpPct = Math.max(6, Math.min(100, (xpIntoLevel / 50) * 100));

  return (
    <header className={styles.topHud}>
      {/* LEFT: Gold coins, XP/Level, Popularity + short assistant log */}
      <div className={styles.leftCluster}>
        <div className={styles.statRow}>
          <div className={styles.coinPill} title="Moedas de ouro">
            <Sprite src={assetManifest.hud.coin} className={styles.hudIconSm} />
            <b>{farm.user.coins.toLocaleString('pt-BR')}</b>
          </div>

          <div className={styles.xpPill} title={`Experiência: ${farm.user.xp} XP`}>
            <Sprite src={assetManifest.hud.xp} className={styles.hudIconSm} />
            <div className={styles.xpInfo}>
              <span>Nv. {farm.user.level}</span>
              <i>
                <em style={{ width: `${xpPct}%` }} />
              </i>
            </div>
          </div>

          <div className={styles.popPill} title="Popularidade com vizinhos">
            <Sprite src={assetManifest.hud.popularity} className={styles.hudIconSm} />
            <b>{farm.user.popularity}</b>
          </div>

          <button
            type="button"
            className={`${styles.bellBtn} ${unreadNotifications > 0 ? styles.bellActive : ''}`}
            onClick={() => onOpenModal('notifications')}
            title="Notificações da colheita"
            aria-label="Notificações"
          >
            🔔
            {unreadNotifications > 0 && <em className={styles.bellBadge}>{unreadNotifications > 9 ? '9+' : unreadNotifications}</em>}
          </button>
        </div>

        <button
          type="button"
          className={`${styles.logChip} ${latestLog ? styles[`log_${latestLog.tone}`] : ''}`}
          onClick={() => onOpenModal('assistant')}
          title="Abrir dicas da Nina, bônus diário e missão"
        >
          <span className={styles.ninaAvatar}>🐥</span>
          <span className={styles.logText}>
            {latestLog
              ? latestLog.text
              : readyCount > 0
                ? `${readyCount} pronto(s) para colher!`
                : 'Nina: Plante e venda para ampliar sua fazenda!'}
          </span>
        </button>
      </div>

      {/* RIGHT: Shop, Warehouse, Decor, Neighbors, My Farm + Install/Logout */}
      <nav className={styles.rightCluster} aria-label="Atalhos da fazenda">
        <button type="button" className={styles.hudBtn} onClick={() => onOpenModal('shop')} title="Loja">
          <Sprite src={assetManifest.hud.shop} className={styles.hudBtnIcon} />
          <small>Loja</small>
        </button>

        <button type="button" className={styles.hudBtn} onClick={() => onOpenModal('warehouse')} title="Depósito">
          <Sprite src={assetManifest.hud.warehouse} className={styles.hudBtnIcon} />
          {productCount > 0 && <em className={styles.hudBadge}>{productCount}</em>}
          <small>Depósito</small>
        </button>

        <button type="button" className={styles.hudBtn} onClick={() => onOpenModal('decor')} title="Decoração">
          <Sprite src={assetManifest.hud.decor} className={styles.hudBtnIcon} />
          <small>Decoração</small>
        </button>

        <button type="button" className={styles.hudBtn} onClick={() => onOpenModal('neighbors')} title="Vizinhos">
          <Sprite src={assetManifest.hud.neighbors} className={styles.hudBtnIcon} />
          <small>Vizinhos</small>
        </button>

        <button
          type="button"
          className={`${styles.hudBtn} ${visitingNeighborName ? styles.hudBtnPulse : ''}`}
          onClick={onMyFarm}
          title="Minha Fazenda"
        >
          <Sprite src={assetManifest.props.house} className={styles.hudBtnIcon} />
          <small>Fazenda</small>
        </button>

        {canInstall && (
          <button type="button" className={styles.installChip} onClick={onInstall} title="Instalar app">
            ↓ <span>App</span>
          </button>
        )}

        <button
          type="button"
          className={styles.profileChip}
          onClick={onLogout}
          title={mode === 'guest' ? 'Entrar com conta' : `Sair (${farm.user.name})`}
        >
          {mode === 'guest' ? 'Entrar' : farm.user.name.slice(0, 1).toUpperCase()}
        </button>
      </nav>
    </header>
  );
}
