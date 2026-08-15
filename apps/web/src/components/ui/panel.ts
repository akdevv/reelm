/**
 * A surface sitting above the page.
 *
 * On a dark canvas a panel is lighter than the page and casts a shadow, which is how a
 * surface above another surface behaves. On paper both of those invert into problems:
 * pure white against the warm grey page is the brightest thing on the screen, and a drop
 * shadow under it makes a card float over a sheet that has no depth to float in. So on
 * light it is barely tinted, and it lifts on its hairline alone.
 *
 * Not the popover surface — that one is in `ui/popover`, and the two carried the same
 * name for a while, which is how a card ended up being described as a menu.
 */
export const PANEL =
  "rounded-md border border-line-soft bg-linear-to-b from-surface to-surface/55 shadow-frame inset-ring-1 inset-ring-ink/5 light:from-surface/55 light:to-surface/25 light:shadow-none light:inset-ring-0";
