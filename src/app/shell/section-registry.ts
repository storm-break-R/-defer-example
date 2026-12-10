/** Single, ordered registry of learning sections (basic to advanced). */
export interface SectionInfo {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export const SECTIONS: readonly SectionInfo[] = [
  { id: 'basics', title: 'Sub-blocks', summary: '@placeholder, @loading and @error' },
  { id: 'triggers', title: 'Triggers', summary: 'immediate, timer, idle, interaction, hover' },
  { id: 'viewport-when', title: 'Viewport and when', summary: 'on viewport and when conditions' },
  { id: 'prefetch', title: 'Prefetch and multiple triggers', summary: 'Load code before it is shown' },
  { id: 'nested', title: 'Nested defer', summary: 'Same vs different triggers' },
  { id: 'pitfalls', title: 'Pitfalls', summary: 'When @defer does not split code' },
  { id: 'advanced', title: 'Advanced', summary: 'Custom idle, aria-live, SSR, HMR, testing' },
];

export const SECTION_IDS: readonly string[] = SECTIONS.map((s) => s.id);
