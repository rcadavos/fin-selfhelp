/**
 * DOM ids for the app shell's fixed bottom-right controls. The scroll-to-top
 * button stacks above them with `[body:has(#…)_&]` classes, which Tailwind can
 * only read as literals — keep those class strings in
 * `src/components/app/scroll-to-top-button.tsx` in step if you rename them.
 */
export const ADD_ENTRY_FAB_ID = "add-entry-fab";
export const ASK_OTTO_LAUNCHER_ID = "ask-otto-launcher";
export const APP_BOTTOM_NAVBAR_ID = "app-bottom-navbar";
