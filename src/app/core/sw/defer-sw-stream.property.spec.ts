import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
// @ts-ignore plain JS worker file
import core from '../../../../public/defer-sw-core.js';

function streamOf(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(c) {
      if (i < chunks.length) c.enqueue(chunks[i++]);
      else c.close();
    },
  });
}

async function drain(stream: ReadableStream<Uint8Array>): Promise<number[]> {
  const reader = stream.getReader();
  const out: number[] = [];
  for (;;) {
    const r = await reader.read();
    if (r.done) return out;
    out.push(...r.value);
  }
}

const chunksArb = fc.array(fc.uint8Array({ maxLength: 64 }), { maxLength: 20 });

describe('Feature: angular-defer-playground, Property 7: Service Worker stream accounting', () => {
  it('countingStream emits bytes unchanged with monotonic progress ending at the total', async () => {
    await fc.assert(
      fc.asyncProperty(chunksArb, async (chunks) => {
        const progress: number[] = [];
        const ends: number[] = [];
        const out = await drain(
          core.countingStream(
            streamOf(chunks),
            (n: number) => progress.push(n),
            (n: number) => ends.push(n),
          ),
        );
        const expected = chunks.flatMap((c) => [...c]);
        const total = expected.length;

        expect(out).toEqual(expected);
        for (let i = 1; i < progress.length; i++) {
          expect(progress[i]).toBeGreaterThanOrEqual(progress[i - 1]);
        }
        if (progress.length > 0) expect(progress[progress.length - 1]).toBe(total);
        expect(ends).toEqual([total]);
      }),
      { numRuns: 100 },
    );
  });

  it('buildResponse reports final progress and end bytes equal to the body size', async () => {
    await fc.assert(
      fc.asyncProperty(chunksArb, async (chunks) => {
        const posted: any[] = [];
        const total = chunks.reduce((s, c) => s + c.length, 0);
        const res: Response = await core.buildResponse({
          fetchFn: () =>
            Promise.resolve(new Response(streamOf(chunks), { status: 200 })),
          request: { url: 'https://example.test/app/a.js' },
          config: { delayMs: 0, broken: [] },
          now: () => 0,
          sleep: () => Promise.resolve(),
          post: (m: any) => posted.push(m),
        });
        const out = await drain(res.body!);
        expect(out.length).toBe(total);

        const progress = posted.filter((m) => m.type === 'progress').map((m) => m.bytes);
        for (let i = 1; i < progress.length; i++) {
          expect(progress[i]).toBeGreaterThanOrEqual(progress[i - 1]);
        }
        if (progress.length > 0) expect(progress[progress.length - 1]).toBe(total);
        const end = posted.filter((m) => m.type === 'end');
        expect(end.length).toBe(1);
        expect(end[0].bytes).toBe(total);
      }),
      { numRuns: 100 },
    );
  });
});
