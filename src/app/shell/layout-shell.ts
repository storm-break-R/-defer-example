import { afterNextRender, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { SECTIONS } from './section-registry';
import { StatsPanel } from './stats-panel';
import { ControlsBar } from './controls-bar';
import { SwNotices } from './sw-notices';
import { BasicsSection } from '../sections/basics/basics-section';
import { NestedSection } from '../sections/nested/nested-section';
import { PrefetchSection } from '../sections/prefetch/prefetch-section';
import { TriggersSection } from '../sections/triggers/triggers-section';
import { ViewportWhenSection } from '../sections/viewport-when/viewport-when.section';
import { InfoCards } from '../sections/advanced/info-cards';
import { AdvancedDemos } from '../sections/advanced/advanced-demos';
import { PitfallsSection } from '../sections/pitfalls/pitfalls-section';
@Component({
  selector: 'app-layout-shell',
  imports: [PitfallsSection, AdvancedDemos, InfoCards, StatsPanel, ControlsBar, SwNotices, BasicsSection, NestedSection, PrefetchSection, TriggersSection, ViewportWhenSection],
  templateUrl: './layout-shell.html',
  styleUrl: './layout-shell.scss',
})
export class LayoutShell {
  protected readonly sections = SECTIONS;
  protected readonly panelOpen = signal(false);
  private readonly statsColumn = viewChild.required<ElementRef<HTMLElement>>('statsColumn');
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const column = this.statsColumn().nativeElement;
      const observer = new IntersectionObserver((entries) => {
        const last = entries[entries.length - 1];
        if (last && !last.isIntersecting) {
          this.restoreStatsPanel(column);
        }
      });
      observer.observe(column);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Requirement 1.3: bring a hidden Stats_Panel back into the viewport. */
  private restoreStatsPanel(column: HTMLElement): void {
    column.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  protected togglePanel(): void {
    this.panelOpen.update((open) => !open);
  }
}

