export type MarginUnit = 'px' | '%';

export interface MarginValue {
  value: number;
  unit: MarginUnit;
}

export interface Margin {
  top: MarginValue;
  right: MarginValue;
  bottom: MarginValue;
  left: MarginValue;
}

const TOKEN = /^(-?(?:\d+\.?\d*|\.\d+))(px|%)$/;

function zero(): MarginValue {
  return { value: 0, unit: 'px' };
}

function parseToken(token: string): MarginValue | null {
  const match = TOKEN.exec(token);
  if (!match) return null;
  return { value: Number(match[1]) + 0, unit: match[2] as MarginUnit };
}

/**
 * Parses a CSS shorthand margin (one to four values in px or %) into four sides.
 * Unitless `0` is accepted. Invalid input yields an all-zero margin.
 */
export function parseRootMargin(s: string): Margin {
  const tokens = s.trim().split(/\s+/).filter(Boolean);
  if (tokens.length < 1 || tokens.length > 4) {
    return { top: zero(), right: zero(), bottom: zero(), left: zero() };
  }
  const values: MarginValue[] = [];
  for (const token of tokens) {
    const parsed = token === '0' ? zero() : parseToken(token);
    if (!parsed) {
      return { top: zero(), right: zero(), bottom: zero(), left: zero() };
    }
    values.push(parsed);
  }
  const [top, right = top, bottom = top, left = right] = values;
  return { top, right, bottom, left: values.length === 4 ? values[3] : left };
}

function same(a: MarginValue, b: MarginValue): boolean {
  return a.value === b.value && a.unit === b.unit;
}

function fmt(v: MarginValue): string {
  return `${v.value}${v.unit}`;
}

/** Formats a margin as the shortest equivalent CSS shorthand. */
export function formatRootMargin(m: Margin): string {
  const { top, right, bottom, left } = m;
  if (!same(right, left)) return [top, right, bottom, left].map(fmt).join(' ');
  if (!same(top, bottom)) return [top, right, bottom].map(fmt).join(' ');
  if (!same(top, right)) return [top, right].map(fmt).join(' ');
  return fmt(top);
}
