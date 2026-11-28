import { afterEach, describe, expect, test } from "bun:test"
import path from "node:path"
import { hostBinary } from "./binary"

const saved = process.env["DESSEIN_BINARY"]
afterEach(() => {
  if (saved === undefined) delete process.env["DESSEIN_BINARY"]
  else process.env["DESSEIN_BINARY"] = saved
})

describe("hostBinary", () => {
  test("names the build of each platform as script/build.ts does", () => {
    delete process.env["DESSEIN_BINARY"]
    const dist = path.join("/repo", "packages/cli/dist")
    expect(hostBinary("/repo", "linux", "x64")).toBe(path.join(dist, "dessein-linux-x64", "bin", "dessein"))
    expect(hostBinary("/repo", "darwin", "arm64")).toBe(path.join(dist, "dessein-darwin-arm64", "bin", "dessein"))
    expect(hostBinary("/repo", "win32", "x64")).toBe(path.join(dist, "dessein-windows-x64", "bin", "dessein.exe"))
  })

  test("DESSEIN_BINARY wins", () => {
    process.env["DESSEIN_BINARY"] = "/elsewhere/dessein"
    expect(hostBinary("/repo", "win32", "x64")).toBe("/elsewhere/dessein")
  })
})
