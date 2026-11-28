// Dessein patch #8: the CLI launches Dessein's copy of the TUI, not OpenCode's original.
import { describe, expect, test } from "bun:test"
import { mkdtemp, rm } from "node:fs/promises"
import path from "node:path"

const root = path.resolve(import.meta.dir, "../../..")

describe("Dessein TUI", () => {
  test("the CLI depends on @dessein/tui, not the original", async () => {
    const cli = await Bun.file(path.join(root, "packages/cli/package.json")).json()
    expect(cli.dependencies["@dessein/tui"]).toBe("workspace:*")
    expect(cli.dependencies["@opencode/tui"]).toBeUndefined()
  })

  test("no CLI source, test or dev host reaches the original TUI", async () => {
    const glob = new Bun.Glob("{src,test,dev}/**/*.{ts,tsx,js}")
    const imports: string[] = []
    for await (const file of glob.scan({ cwd: path.join(root, "packages/cli") })) {
      // The scan gives `test\dessein-tui.test.ts` on Windows.
      if (file.replaceAll("\\", "/") === "test/dessein-tui.test.ts") continue
      const source = await Bun.file(path.join(root, "packages/cli", file)).text()
      if (/["']@opencode\/tui(?:\/[^"']*)?["']|\.\.\/\.\.\/tui\b/.test(source)) imports.push(file)
    }
    expect(imports).toEqual([])
  })

  test("the default command launches the copied TUI, not the original", async () => {
    const graph = await bundleInputs("packages/cli/src/commands/handlers/default.ts")
    const entries = graph.filter((file) => /(?:^|\/)packages\/tui\/src\/(?:app|runtime)\.tsx$/.test(file)).sort()
    expect(entries).toEqual(["dessein/packages/tui/src/app.tsx", "dessein/packages/tui/src/runtime.tsx"])
  })
})

async function bundleInputs(entrypoint: string) {
  const temporary = await mkdtemp(path.join(import.meta.dir, ".dessein-tui-"))
  const metafile = path.join(temporary, "meta.json")
  try {
    const child = Bun.spawn(
      [
        process.execPath,
        "build",
        entrypoint,
        "--target=bun",
        "--format=esm",
        "--packages=bundle",
        "--external=@opentui/core-*",
        `--metafile=${metafile}`,
        `--outdir=${path.join(temporary, "out")}`,
      ],
      { cwd: root, stdout: "pipe", stderr: "pipe" },
    )
    const [exitCode, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    if (exitCode !== 0) throw new Error(stdout + stderr)
    const metadata = await Bun.file(metafile).json()
    return Object.keys(metadata.inputs).map((input) =>
      path.relative(root, path.resolve(root, input)).replaceAll(path.sep, "/"),
    )
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
}
