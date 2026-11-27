// Block-letter wordmark "dessein": "des" (muted) then "sein" (bold), drawn like OpenCode's.
// "_" is a shadowed space, "^" a shadowed upper half, "~" a shadow-coloured upper half.
// The real identity is phase 2.
export const logo = {
  left: ["   ▄          ", "█▀▀█ █▀▀█ █▀▀▀", "█__█ █^^^ ▀▀▀█", "▀▀▀▀ ▀▀▀▀ ▀▀▀▀"],
  right: ["                ", "█▀▀▀ █▀▀█ ▀ █▀▀▄", "▀▀▀█ █^^^ █ █__█", "▀▀▀▀ ▀▀▀▀ ▀ ▀~~▀"],
}

/** The "d" alone, for terminals too narrow for the wordmark. */
export const mark = ["   ▄", "█▀▀█", "█__█", "▀▀▀▀"]

/** OpenCode Go's "go" mark (Go upsell); its "o" is still the monogram of the mini splash and the update preflight. */
export const go = {
  left: ["    ", "█▀▀▀", "█_^█", "▀▀▀▀"],
  right: ["    ", "█▀▀█", "█__█", "▀▀▀▀"],
}
