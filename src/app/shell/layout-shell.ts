import { Component, signal } from '@angular/core';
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

  protected togglePanel(): void {
    this.panelOpen.update((open) => !open);
  }
}
