import { hostBinary } from "@dessein/ci/binary"
import { beforeAll, describe, expect, test } from "bun:test"
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

// Seam 2: the compiled binary, driven only through its command line.
const root = path.resolve(import.meta.dir, "../../../..")
const dist = path.join(root, "packages/cli/dist")
const binary = hostBinary(root)

/** The arguments a process was started with, executable first, as the system reports them. */
function commandLine(pid: number): string[] {
  if (process.platform === "linux") return readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0").filter(Boolean)
  const query =
    process.platform === "win32"
      ? ["powershell", "-NoProfile", "-Command", `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").CommandLine`]
      : ["ps", "-o", "args=", "-p", String(pid)]
  const output = Bun.spawnSync(query, { stdout: "pipe", stderr: "pipe" }).stdout.toString().trim()
  // Windows quotes the executable when its path has spaces; the arguments here have none.
  return [...output.matchAll(/"([^"]*)"|(\S+)/g)].map((match) => match[1] ?? match[2] ?? "")
}

/** An executable's name without the `.exe` Windows adds. */
const executableName = (file: string) => path.basename(file).replace(/\.exe$/i, "")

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
  if (build.exitCode !== 0) throw new Error(`The ${process.platform} ${process.arch} build failed`)
}, 300_000)

describe("dessein binary", () => {
  test("--version shows Dessein's version and the OpenCode base", () => {
    const result = run(["--version"])
    expect(result.code).toBe(0)
    expect(result.stdout).toBe("0.1.0 (opencode 2.4.2)")
  })

  test("the build produces a dessein executable and no opencode one", () => {
    const executables = [...new Bun.Glob("*/bin/*").scanSync({ cwd: dist })].map(executableName)
    expect(executables).toContain("dessein")
    expect(executables.filter((name) => /^opencode/.test(name))).toEqual([])
  })

  test("service start and status answer, and the service registers under Dessein's state folder", () => {
    const home = mkdtempSync(path.join(tmpdir(), "dessein-binary-"))
    const env = {
      HOME: home,
      XDG_CONFIG_HOME: path.join(home, "config"),
      XDG_DATA_HOME: path.join(home, "data"),
      XDG_STATE_HOME: path.join(home, "state"),
      XDG_CACHE_HOME: path.join(home, "cache"),
    }
    try {
      const start = run(["service", "start"], env)
      expect(start.stderr).toBe("")
      expect(start.code).toBe(0)
      const status = run(["service", "status"], env)
      expect(status.code).toBe(0)
      expect(status.stdout).toStartWith("http://")

      const state = path.join(home, "state")
      expect(readdirSync(state)).toEqual(["dessein"])
      const registration = readdirSync(path.join(state, "dessein")).find((file) => /^service.*\.json$/.test(file))
      expect(registration).toBeDefined()
      const info: unknown = JSON.parse(readFileSync(path.join(state, "dessein", registration ?? ""), "utf8"))
      expect(info).toMatchObject({ url: status.stdout })

      // The daemon was spawned as `dessein serve --service`.
      const pid = (info as { pid: number }).pid
      const command = commandLine(pid)
      expect(command.map((arg, index) => (index === 0 ? executableName(arg) : arg))).toEqual([
        "dessein",
        "serve",
        "--service",
      ])
    } finally {
      run(["service", "stop"], env)
      rmSync(home, { recursive: true, force: true })
    }
  })
})
