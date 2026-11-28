import { describe, expect, test } from "bun:test"
import { plan, type Repo } from "./plan"

const patches = [
  "| # | Fichier(s) | Modification | Raison | Statut |",
  "| --- | --- | --- | --- | --- |",
  "| 1 | `packages/util/src/global.ts`, `packages/client/src/service-probe.ts` | a | b | Fait |",
  "| 2 | `packages/core/src/config.ts`, `packages/util/src/x.ts` | a | b | Fait |",
  "| 10 | Suppression | `packages/{app,desktop}`, `packages/data/*` | b | Fait |",
].join("\n")

function repo(overrides: Partial<Repo> = {}): Repo {
  return {
    scripts: {},
    patches,
    patchTests: {},
    typecheckable: (dir) => ["packages/util", "packages/client", "packages/core"].includes(dir),
    ...overrides,
  }
}

function step(repository: Repo, name: string) {
  return plan(repository).find((candidate) => candidate.name === name)
}

describe("ci plan", () => {
  test("installs, checks, builds the binary, then runs the tests that drive it", () => {
    expect(plan(repo()).map((candidate) => candidate.name)).toEqual([
      "install",
      "typecheck dessein packages",
      "typecheck patched core packages",
      "oxlint",
      "build for this platform",
      "dessein tests (unit, contract, binary)",
      "branding check",
    ])
  })

  test("runs the tests a patch added to a core package from that package, after Dessein's tests", () => {
    const steps = plan(
      repo({ patchTests: { "packages/core": ["test/app-home.test.ts"], "packages/util": ["test/global.test.ts"] } }),
    )
    expect(steps.slice(-3)).toEqual([
      { name: "patch tests (packages/core)", command: ["bun", "test", "test/app-home.test.ts"], cwd: "packages/core" },
      { name: "patch tests (packages/util)", command: ["bun", "test", "test/global.test.ts"], cwd: "packages/util" },
      expect.objectContaining({ name: "branding check" }),
    ])
  })

  test("runs the root check:branding script as the last step once it exists", () => {
    const steps = plan(repo({ scripts: { "check:branding": "bun dessein/script/check-branding.ts" } }))
    expect(steps.at(-1)).toEqual({ name: "branding check", command: ["bun", "run", "check:branding"] })
  })

  test("skips the branding check, and says why, while the script does not exist", () => {
    expect(step(repo(), "branding check")?.skip).toBe("the root package.json has no check:branding script yet")
  })

  test("installs from the lockfile without changing it", () => {
    expect(step(repo(), "install")?.command).toEqual(["bun", "install", "--frozen-lockfile"])
  })

  test("typechecks every existing core package that PATCHES.md lists, once each", () => {
    expect(step(repo(), "typecheck patched core packages")?.command).toEqual([
      "bun",
      "turbo",
      "typecheck",
      "--filter=./packages/util",
      "--filter=./packages/client",
      "--filter=./packages/core",
    ])
  })
})
