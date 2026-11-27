import { describe, expect, test } from "bun:test"
import { contrastRatio } from "./contrast"

// Expected ratios come from the WCAG 2.x definition (worked examples, not recomputed here).
describe("contrastRatio", () => {
  test("black on white is the maximum, 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5)
  })

  test("#777777 on white is 4.48, just under AA body text (4.5)", () => {
    const ratio = contrastRatio("#777777", "#ffffff")
    expect(ratio).toBeCloseTo(4.48, 2)
    expect(ratio).toBeLessThan(4.5)
  })

  test("is symmetric in its arguments", () => {
    expect(contrastRatio("#ffffff", "#777777")).toBeCloseTo(4.48, 2)
  })

  test("accepts the three-digit shorthand", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 5)
  })

  test("a colour on itself is 1:1", () => {
    expect(contrastRatio("#3366cc", "#3366cc")).toBe(1)
  })
})
