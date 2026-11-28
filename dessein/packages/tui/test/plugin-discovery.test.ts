import { expect, test } from "bun:test"
import { mkdir } from "node:fs/promises"
import path from "node:path"
import { discoverPluginTargets, localPluginDirectories, mergePluginTargets } from "../src/plugin/discovery"
import { tmpdir } from "./fixture/fixture"

test("deduplicates equivalent local plugin targets while retaining the final source", () => {
  const directory = "/project"
  const discovered = { entry: "/project/.dessein/plugins/example", install: true, optional: true }
  const server = { entry: "./.dessein/plugins/example", install: false, optional: true }

  expect(mergePluginTargets([discovered, server], directory)).toEqual([server])
})

test("preserves the first target position when a later source overrides it", () => {
  const first = { entry: "example", install: true, optional: true }
  const other = { entry: "other", install: true, optional: true }
  const configured = { entry: { package: "example", options: { enabled: true } }, install: true, optional: false }

  expect(mergePluginTargets([first, other, configured], "/project")).toEqual([configured, other])
})

test("project plugins are read from .dessein, not .opencode", async () => {
  await using tmp = await tmpdir()
  const global = path.join(tmp.path, "global")
  const project = path.join(tmp.path, "repo")
  await mkdir(path.join(project, ".git"), { recursive: true })
  await mkdir(path.join(project, ".dessein", "plugins", "ours"), { recursive: true })
  await mkdir(path.join(project, ".opencode", "plugins", "theirs"), { recursive: true })

  const targets = await discoverPluginTargets(await localPluginDirectories(project, global))

  expect(targets).toEqual([path.join(project, ".dessein", "plugins", "ours")])
})
