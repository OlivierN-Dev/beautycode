// Tests that live in OpenCode's packages but check one of our patches (dessein/PATCHES.md).
// `bun run ci` runs them; OpenCode's full suite runs only on upstream merges (`bun run test:opencode`).
// A ticket that adds such a test adds it here: package folder -> test files relative to that folder.
export const patchTests: Record<string, string[]> = {}
