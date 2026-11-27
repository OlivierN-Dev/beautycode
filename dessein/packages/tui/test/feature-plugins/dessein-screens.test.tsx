/** @jsxImportSource @opentui/solid */
import { expect, test } from "bun:test"
import { testRender } from "@opentui/solid"
import { resolveThemeDocument } from "@opencode/theme/tui"
import { empty, type DesseinState } from "@dessein/plugin/state"
import { getOpenCodeClassicTheme } from "../../src/theme"
import { ScreensStoryView, screensFixture } from "../../src/feature-plugins/system/storybook/screens"

const theme = resolveThemeDocument(getOpenCodeClassicTheme(), "dark")

async function render(fixture: ReturnType<typeof screensFixture>) {
  const app = await testRender(() => <ScreensStoryView theme={theme} fixture={fixture} />, { width: 100, height: 20 })
  // The sidebar reads its state asynchronously on mount.
  await Bun.sleep(0)
  await app.renderOnce()
  return app
}

function line(frame: string, id: string) {
  return frame.split("\n").find((row) => row.includes(id)) ?? ""
}

test("the screens story shows each screen's id, step and verdict", async () => {
  const app = await render(screensFixture())
  try {
    const frame = app.captureCharFrame()
    expect(line(frame, "home")).toMatch(/home\s+done\s+PASS/)
    expect(line(frame, "checkout")).toMatch(/checkout\s+review\s+REVISE/)
    expect(line(frame, "settings")).toMatch(/settings\s+build\s+—/)
  } finally {
    app.renderer.destroy()
  }
})

test("the sidebar follows a state the story emits", async () => {
  const fixture = screensFixture()
  const app = await render(fixture)
  try {
    const next: DesseinState = {
      ...empty,
      screens: [{ id: "checkout", mode: "operate", step: "done", round: 2, verdict: "PASS" }],
    }
    fixture.emit(next)
    await app.renderOnce()
    const frame = app.captureCharFrame()
    expect(line(frame, "checkout")).toMatch(/checkout\s+done\s+PASS/)
    expect(frame).not.toContain("settings")
  } finally {
    app.renderer.destroy()
  }
})

test("without dessein/state.json the sidebar shows an empty state", async () => {
  const app = await render(screensFixture(empty))
  try {
    expect(app.captureCharFrame()).toContain("No screens yet")
  } finally {
    app.renderer.destroy()
  }
})

test("a server without Dessein's plugin leaves the sidebar empty instead of failing", async () => {
  const app = await render(screensFixture(new Error("Unknown RPC dessein")))
  try {
    expect(app.captureCharFrame()).toContain("No screens yet")
  } finally {
    app.renderer.destroy()
  }
})
