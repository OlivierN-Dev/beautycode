import { expect, test } from "bun:test"
import { DesseinEnv } from "../src/dessein-env"

test("DESSEIN_DISABLE_AUTOUPDATE is seen as OPENCODE_DISABLE_AUTOUPDATE", () => {
  const env: NodeJS.ProcessEnv = { DESSEIN_DISABLE_AUTOUPDATE: "1" }
  DesseinEnv.translate(env)
  expect(env.OPENCODE_DISABLE_AUTOUPDATE).toBe("1")
})

test("an OPENCODE_ variable already set is not overwritten", () => {
  const env: NodeJS.ProcessEnv = { DESSEIN_CONFIG_DIR: "/dessein", OPENCODE_CONFIG_DIR: "/explicit" }
  DesseinEnv.translate(env)
  expect(env.OPENCODE_CONFIG_DIR).toBe("/explicit")
})

test("an empty OPENCODE_ variable counts as set", () => {
  const env: NodeJS.ProcessEnv = { DESSEIN_MODELS_URL: "https://example.test", OPENCODE_MODELS_URL: "" }
  DesseinEnv.translate(env)
  expect(env.OPENCODE_MODELS_URL).toBe("")
})

test("variables without the DESSEIN_ prefix are left alone", () => {
  const env: NodeJS.ProcessEnv = { HOME: "/home/user", DESSEIN: "x", MY_DESSEIN_X: "y" }
  DesseinEnv.translate(env)
  expect(env).toEqual({ HOME: "/home/user", DESSEIN: "x", MY_DESSEIN_X: "y" })
})

test("the CLI entry point translates before any other import", async () => {
  const source = await Bun.file(new URL("../src/index.ts", import.meta.url)).text()
  // A Windows checkout may have CRLF lines.
  const imports = source.split(/\r?\n/).filter((line) => line.startsWith("import "))
  expect(imports[0]).toBe('import "./dessein-env"')
})
