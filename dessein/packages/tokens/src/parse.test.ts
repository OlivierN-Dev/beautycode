import { describe, expect, test } from "bun:test"
import { parseTokens } from "./index"

const fixture = (name: string) => Bun.file(new URL(`../fixtures/${name}`, import.meta.url)).text()

describe("parseTokens", () => {
  test("a valid tokens.json gives every token with its path, inherited type and resolved value", async () => {
    const result = parseTokens(await fixture("valid.tokens.json"))
    if (!result.ok) throw new Error(JSON.stringify(result.errors))
    const byPath = new Map(result.tokens.map((token) => [token.path, token]))

    expect(byPath.get("color.ink")).toEqual({
      path: "color.ink",
      type: "color",
      value: "#1c1917",
      description: "Body text",
    })
    // An alias keeps its target and resolves to the target's value.
    expect(byPath.get("color.surface")).toEqual({
      path: "color.surface",
      type: "color",
      value: "#fafaf9",
      alias: "color.paper",
    })
    // Aliases inside a composite value resolve too.
    expect(byPath.get("shadow.raised")?.value).toEqual({
      color: "#1c1917",
      offsetX: "0px",
      offsetY: "1px",
      blur: "2px",
      spread: "0px",
    })
    expect(byPath.get("font.body")?.type).toBe("fontFamily")
    // Groups are not tokens.
    expect(byPath.has("color")).toBe(false)
    expect(result.tokens).toHaveLength(18)
  })

  test("accepts an already parsed object", () => {
    const result = parseTokens({ color: { ink: { $type: "color", $value: "#000" } } })
    expect(result).toEqual({ ok: true, tokens: [{ path: "color.ink", type: "color", value: "#000" }] })
  })
})

describe("parseTokens errors cite the token path", () => {
  test("broken alias", async () => {
    const result = parseTokens(await fixture("invalid/broken-alias.tokens.json"))
    expect(result).toEqual({
      ok: false,
      errors: [{ path: "color.text", message: 'Alias "{color.inc}" points to no token' }],
    })
  })

  test("cycle", async () => {
    const result = parseTokens(await fixture("invalid/cycle.tokens.json"))
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.map((error) => error.path)).toEqual(["color.a", "color.b", "color.c"])
    expect(result.errors[0]?.message).toBe("Alias cycle: color.a -> color.b -> color.c -> color.a")
  })

  test("unknown type", async () => {
    const result = parseTokens(await fixture("invalid/unknown-type.tokens.json"))
    expect(result).toEqual({
      ok: false,
      errors: [{ path: "color.ink", message: 'Unknown $type "colour"' }],
    })
  })

  test("invalid JSON", () => {
    const result = parseTokens("{ nope")
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors[0]?.path).toBe("")
    expect(result.errors[0]?.message).toStartWith("Invalid JSON")
  })

  test("a value that does not match its type", () => {
    const result = parseTokens({
      color: { $type: "color", ink: { $value: "black" } },
      space: { $type: "dimension", sm: { $value: "8" } },
    })
    expect(result).toEqual({
      ok: false,
      errors: [
        { path: "color.ink", message: 'Invalid color: expected a hex string like "#1c1917" or an sRGB object' },
        { path: "space.sm", message: 'Invalid dimension: expected a px or rem value like "8px"' },
      ],
    })
  })

  test("a token with no type, directly or inherited", () => {
    expect(parseTokens({ size: { $value: 4 } })).toEqual({
      ok: false,
      errors: [{ path: "size", message: "Token has no $type (set it on the token or a parent group)" }],
    })
  })

  test("an alias to a token of another type", () => {
    const result = parseTokens({
      color: { ink: { $type: "color", $value: "#000" } },
      space: { sm: { $type: "dimension", $value: "{color.ink}" } },
    })
    expect(result).toEqual({
      ok: false,
      errors: [{ path: "space.sm", message: 'Alias "{color.ink}" is a color, expected a dimension' }],
    })
  })
})
