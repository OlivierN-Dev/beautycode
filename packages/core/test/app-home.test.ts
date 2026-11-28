import { expect, test } from "bun:test"
import fs from "fs/promises"
import path from "path"
import { tmpdir } from "./fixture/tmpdir"

// Dessein never shares folders or config with an OpenCode install (PATCHES.md #1 and #2).
test("a fresh home gets only dessein folders, reads dessein.json and loads .dessein agents", async () => {
  await using tmp = await tmpdir()
  const home = path.join(tmp.path, "home")
  const temp = path.join(tmp.path, "temp")
  const project = path.join(tmp.path, "project")
  await Promise.all([home, temp].map((directory) => fs.mkdir(directory, { recursive: true })))
  await fs.mkdir(path.join(project, ".dessein", "agents"), { recursive: true })
  await fs.mkdir(path.join(project, ".opencode", "agents"), { recursive: true })
  await fs.writeFile(path.join(project, "dessein.json"), JSON.stringify({ agents: { from_dessein: { system: "x" } } }))
  await fs.writeFile(path.join(project, "opencode.json"), JSON.stringify({ agents: { from_opencode: { system: "x" } } }))
  await fs.writeFile(path.join(project, ".dessein", "agents", "designer.md"), "Design the interface.")
  await fs.writeFile(path.join(project, ".opencode", "agents", "stranger.md"), "Not ours.")

  // `os.tmpdir()` reads TMPDIR on Unix, TEMP and TMP on Windows.
  const env: Record<string, string | undefined> = {
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    TMPDIR: temp,
    TEMP: temp,
    TMP: temp,
  }
  for (const key of Object.keys(env))
    if (key.startsWith("XDG_") || key.startsWith("OPENCODE_") || key.startsWith("DESSEIN_")) delete env[key]
  const child = Bun.spawnSync({
    cmd: [process.execPath, path.join(import.meta.dir, "fixture", "app-home.ts"), project],
    cwd: path.join(import.meta.dir, ".."),
    env,
    stdout: "pipe",
    stderr: "pipe",
  })
  expect(child.exitCode, child.stderr.toString()).toBe(0)
  const result: { documents: string[]; directories: string[]; agents: string[] } = JSON.parse(
    child.stdout.toString().trim().split("\n").at(-1)!,
  )

  for (const root of [
    path.join(home, ".config"),
    path.join(home, ".local", "share"),
    path.join(home, ".local", "state"),
    path.join(home, ".cache"),
    temp,
  ])
    expect({ root, entries: await fs.readdir(root) }).toEqual({ root, entries: ["dessein"] })
  expect(await fs.readdir(home)).toEqual(expect.arrayContaining([".config", ".local", ".cache"]))
  expect((await fs.readdir(home)).filter((name) => name.toLowerCase().includes("opencode"))).toEqual([])

  expect(result.documents).toContain(path.join(project, "dessein.json"))
  expect(result.documents).not.toContain(path.join(project, "opencode.json"))
  expect(result.directories).toContain(path.join(project, ".dessein"))
  expect(result.directories).not.toContain(path.join(project, ".opencode"))
  expect(result.agents).toContain("from_dessein")
  expect(result.agents).not.toContain("from_opencode")
  expect(result.agents).toContain("designer")
  expect(result.agents).not.toContain("stranger")
})
