import type { DeferBlockState } from './defer-state.service';
import { normalizeUrl } from './util/normalize-url';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SwToPage =
  | { type: 'start'; url: string; t: number }
  | { type: 'progress'; url: string; t: number; bytes: number; total: number | null }
  | { type: 'end'; url: string; t: number; bytes: number; durationMs: number }
  | { type: 'fail'; url: string; t: number; status: number };

export interface ManifestEntry {
  kind: 'component' | 'shared-library';
  componentName?: string;
  library?: string;
  sectionId?: string;
  demoId?: string;
  triggerLabel?: string;
}

export interface ChunkManifest {
  initial: string[];
  chunks: Record<string, ManifestEntry>;
}

export interface ChunkRecord {
  key: string;
  kind: 'initial' | 'deferred';
  status: 'downloading' | 'done' | 'failed';
  startedAt: number | null;
  endedAt: number | null;
  bytesReceived: number;
  totalBytes: number | null;
  sizeBytes: number | null;
  transferBytes: number | null;
  compressed: boolean;
  prefetched: boolean;
  seenBy: ('sw' | 'perf')[];
  /** Bytes counted by the Service Worker `end` event; used for size only when Performance has no size. */
  swBytes: number | null;
}

export interface StateHistoryEntry {
  state: DeferBlockState;
  t: number;
}

export interface StatsState {
  records: Record<string, ChunkRecord>;
  stateHistory: Record<string, StateHistoryEntry[]>;
}

export interface PerfEntryLike {
  name: string;
  startTime: number;
  responseEnd: number;
  decodedBodySize: number;
  encodedBodySize: number;
  transferSize: number;
}

export type StatsEvent =
  | { source: 'sw'; msg: SwToPage }
  | { source: 'perf'; entry: PerfEntryLike }
  | { source: 'state'; demoId: string; state: DeferBlockState; t: number };

export interface StatsContext {
  manifest: ChunkManifest | null;
  baseHref: string;
  bootTime: number;
}

export interface WaterfallBar {
  key: string;
  kind: 'initial' | 'deferred';
  status: ChunkRecord['status'];
  start: number;
  end: number;
}

export interface Waterfall {
  spanStart: number;
  spanEnd: number;
  bars: WaterfallBar[];
}

export const EMPTY_STATS_STATE: StatsState = { records: {}, stateHistory: {} };

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

function newRecord(key: string): ChunkRecord {
  return {
    key,
    kind: 'deferred',
    status: 'downloading',
    startedAt: null,
    endedAt: null,
    bytesReceived: 0,
    totalBytes: null,
    sizeBytes: null,
    transferBytes: null,
    compressed: false,
    prefetched: false,
    seenBy: [],
    swBytes: null,
  };
}

function minNullable(a: number | null, b: number): number {
  return a === null ? b : Math.min(a, b);
}

function addSeen(r: ChunkRecord, s: 'sw' | 'perf'): void {
  if (!r.seenBy.includes(s)) r.seenBy = [...r.seenBy, s];
}

function perfSize(e: PerfEntryLike): number {
  return e.decodedBodySize || e.encodedBodySize || e.transferSize || 0;
}

function applySw(r: ChunkRecord, msg: SwToPage): void {
  addSeen(r, 'sw');
  r.startedAt = minNullable(r.startedAt, msg.t);
  switch (msg.type) {
    case 'start':
      break;
    case 'progress':
      r.bytesReceived = Math.max(r.bytesReceived, msg.bytes);
      r.totalBytes = msg.total;
      break;
    case 'end':
      r.bytesReceived = Math.max(r.bytesReceived, msg.bytes);
      r.swBytes = msg.bytes;
      // The end event carries the duration, so the start can be derived even if `start` was lost.
      r.startedAt = minNullable(r.startedAt, msg.t - Math.max(0, msg.durationMs));
      r.endedAt = msg.t;
      if (r.status !== 'failed') {
        r.status = 'done';
        // Keep a non-zero Performance size if one was already recorded (task 21.2).
        if (!(r.seenBy.includes('perf') && (r.sizeBytes ?? 0) > 0)) r.sizeBytes = msg.bytes;
      }
      break;
    case 'fail':
      r.status = 'failed';
      r.sizeBytes = null;
      r.endedAt = msg.t;
      break;
  }
}

function applyPerf(r: ChunkRecord, e: PerfEntryLike): void {
  addSeen(r, 'perf');
  r.startedAt = minNullable(r.startedAt, e.startTime);
  const transfer = e.encodedBodySize || e.transferSize || 0;
  r.transferBytes = transfer > 0 ? transfer : r.transferBytes;
  if (e.decodedBodySize > 0 && e.encodedBodySize > 0 && e.decodedBodySize !== e.encodedBodySize) {
    r.compressed = true;
  }
  if (r.status === 'failed') return;
  r.status = 'done';
  // Size basis (task 21.2): a non-zero Performance size wins over the Service Worker bytes.
  const size = perfSize(e);
  if (r.swBytes === null || size > 0) r.sizeBytes = size;
  if (r.swBytes === null) r.endedAt = e.responseEnd;
}

