/** Class strings shared across pages, so one change restyles them all. */

/** The page's width (the theme's 70rem) and side gutter. */
export const PAGE = 'mx-auto w-full max-w-(--default-content-width) px-4';

/** A white card with a thin border, square. Add padding and anything else per use. */
export const CARD = 'border border-card-border bg-card-bg';

/** A detail page's white box of text (contact information, "About"). */
export const TEXT_BOX = `${CARD} px-4 py-5 md:px-7 md:py-6`;

/** A featured block's frame (category tiles, the services map): 4px teal tint, decorative. */
export const FRAME = 'border-4 border-secondary-border';

/** A title that's a link (map popups, My list). */
export const TITLE_LINK =
    'text-tertiary underline decoration-tertiary-border decoration-2 underline-offset-4 hover:decoration-tertiary';

/** A Francois One label ("Resource", "Type of aid"). Add the size per use. */
export const BRAND_LABEL = 'font-label uppercase tracking-[0.04em] text-secondary';

/** A large section heading: the home page's "Find what you need", and `ShareSection`'s. */
export const SECTION_HEADING = 'text-[26px] leading-[1.1] font-black text-balance md:text-[34px]';

/** A link on the purple `ShareSection`: yellow, because red is too dark there. */
export const SHARE_SECTION_LINK =
    'font-bold text-highlight underline decoration-2 underline-offset-4 hover:text-white';

/** The short red bar above a list page's h1 (brand guide). */
export const BAR = 'h-1.5 w-16 bg-accent-bright';

/** A red underlined text button ("Clear all", "+3 more"). Add the size per use. */
export const TEXT_BUTTON = 'min-h-6 px-1 text-accent underline hover:no-underline';

/** A card's small outlined buttons ("View on map", add to list). Add the size and fill per use. */
export const ICON_PILL =
    'inline-flex items-center gap-1.5 rounded-full border border-muted text-[15px] text-secondary hover:bg-highlight-alt-border';
