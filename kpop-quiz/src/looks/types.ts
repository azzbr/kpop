import type { ComponentType, LazyExoticComponent } from 'react';

/** One look of the site: its own welcome screen, home page, fonts and game frame. */
export interface Look {
  name: string;
  /** For the picker in the Grown-ups corner. */
  tagline: string;
  /** Finished, so it is offered in the Grown-ups corner. Before that it opens only with ?look=<id>. */
  ready: boolean;
  /** The colour round the page: the browser's bar, and the page behind a pull or a short screen. */
  themeColor: string;
  /** Three colours for the picker. */
  swatch: [string, string, string];
  Welcome: LazyExoticComponent<ComponentType>;
  Home: LazyExoticComponent<ComponentType>;
  /** Fetches the home page early, while the welcome screen is up, so "Loading…" doesn't flash in between. */
  warm: () => Promise<unknown>;
  /** Fonts, and the colours of the frame round every game (.fq-* classes). */
  skin: () => Promise<unknown>;
}
