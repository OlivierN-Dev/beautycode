import { describe, expect, test } from "bun:test"
import { existsSync } from "node:fs"
import path from "node:path"
import { readRepo, root } from "./repo"

// Against this repository, so a renamed file or a removed script breaks here and not only in CI.
describe("this repository", () => {
  const repo = readRepo(root)

  test("has the root scripts the ci steps call", () => {
    expect(Object.keys(repo.scripts)).toEqual(expect.arrayContaining(["ci", "typecheck:dessein", "test:dessein"]))
  })

  test("typechecks patched core packages that exist and skips removed ones", () => {
    expect(repo.typecheckable("packages/core")).toBe(true)
    expect(repo.typecheckable("packages/app")).toBe(false)
  })

  test("lists only patch tests that exist", () => {
    for (const [dir, files] of Object.entries(repo.patchTests)) {
      for (const file of files) expect(existsSync(path.join(root, dir, file))).toBe(true)
    }
  })
})
