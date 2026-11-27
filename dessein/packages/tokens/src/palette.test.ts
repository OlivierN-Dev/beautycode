import { describe, expect, test } from "bun:test"
import { checkPalette } from "./index"

const tokens = {
  color: {
    $type: "color",
    paper: { $value: "#ffffff" },
    surface: { $value: "{color.paper}" },
    ink: { $value: "#000000" },
    muted: { $value: "#777777" },
    // 50% black over white composites to #808080 (3.95:1 on white).
    veil: { $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0.5 } },
    glass: { $value: "#ffffff80" },
  },
  space: { sm: { $type: "dimension", $value: "8px" } },
}

describe("checkPalette", () => {
  test("gives a ratio and a verdict for the pair's use", () => {
    const result = checkPalette(tokens, [
      { foreground: "color.muted", background: "color.surface", use: "body" },
      { foreground: "color.muted", background: "color.surface", use: "large" },
      { foreground: "{color.muted}", background: "{color.paper}", use: "component" },
      { foreground: "color.ink", background: "color.paper", use: "body" },
    ])
    expect(result).toEqual({
      ok: true,
      pass: false,
      pairs: [
        // #777777 on white = 4.48: fails AA body text (4.5), passes large text and components (3).
        {
          foreground: "color.muted",
          background: "color.surface",
          use: "body",
          ratio: 4.48,
          required: 4.5,
          pass: false,
        },
        {
          foreground: "color.muted",
          background: "color.surface",
          use: "large",
          ratio: 4.48,
          required: 3,
          pass: true,
        },
        {
          foreground: "color.muted",
          background: "color.paper",
          use: "component",
          ratio: 4.48,
          required: 3,
          pass: true,
        },
        { foreground: "color.ink", background: "color.paper", use: "body", ratio: 21, required: 4.5, pass: true },
      ],
    })
  })

  test("is true overall when every pair passes", () => {
    const result = checkPalette(tokens, [{ foreground: "color.ink", background: "color.paper", use: "body" }])
    expect(result.ok && result.pass).toBe(true)
  })

  test("composites a translucent foreground over its background", () => {
    const result = checkPalette(tokens, [{ foreground: "color.veil", background: "color.paper", use: "large" }])
    if (!result.ok) throw new Error(JSON.stringify(result.errors))
    expect(result.pairs[0]?.ratio).toBe(3.95)
  })

  test("reports pairs it cannot check, at the path given", () => {
    const result = checkPalette(tokens, [
      { foreground: "color.nope", background: "color.paper", use: "body" },
      { foreground: "space.sm", background: "color.paper", use: "body" },
      { foreground: "color.ink", background: "color.glass", use: "body" },
    ])
    expect(result).toEqual({
      ok: false,
      errors: [
        { path: "color.nope", message: "No token at this path" },
        { path: "space.sm", message: "Token is a dimension, expected a color" },
        { path: "color.glass", message: "A background must be opaque to check contrast" },
      ],
    })
  })

  test("reports an invalid tokens.json instead of checking", () => {
    const result = checkPalette({ color: { ink: { $value: "#000" } } }, [
      { foreground: "color.ink", background: "color.ink", use: "body" },
    ])
    expect(result.ok).toBe(false)
  })
})