function classify(r: ChunkRecord, ctx: StatsContext, history: Record<string, StateHistoryEntry[]>): void {
  const manifest = ctx.manifest;
  if (manifest) {
    r.kind = manifest.initial.includes(r.key) ? 'initial' : 'deferred';
  } else {
    r.kind = r.startedAt !== null && r.startedAt < ctx.bootTime ? 'initial' : 'deferred';
  }

  r.prefetched = false;
  const entry = manifest?.chunks[r.key];
  if (
    r.kind === 'deferred' &&
    r.status === 'done' &&
    r.endedAt !== null &&
    entry?.demoId &&
    entry.triggerLabel?.includes('prefetch')
  ) {
    const list = history[entry.demoId] ?? [];
    let latest: DeferBlockState | null = null;
    for (const h of list) {
      if (h.t <= r.endedAt) latest = h.state; // list is sorted by t
    }
    r.prefetched = latest === 'placeholder';
  }
}

/**
 * Pure, total reducer: never throws and accepts events in any order.
 *
 * Size basis (task 4.8, verified in headless Chrome, production build, SW active,
 * 3 loads each against a gzip origin and an identity origin):
 * - For SW-served responses the Service Worker `end.bytes` (decoded bytes, because
 *   fetch() already decodes content-encoding) equalled `decodedBodySize` and
 *   `encodedBodySize` exactly (144568 in every run). `transferSize` was 0.
 *   Size selection (task 21.2, Requirement 3.4): when both sources report a file, the
 *   Performance size (`decodedBodySize || encodedBodySize || transferSize`) wins regardless of
 *   event order, and the file is counted once. The SW `end` bytes are used only when no
 *   non-zero Performance size is available.
 * - Caveat: for SW-served entries encodedBodySize === decodedBodySize, so `compressed`
 *   cannot be inferred from them, and `transferBytes` mirrors the decoded size. The
 *   perfSize fallback chain still guards against zeros (e.g. cross-origin entries).
 * - Task 7 checkpoint: a real `@defer` chunk (58731 bytes) gave SW end bytes 58731, and the
 *   panel showed 57.4 KB for it. NOT verified: Edge/Firefox.
 */
export function reduce(state: StatsState, ev: StatsEvent, ctx: StatsContext): StatsState {
  let stateHistory = state.stateHistory;
  const records: Record<string, ChunkRecord> = {};
  for (const [k, v] of Object.entries(state.records)) records[k] = { ...v, seenBy: [...v.seenBy] };

  if (ev.source === 'state') {
    const list = [...(stateHistory[ev.demoId] ?? [])];
    // Insert after the last entry with t <= ev.t (stable, keeps list sorted).
    let i = list.length;
    while (i > 0 && list[i - 1].t > ev.t) i--;
    list.splice(i, 0, { state: ev.state, t: ev.t });
    stateHistory = { ...stateHistory, [ev.demoId]: list };
  } else {
    const url = ev.source === 'sw' ? ev.msg.url : ev.entry.name;
    const key = normalizeUrl(url, ctx.baseHref);
    const rec = records[key] ?? (records[key] = newRecord(key));
    if (ev.source === 'sw') applySw(rec, ev.msg);
    else applyPerf(rec, ev.entry);
  }

  // Reclassify everything so results do not depend on event order or manifest arrival time.
  for (const r of Object.values(records)) classify(r, ctx, stateHistory);

  return { records, stateHistory };
}

// ---------------------------------------------------------------------------
// Derived selectors
// ---------------------------------------------------------------------------

function sumBy(state: StatsState, kind?: ChunkRecord['kind']): number {
  let sum = 0;
  for (const r of Object.values(state.records)) {
    if (r.status === 'done' && (kind === undefined || r.kind === kind)) sum += r.sizeBytes ?? 0;
  }
  return sum;
}

export const total = (state: StatsState): number => sumBy(state);
export const initialBytes = (state: StatsState): number => sumBy(state, 'initial');
export const deferredBytes = (state: StatsState): number => sumBy(state, 'deferred');

/** All records sorted by start time (unknown start last), ties by key. */
export function files(state: StatsState): ChunkRecord[] {
  return Object.values(state.records).sort((a, b) => {
    const as = a.startedAt ?? Infinity;
    const bs = b.startedAt ?? Infinity;
    if (as !== bs) return as < bs ? -1 : 1;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
}

/** The in-flight record that started most recently, or null when idle. */
export function current(state: StatsState): ChunkRecord | null {
  let best: ChunkRecord | null = null;
  for (const r of Object.values(state.records)) {
    if (r.status !== 'downloading') continue;
    if (best === null || (r.startedAt ?? -Infinity) > (best.startedAt ?? -Infinity)) best = r;
  }
  return best;
}

/** Bars sorted by start; every bar has end >= start and lies inside [spanStart, spanEnd]. */
export function waterfall(state: StatsState): Waterfall {
  const sorted = files(state).filter((r) => (r.startedAt ?? r.endedAt) !== null);
  let latest = -Infinity;
  for (const r of sorted) {
    latest = Math.max(latest, r.startedAt ?? -Infinity, r.endedAt ?? -Infinity);
  }
  const bars: WaterfallBar[] = sorted.map((r) => {
    const start = (r.startedAt ?? r.endedAt) as number;
    const end = Math.max(start, r.endedAt ?? latest);
    return { key: r.key, kind: r.kind, status: r.status, start, end };
  });
  bars.sort((a, b) => a.start - b.start || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  if (bars.length === 0) return { spanStart: 0, spanEnd: 0, bars };
  return {
    spanStart: Math.min(...bars.map((b) => b.start)),
    spanEnd: Math.max(...bars.map((b) => b.end)),
    bars,
  };
}
