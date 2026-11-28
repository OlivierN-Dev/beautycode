// The ordered list of checks `bun run ci` runs. Pure: everything it needs about the repository comes in `Repo`.

export type Repo = {
  /** Scripts of the root package.json. */
  scripts: Record<string, string>
  /** Text of dessein/PATCHES.md. */
  patches: string
  /** Whether `dir` (relative to the root, e.g. `packages/core`) exists and has a `typecheck` script. */
  typecheckable: (dir: string) => boolean
  /** Test files that cover a patch, by core package (paths relative to the package). See patch-tests.ts. */
  patchTests: Record<string, string[]>
}

export type Step = {
  name: string
  command: string[]
  /** Relative to the repository root; the root when absent. */
  cwd?: string
  /** Why the step does not run yet; the runner reports it and goes on. */
  skip?: string
}

/** Core packages named in PATCHES.md (`packages/<name>/...`), in order of first mention. */
function patchedPackages(repo: Repo): string[] {
  const dirs = [...repo.patches.matchAll(/packages\/([a-z0-9-]+)\//g)].map((match) => `packages/${match[1]}`)
  return [...new Set(dirs)].filter(repo.typecheckable)
}

// Hook for ticket 13: adding a root `check:branding` script is enough to make it part of CI.
function branding(repo: Repo): Step {
  const step = { name: "branding check", command: ["bun", "run", "check:branding"] }
  if ("check:branding" in repo.scripts) return step
  return { ...step, skip: "the root package.json has no check:branding script yet" }
}

export function plan(repo: Repo): Step[] {
  return [
    { name: "install", command: ["bun", "install", "--frozen-lockfile"] },
    { name: "typecheck dessein packages", command: ["bun", "run", "typecheck:dessein"] },
    {
      name: "typecheck patched core packages",
      command: ["bun", "turbo", "typecheck", ...patchedPackages(repo).map((dir) => `--filter=./${dir}`)],
    },
    { name: "oxlint", command: ["bun", "x", "oxlint"] },
    // Always rebuilt: the binary tests reuse an existing binary, which may be stale. `--single` builds for the machine
    // CI runs on (Linux x64 on GitHub, Windows x64 on a Windows checkout); the tests find it with `hostBinary`.
    { name: "build for this platform", command: ["bun", "run", "--cwd", "packages/cli", "script/build.ts", "--single"] },
    // Every package under dessein/packages, including contract-tests and binary-test.
    { name: "dessein tests (unit, contract, binary)", command: ["bun", "run", "test:dessein"] },
    // The root bunfig.toml refuses tests run from the root, so each package's tests run from the package.
    ...Object.entries(repo.patchTests).map(([dir, files]) => ({
      name: `patch tests (${dir})`,
      command: ["bun", "test", ...files],
      cwd: dir,
    })),
    branding(repo),
  ]
}
