import { describe, expect, it } from 'vitest';
import { displayName } from './display-name';
import { formatBytes } from './format-bytes';
import { normalizeUrl } from './normalize-url';
import { progressPercent } from './progress-percent';
import { resolveAsset } from './resolve-asset';

describe('formatBytes', () => {
  it('formats B, KB and MB', () => {
    expect(formatBytes(340)).toBe('340 B');
    expect(formatBytes(1229)).toBe('1.2 KB');
    expect(formatBytes(2.45 * 1024 * 1024)).toBe('2.45 MB');
    expect(formatBytes(0)).toBe('0 B');
  });
});

describe('normalizeUrl', () => {
  it('strips origin, base path, query and hash', () => {
    expect(normalizeUrl('http://h/app/chunk-A.js?x=1#y', 'http://h/app/')).toBe('chunk-A.js');
    expect(normalizeUrl('/chunk-A.js', 'http://h/')).toBe('chunk-A.js');
    expect(normalizeUrl('chunk-A.js', 'http://h/app/index.html')).toBe('chunk-A.js');
  });
});

describe('displayName', () => {
  const manifest = { chunks: { 'chunk-A.js': { componentName: 'ChartCard' } } };
  it('uses the component name when the manifest has one', () => {
    expect(displayName('chunk-A.js', manifest)).toEqual({
      primary: 'ChartCard',
      secondary: 'chunk-A.js',
    });
  });
  it('falls back to the raw file name', () => {
    expect(displayName('main.js', manifest)).toEqual({ primary: 'main.js', secondary: null });
    expect(displayName('chunk-A.js', null)).toEqual({ primary: 'chunk-A.js', secondary: null });
  });
});

describe('progressPercent', () => {
  it('returns null for unknown total or compressed responses', () => {
    expect(progressPercent(10, null, false)).toBeNull();
    expect(progressPercent(10, 100, true)).toBeNull();
    expect(progressPercent(10, 0, false)).toBeNull();
  });
  it('returns a clamped percentage', () => {
    expect(progressPercent(50, 200, false)).toBe(25);
    expect(progressPercent(300, 200, false)).toBe(100);
  });
});

describe('resolveAsset', () => {
  it('joins with exactly one slash', () => {
    expect(resolveAsset('/', 'defer-sw.js')).toBe('/defer-sw.js');
    expect(resolveAsset('/app/', '/defer-sw.js')).toBe('/app/defer-sw.js');
    expect(resolveAsset('/app', 'defer-sw.js')).toBe('/app/defer-sw.js');
  });
});
