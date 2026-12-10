import { describe, expect, it } from 'vitest';
// @ts-ignore @types/node is not installed
import { readFileSync, readdirSync, statSync } from 'node:fs';
// @ts-ignore @types/node is not installed
import path from 'node:path';
import { prefersReducedMotion } from './motion';

/** Walks `dir` and returns every .ts file path. */
function tsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir) as string[]) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...tsFiles(full));
    else if (name.endsWith('.ts')) out.push(full);
  }
  return out;
}

const root: string = (globalThis as unknown as { process: { cwd(): string } }).process.cwd();

describe('reduced motion', () => {
  it('global stylesheet has a prefers-reduced-motion: reduce rule', () => {
    const css = readFileSync(path.join(root, 'src', 'styles.scss'), 'utf8');
    expect(css).toMatch(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
  });

  it('no source file imports @angular/animations', () => {
    const offenders = tsFiles(path.join(root, 'src')).filter(
      (f) => !f.endsWith('reduced-motion.spec.ts') && readFileSync(f, 'utf8').includes('@angular/animations'),
    );
    expect(offenders).toEqual([]);
  });

  it('prefersReducedMotion follows matchMedia', () => {
    const g = globalThis as unknown as { matchMedia?: unknown };
    const original = g.matchMedia;
    try {
      g.matchMedia = () => ({ matches: true });
      expect(prefersReducedMotion()).toBe(true);
      g.matchMedia = () => ({ matches: false });
      expect(prefersReducedMotion()).toBe(false);
    } finally {
      g.matchMedia = original;
    }
  });
});
