// CSS text of a resolved token value, per W3C type.
import { toHex, toRgba } from "../color"
import { isObject, type Json } from "../json"
import type { TokenType } from "../parse"
import { fontWeightKeywords } from "../types"

const GENERIC_FAMILIES = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "math",
  "emoji",
  "fangsong",
])

const withUnit = (value: Json) => (isObject(value) ? `${String(value.value)}${String(value.unit)}` : String(value))

const family = (name: string) =>
  GENERIC_FAMILIES.has(name) || /^[A-Za-z][\w-]*$/.test(name) ? name : JSON.stringify(name)

const fontFamily = (value: Json) =>
  (Array.isArray(value) ? value.map((item: Json) => family(String(item))) : [family(String(value))]).join(", ")

const fontWeight = (value: Json) => String(typeof value === "string" ? fontWeightKeywords[value] : value)

const cubicBezier = (value: Json) => `cubic-bezier(${(value as readonly number[]).join(", ")})`

const color = (value: Json) => toHex(toRgba(value))

const oneShadow = (value: Json) => {
  if (!isObject(value)) return ""
  const parts = [value.offsetX, value.offsetY, value.blur, value.spread].map((part) => withUnit(part ?? null))
  return `${value.inset === true ? "inset " : ""}${parts.join(" ")} ${color(value.color ?? null)}`
}

const field = (value: Json, key: string): Json => (isObject(value) ? (value[key] ?? null) : null)

/** The CSS value of a token that maps to one property (every type but `typography`). */
export function cssValue(type: Exclude<TokenType, "typography">, value: Json): string {
  switch (type) {
    case "color":
      return color(value)
    case "dimension":
    case "duration":
      return withUnit(value)
    case "fontFamily":
      return fontFamily(value)
    case "fontWeight":
      return fontWeight(value)
    case "cubicBezier":
      return cubicBezier(value)
    case "number":
      return String(value)
    case "strokeStyle":
      return typeof value === "string" ? value : "dashed"
    case "border":
      return `${withUnit(field(value, "width"))} ${cssValue("strokeStyle", field(value, "style"))} ${color(field(value, "color"))}`
    case "transition": {
      const delay = field(value, "delay")
      return [
        withUnit(field(value, "duration")),
        cubicBezier(field(value, "timingFunction")),
        ...(delay === null ? [] : [withUnit(delay)]),
      ].join(" ")
    }
    case "shadow":
      return (Array.isArray(value) ? value : [value]).map(oneShadow).join(", ")
    case "gradient":
      return `linear-gradient(${(value as readonly Json[])
        .map((stop) => `${color(field(stop, "color"))} ${Math.round(Number(field(stop, "position")) * 100)}%`)
        .join(", ")})`
  }
}

/** The fields of a typography token, each with its CSS name suffix and value, in a stable order. */
export function typographyFields(value: Json): readonly (readonly [suffix: string, value: string])[] {
  const out: (readonly [string, string])[] = []
  const add = (suffix: string, key: string, render: (item: Json) => string) => {
    const item = field(value, key)
    if (item !== null) out.push([suffix, render(item)])
  }
  add("font-family", "fontFamily", fontFamily)
  add("font-size", "fontSize", withUnit)
  add("font-weight", "fontWeight", fontWeight)
  add("letter-spacing", "letterSpacing", withUnit)
  add("line-height", "lineHeight", String)
  return out
}
