import { beforeAll, describe, expect, test } from "bun:test"
import { existsSync } from "node:fs"
import path from "node:path"

// Seam 2: the compiled binary, driven only through its command line.
const root = path.resolve(import.meta.dir, "../../../..")
const dist = path.join(root, "packages/cli/dist")
const binary = process.env.DESSEIN_BINARY ?? path.join(dist, "dessein-linux-x64/bin/dessein")

function run(args: string[], env: Record<string, string> = {}) {
  const result = Bun.spawnSync([binary, ...args], { env: { ...process.env, ...env }, stdout: "pipe", stderr: "pipe" })
  return { code: result.exitCode, stdout: result.stdout.toString().trim(), stderr: result.stderr.toString().trim() }
}

beforeAll(() => {
  if (existsSync(binary)) return
  const build = Bun.spawnSync(["bun", "run", "--cwd", "packages/cli", "script/build.ts", "--single"], {
    cwd: root,
    stdout: "inherit",
    stderr: "inherit",
  })
  if (build.exitCode !== 0) throw new Error("The Linux x64 build failed")
}, 300_000)

describe("dessein binary", () => {
  test("--version shows Dessein's version and the OpenCode base", () => {
    const result = run(["--version"])
    expect(result.code).toBe(0)
    expect(result.stdout).toBe("0.1.0 (opencode 2.4.1)")
  })

  test("the build produces a dessein executable and no opencode one", () => {
    const executables = [...new Bun.Glob("*/bin/*").scanSync({ cwd: dist })].map((file) => path.basename(file))
    expect(executables).toContain("dessein")
    expect(executables.filter((name) => /^opencode/.test(name))).toEqual([])
  })
})
