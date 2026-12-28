'use client';

import { assetManifest, cropSpritePath } from '@/game/assets';
import { crops, formatGrowDuration, type CropKey } from '@/game/catalog';
import { cropOrder, inventoryAmount, type FarmSnapshot, type ToolId } from '@/game/types';
import { Sprite } from './Sprite';
import styles from './Hud.module.scss';

type BottomDockProps = {
  farm: FarmSnapshot;
  selectedTool: ToolId;
  selectedCrop: CropKey;
  isVisiting: boolean;
  onSelectTool: (tool: ToolId) => void;
  onSelectCrop: (crop: CropKey) => void;
};

const tools: Array<{ id: ToolId; label: string; icon: string; visitLabel?: string }> = [
  { id: 'inspect', label: 'Inspecionar', icon: assetManifest.tools.inspect },
  { id: 'shovel', label: 'Enxada', icon: assetManifest.tools.shovel },
  { id: 'bag', label: 'Sementes', icon: assetManifest.tools.bag },
  { id: 'water', label: 'Regador', icon: assetManifest.tools.water },
  { id: 'weed_remover', label: 'Ervas', icon: assetManifest.tools.weed_remover },
  { id: 'pesticide', label: 'Pesticida', icon: assetManifest.tools.pesticide },
  { id: 'glove', label: 'Colher', icon: assetManifest.tools.glove, visitLabel: 'Ajudar' },
];

export function BottomDock({
  farm,
  selectedTool,
  selectedCrop,
  isVisiting,
  onSelectTool,
  onSelectCrop,
}: BottomDockProps) {
  const pesticideCount = inventoryAmount(farm, 'pesticide');
  // Put owned seeds first for quick thumb access on Android
  const sortedSeeds = [...cropOrder].sort((a, b) => {
    const qa = inventoryAmount(farm, `seed_${a}`) > 0 ? 0 : 1;
    const qb = inventoryAmount(farm, `seed_${b}`) > 0 ? 0 : 1;
    return qa - qb;
  });

  return (
    <div className={styles.dockAnchor}>
      {selectedTool === 'bag' && !isVisiting && (
        <div className={styles.seedTray} role="region" aria-label="Escolher semente">
          {sortedSeeds.map((key) => {
            const spec = crops[key];
            const qty = inventoryAmount(farm, `seed_${key}`);
            const active = selectedCrop === key;
            return (
              <button
                key={key}
                type="button"
                disabled={qty < 1}
                className={`${styles.seedChip} ${active ? styles.seedChipActive : ''}`}
                onClick={() => onSelectCrop(key)}
              >
                <Sprite src={cropSpritePath(key, 'ready')} fallbackKey={spec.icon} className={styles.seedSprite} />
                <div className={styles.seedMeta}>
                  <b>{spec.name}</b>
                  <small>{formatGrowDuration(spec.growMs)}</small>
                </div>
                <em className={styles.seedQty}>×{qty}</em>
              </button>
            );
          })}
        </div>
      )}

      <nav className={styles.bottomDock} aria-label="Ferramentas da fazenda">
        {tools.map((tool) => {
          const active = selectedTool === tool.id;
          const badge =
            tool.id === 'pesticide'
              ? pesticideCount
              : tool.id === 'bag'
                ? inventoryAmount(farm, `seed_${selectedCrop}`)
                : null;
          return (
            <button
              key={tool.id}
              type="button"
              className={`${styles.dockBtn} ${active ? styles.dockBtnActive : ''}`}
              onClick={() => onSelectTool(tool.id)}
              aria-pressed={active}
              title={isVisiting && tool.visitLabel ? tool.visitLabel : tool.label}
            >
              <span className={styles.dockIconWrap}>
                <Sprite src={tool.icon} className={styles.dockIcon} />
                {badge !== null && <em className={styles.dockCount}>{badge}</em>}
              </span>
              <small>{isVisiting && tool.visitLabel ? tool.visitLabel : tool.label}</small>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
