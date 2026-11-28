import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync, readFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { mergeTag } from "./merge"

// Each test builds a small repository: a base commit, an upstream tag made from it, and our branch.
const roots: string[] = []

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

function git(cwd: string, ...args: string[]) {
  const result = Bun.spawnSync(["git", ...args], { cwd, stdout: "pipe", stderr: "pipe" })
  if (result.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr.toString()}`)
  return result.stdout.toString()
}

function write(root: string, file: string, text: string) {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
  writeFileSync(path.join(root, file), text)
}

/** `autocrlf` is set in the repository, so a test never depends on the machine's Git config. */
function repository(base: Record<string, string>, autocrlf = false) {
  const root = mkdtempSync(path.join(os.tmpdir(), "dessein-merge-"))
  roots.push(root)
  git(root, "init", "-q", "-b", "main")
  git(root, "config", "core.autocrlf", String(autocrlf))
  git(root, "config", "user.email", "test@example.invalid")
  git(root, "config", "user.name", "Test")
  git(root, "config", "commit.gpgsign", "false")
  git(root, "config", "tag.gpgsign", "false")
  for (const [file, text] of Object.entries(base)) write(root, file, text)
  git(root, "add", "-A")
  git(root, "commit", "-q", "-m", "base")
  return {
    root,
    /** Commits `change` on a side branch from the base and tags it. */
    upstream(tag: string, change: (root: string) => void) {
      git(root, "checkout", "-q", "-b", `side-${tag}`, "main")
      change(root)
      git(root, "add", "-A")
      git(root, "commit", "-q", "-m", `upstream ${tag}`)
      git(root, "tag", tag)
      git(root, "checkout", "-q", "main")
    },
    /** Upstream tags releases on side commits: our branch starts from a tag, not from the base. */
    forkFrom(tag: string) {
      git(root, "checkout", "-q", "-B", "main", tag)
    },
    ours(change: (root: string) => void) {
      change(root)
      git(root, "add", "-A")
      git(root, "commit", "-q", "-m", "ours")
    },
  }
}

describe("merge of an upstream tag", () => {
  test("keeps our deletion when upstream modified a file we removed, and commits the merge", async () => {
    const repo = repository({ "packages/app/index.ts": "app v1\n", "packages/core/index.ts": "core v1\n" })
    repo.upstream("v2", (root) => {
      write(root, "packages/app/index.ts", "app v2\n")
      write(root, "packages/core/index.ts", "core v2\n")
    })
    repo.ours((root) => rmSync(path.join(root, "packages/app"), { recursive: true }))

    const result = await mergeTag({ root: repo.root, tag: "v2" })

    expect(result).toEqual({ status: "merged", keptDeletions: ["packages/app/index.ts"], conflicts: [] })
    expect(existsSync(path.join(repo.root, "packages/app"))).toBe(false)
    expect(readFileSync(path.join(repo.root, "packages/core/index.ts"), "utf8")).toBe("core v2\n")
    expect(git(repo.root, "log", "-1", "--format=%P").trim().split(" ")).toHaveLength(2)
    expect(git(repo.root, "status", "--porcelain")).toBe("")
  })

  test("keeps out files upstream added inside a folder we removed, and keeps their new folders", async () => {
    const repo = repository({ "packages/app/index.ts": "app v1\n", "packages/core/index.ts": "core v1\n" })
    repo.upstream("v2", (root) => {
      write(root, "packages/app/src/new.ts", "new in app\n")
      write(root, "packages/push/index.ts", "new package\n")
      write(root, "packages/core/push.ts", "new in core\n")
    })
    repo.ours((root) => rmSync(path.join(root, "packages/app"), { recursive: true }))

    const result = await mergeTag({ root: repo.root, tag: "v2" })

    expect(result).toEqual({ status: "merged", keptDeletions: ["packages/app/src/new.ts"], conflicts: [] })
    expect(existsSync(path.join(repo.root, "packages/app"))).toBe(false)
    expect(existsSync(path.join(repo.root, "packages/push/index.ts"))).toBe(true)
    expect(existsSync(path.join(repo.root, "packages/core/push.ts"))).toBe(true)
    expect(git(repo.root, "status", "--porcelain")).toBe("")
  })

  test("leaves other conflicts open for a manual resolution, without committing", async () => {
    const repo = repository({ "packages/app/index.ts": "app v1\n", "packages/core/global.ts": "app = opencode\n" })
    repo.upstream("v2", (root) => {
      write(root, "packages/app/index.ts", "app v2\n")
      write(root, "packages/core/global.ts", "app = opencode2\n")
    })
    repo.ours((root) => {
      rmSync(path.join(root, "packages/app"), { recursive: true })
      write(root, "packages/core/global.ts", "app = dessein\n")
    })
    const before = git(repo.root, "rev-parse", "HEAD")

    const result = await mergeTag({ root: repo.root, tag: "v2" })

    expect(result).toEqual({
      status: "conflicts",
      keptDeletions: ["packages/app/index.ts"],
      conflicts: ["packages/core/global.ts"],
    })
    expect(git(repo.root, "rev-parse", "HEAD")).toBe(before)
    expect(existsSync(path.join(repo.root, ".git/MERGE_HEAD"))).toBe(true)
  })

  test("refuses to start when git cannot merge, with git's reason", async () => {
    const repo = repository({ "packages/core/index.ts": "core v1\n" })
    repo.upstream("v2", (root) => write(root, "packages/core/index.ts", "core v2\n"))
    write(repo.root, "packages/core/index.ts", "uncommitted\n")

    await expect(mergeTag({ root: repo.root, tag: "v2" })).rejects.toThrow(/would be overwritten/)
    expect(existsSync(path.join(repo.root, ".git/MERGE_HEAD"))).toBe(false)
  })

  test("refuses to run again while a merge is still open", async () => {
    const repo = repository({ "packages/core/global.ts": "app = opencode\n" })
    repo.upstream("v2", (root) => write(root, "packages/core/global.ts", "app = opencode2\n"))
    repo.ours((root) => write(root, "packages/core/global.ts", "app = dessein\n"))
    expect((await mergeTag({ root: repo.root, tag: "v2" })).status).toBe("conflicts")

    await expect(mergeTag({ root: repo.root, tag: "v2" })).rejects.toThrow(/did not start/)
    expect(readFileSync(path.join(repo.root, "packages/core/global.ts"), "utf8")).toContain("<<<<<<<")
  })

  test("takes upstream's version of a file Dessein left as it was at the previous tag", async () => {
    const repo = repository({ "CHANGELOG.md": "# Changes\n", "packages/core/index.ts": "core\n" })
    repo.upstream("v1", (root) => write(root, "CHANGELOG.md", "# Changes\n\n## v1\n"))
    repo.upstream("v2", (root) => write(root, "CHANGELOG.md", "# Changes\n\n## v2\n\n## v1 (reworded)\n"))
    repo.forkFrom("v1")
    repo.ours((root) => write(root, "packages/core/index.ts", "core, ours\n"))

    const result = await mergeTag({ root: repo.root, tag: "v2", previous: "v1" })

    expect(result).toEqual({ status: "merged", keptDeletions: [], conflicts: [] })
    expect(readFileSync(path.join(repo.root, "CHANGELOG.md"), "utf8")).toBe("# Changes\n\n## v2\n\n## v1 (reworded)\n")
    expect(readFileSync(path.join(repo.root, "packages/core/index.ts"), "utf8")).toBe("core, ours\n")
  })

  // With `core.autocrlf`, as on a Windows checkout, the conflicted file has CRLF lines and keeps them.
  test.each([false, true])("takes upstream's version number in a package.json Dessein changed elsewhere (autocrlf %p)", async (autocrlf) => {
    const lines = (version: string, bin: string) =>
      `{\n  "name": "cli",\n  "version": "${version}",\n  "type": "module",\n  "license": "MIT",\n  "bin": "${bin}"\n}\n`
    const manifest = (version: string, bin: string) =>
      autocrlf ? lines(version, bin).replaceAll("\n", "\r\n") : lines(version, bin)
    const repo = repository({ "packages/cli/package.json": lines("0.0.0", "opencode") }, autocrlf)
    repo.upstream("v1", (root) => write(root, "packages/cli/package.json", manifest("1.0.0", "opencode")))
    repo.upstream("v2", (root) => write(root, "packages/cli/package.json", manifest("2.0.0", "opencode")))
    repo.forkFrom("v1")
    repo.ours((root) => write(root, "packages/cli/package.json", manifest("1.0.0", "dessein")))

    const result = await mergeTag({ root: repo.root, tag: "v2", previous: "v1" })

    expect(result).toEqual({ status: "merged", keptDeletions: [], conflicts: [] })
    expect(readFileSync(path.join(repo.root, "packages/cli/package.json"), "utf8")).toBe(manifest("2.0.0", "dessein"))
  })
})
