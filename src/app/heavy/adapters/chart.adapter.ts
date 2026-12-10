import { Chart, registerables } from 'chart.js';

import { prefersReducedMotion } from './motion';

Chart.register(...registerables);

/** Result of a render call. `ok` is false when the library failed and static content stays visible. */
export interface AdapterHandle {
  ok: boolean;
  destroy(): void;
}

/** Renders an animated bar chart into the host element. Never throws. */
export function renderChart(host: HTMLElement): AdapterHandle {
  let chart: Chart | undefined;
  try {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Animated bar chart of sample values');
    host.appendChild(canvas);
    chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        datasets: [{ label: 'Sample', data: [12, 19, 7, 15, 10], backgroundColor: '#3f51b5' }],
      },
      options: {
        responsive: true,
        animation: prefersReducedMotion() ? false : { duration: 1000, easing: 'easeOutQuart' },
      },
    });
    return { ok: true, destroy: () => chart?.destroy() };
  } catch {
    chart?.destroy();
    return { ok: false, destroy: () => undefined };
  }
}
