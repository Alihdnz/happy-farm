'use client';

import { useState, type CSSProperties } from 'react';
import { spriteFallback } from '@/game/assets';

type SpriteProps = {
  src: string;
  fallbackKey?: string;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  draggable?: boolean;
};

export function Sprite({ src, fallbackKey = 'default', alt = '', className, style, draggable = false }: SpriteProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const effectiveSrc = failedSrc === src ? spriteFallback(fallbackKey) : src;

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      className={className}
      style={style}
      draggable={draggable}
      onError={() => {
        if (failedSrc !== src) setFailedSrc(src);
      }}
    />
  );
}
