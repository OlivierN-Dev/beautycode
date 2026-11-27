import { expect, test } from "bun:test"
import { policy } from "../src/services/updater"

// Dessein patch #6: the CLI reads its update policy from the global config files, not from the host's defaults.
test("with no global config file, update checks are disabled", () => {
  expect(policy([undefined, undefined, undefined])).toBe("disable")
})

test("a config file without an update setting keeps update checks disabled", () => {
  expect(policy(['{ "share": "manual" }'])).toBe("disable")
})

test("the user can turn update checks back on", () => {
  expect(policy([undefined, '{ "update": "notify" }'])).toBe("notify")
  expect(policy(['{ "update": "notify" }', '{ "update": "auto" }'])).toBe("auto")
})
