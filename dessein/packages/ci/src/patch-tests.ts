// Tests that live in OpenCode's packages but check one of our patches (dessein/PATCHES.md).
// `bun run ci` runs them; OpenCode's full suite runs only on upstream merges (`bun run test:opencode`).
// A ticket that adds such a test adds it here: package folder -> test files relative to that folder.
export const patchTests: Record<string, string[]> = {
  // #8: the CLI depends on and launches @dessein/tui only. #4: DESSEIN_X is read as OPENCODE_X.
  // #6: no update check without an explicit update setting. #12: the help texts name Dessein.
  // #14: `dessein upgrade` refuses without a network request until the first release.
  "packages/cli": [
    "test/dessein-tui.test.ts",
    "test/import-boundaries.test.ts",
    "test/vite-route.test.tsx",
    "test/dessein-env.test.ts",
    "test/dessein-update-policy.test.ts",
    "test/mini.test.ts",
    "test/dessein-upgrade.test.ts",
  ],
  // #1 (XDG folders) and #2 (dessein.json, .dessein/, system folders).
  "packages/core": ["test/app-home.test.ts", "test/config/discovery.test.ts", "test/config/config.test.ts"],
  // #1: Global creates its folders under the dessein name.
  "packages/util": ["test/global.test.ts"],
}
