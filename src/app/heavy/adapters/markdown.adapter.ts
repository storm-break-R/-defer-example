import { marked } from 'marked';

/** Result of a render call. `ok` is false when the library failed and static content stays visible. */
export interface AdapterHandle {
  ok: boolean;
  destroy(): void;
}

/**
 * Renders markdown into the host element. The source is escaped before parsing so raw HTML in the
 * input is shown as text, and the element then fades in as a short animation. Never throws.
 */
export function renderMarkdown(host: HTMLElement, source: string): AdapterHandle {
  try {
    const escaped = source.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = marked.parse(escaped, { async: false });
    host.innerHTML = html;
    const animation = host.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease-out' });
    return { ok: true, destroy: () => { animation?.cancel(); host.innerHTML = ''; } };
  } catch {
    return { ok: false, destroy: () => undefined };
  }
}
