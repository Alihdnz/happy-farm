export type FxKind = 'water' | 'dirt' | 'plant' | 'pest' | 'harvest' | 'coin' | 'heart' | 'error';

export type FarmFx = {
  id: number;
  kind: FxKind;
  x: number;
  y: number;
  label?: string;
  subLabel?: string;
};

let seq = 1;

export function createFx(kind: FxKind, x: number, y: number, label?: string, subLabel?: string): FarmFx {
  return { id: seq++, kind, x, y, label, subLabel };
}
