import { describe, expect, test } from "bun:test"
import { Effect } from "effect"
import { mkdtemp, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { Updater } from "../src/services/updater"

// Each `cli` call runs the CLI from its sources: about 5 s on a first, uncached run under Windows.
const CLI_TIMEOUT = 30_000

// Dessein patch #14: no update channel exists before Dessein's first release.
describe("dessein upgrade before the first release", () => {
  for (const name of ["upgrade", "update"]) {
    test(`\`dessein ${name}\` refuses without a network request`, async () => {
      const result = await cli([name])
      expect(result.exitCode).not.toBe(0)
      expect(result.output).toContain("Dessein has no update channel yet")
      expect(result.output).not.toContain("NETWORK ")
      expect(result.output).not.toContain("Using method")
    }, CLI_TIMEOUT)
  }

  test("an explicit version and method are refused too", async () => {
    const result = await cli(["upgrade", "2.0.0", "--method", "npm"])
    expect(result.exitCode).not.toBe(0)
    expect(result.output).toContain("Dessein has no update channel yet")
    expect(result.output).not.toContain("NETWORK ")
  }, CLI_TIMEOUT)

  test("the help says upgrades are not available yet", async () => {
    const result = await cli(["upgrade", "--help"])
    expect(result.exitCode).toBe(0)
    expect(result.output).toContain("Not available until Dessein's first release")
    expect(result.output).not.toMatch(/opencode/i)
  }, CLI_TIMEOUT)
})

describe("the updater before the first release", () => {
  const network = () => Effect.die("must not reach the network")
  const upstream: Updater.Interface = {
    run: network,
    check: network,
    apply: network,
    latest: network,
    upgrade: network,
    method: () => Effect.succeed("npm"),
    managed: () => Effect.succeed(undefined),
    removal: () => undefined,
  }
  const updater = Updater.unreleased(upstream)

  test("the TUI update check reports updates as unavailable", async () => {
    expect(await Effect.runPromise(updater.check())).toEqual({
      type: "unavailable",
      message: Updater.unavailableMessage,
    })
  })

  test("the background update check does nothing", async () => {
    expect(await Effect.runPromise(updater.run())).toBeUndefined()
  })

  test("applying, looking up or installing a version fails", async () => {
    for (const effect of [updater.apply("2.0.0"), updater.latest("npm"), updater.upgrade("npm", "2.0.0")]) {
      const error = await Effect.runPromise(Effect.flip(effect))
      expect(error.message).toContain("Dessein has no update channel yet")
    }
  })

  test("uninstall keeps detecting the installation method", async () => {
    expect(await Effect.runPromise(updater.method())).toBe("npm")
  })
})

async function cli(args: string[]) {
  const root = await mkdtemp(path.join(os.tmpdir(), "dessein-upgrade-"))
  try {
    const child = Bun.spawn(
      [
        process.execPath,
        // The built binary's name (packages/cli/script/build.ts); a source run is named "opencode".
        "--define",
        'OPENCODE_CLI_NAME="dessein"',
        "--preload",
        path.join(import.meta.dir, "fixture/no-network.ts"),
        path.join(import.meta.dir, "../src/index.ts"),
        ...args,
      ],
      {
        cwd: path.join(import.meta.dir, ".."),
        env: {
          ...process.env,
          OPENCODE_TEST_HOME: root,
          XDG_DATA_HOME: path.join(root, "data"),
          XDG_CONFIG_HOME: path.join(root, "config"),
          XDG_CACHE_HOME: path.join(root, "cache"),
          XDG_STATE_HOME: path.join(root, "state"),
          NO_COLOR: "1",
        },
        stdout: "pipe",
        stderr: "pipe",
      },
    )
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    return { output: stdout + stderr, exitCode }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
