import { expect, test } from "bun:test"
import { renderHomeFrame } from "./fixture/home-frame"

test("the home screen shows the Dessein wordmark and never the OpenCode one", async () => {
  const frame = await renderHomeFrame()
  // Rows of the block-letter wordmarks: "des" then "sein", where OpenCode's read "open" then "code".
  expect(frame).toContain("█▀▀█ █▀▀█ █▀▀▀ █▀▀▀ █▀▀█ ▀ █▀▀▄")
  expect(frame).not.toContain("█▀▀█ █▀▀█ █▀▀█ █▀▀▄")
  expect(frame).not.toMatch(/opencode/i)
})
