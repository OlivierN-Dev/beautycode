// Value checks per W3C token type, on values whose aliases are already resolved.
// Each check returns an error message, or undefined when the value is valid.
import { isObject, type Json } from "./json"
import type { TokenType } from "./parse"

type Check = (value: Json) => string | undefined

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const DIMENSION = /^-?(\d+\.?\d*|\.\d+)(px|rem)$/
const DURATION = /^(\d+\.?\d*|\.\d+)(ms|s)$/

export const fontWeightKeywords: Readonly<Record<string, number>> = {
  thin: 100,
  hairline: 100,
  "extra-light": 200,
  "ultra-light": 200,
  light: 300,
  normal: 400,
  regular: 400,
  book: 400,
  medium: 500,
  "semi-bold": 600,
  "demi-bold": 600,
  bold: 700,
  "extra-bold": 800,
  "ultra-bold": 800,
  black: 900,
  heavy: 900,
  "extra-black": 950,
  "ultra-black": 950,
}

const strokeKeywords = ["solid", "dashed", "dotted", "double", "groove", "ridge", "outset", "inset"]

const isNumber = (value: Json): value is number => typeof value === "number" && Number.isFinite(value)
const inUnit = (value: number) => value >= 0 && value <= 1

const unitObject = (value: Json, units: readonly string[]) =>
  isObject(value) && isNumber(value.value ?? null) && units.includes(String(value.unit))

const color: Check = (value) => {
  if (typeof value === "string" && HEX.test(value)) return undefined
  if (
    isObject(value) &&
    value.colorSpace === "srgb" &&
    Array.isArray(value.components) &&
    value.components.length === 3 &&
    value.components.every((component: Json) => isNumber(component) && inUnit(component)) &&
    (value.alpha === undefined || (isNumber(value.alpha) && inUnit(value.alpha)))
  )
    return undefined
  return 'Invalid color: expected a hex string like "#1c1917" or an sRGB object'
}

const dimension: Check = (value) =>
  (typeof value === "string" && DIMENSION.test(value)) || unitObject(value, ["px", "rem"])
    ? undefined
    : 'Invalid dimension: expected a px or rem value like "8px"'

const duration: Check = (value) =>
  (typeof value === "string" && DURATION.test(value)) || unitObject(value, ["ms", "s"])
    ? undefined
    : 'Invalid duration: expected a ms or s value like "150ms"'

const fontFamily: Check = (value) =>
  (typeof value === "string" && value.trim() !== "") ||
  (Array.isArray(value) &&
    value.length > 0 &&
    value.every((item: Json) => typeof item === "string" && item.trim() !== ""))
    ? undefined
    : "Invalid fontFamily: expected a family name or a list of names"

const fontWeight: Check = (value) =>
  (isNumber(value) && value >= 1 && value <= 1000) || (typeof value === "string" && value in fontWeightKeywords)
    ? undefined
    : 'Invalid fontWeight: expected a number from 1 to 1000 or a keyword like "bold"'

const cubicBezier: Check = (value) =>
  Array.isArray(value) &&
  value.length === 4 &&
  value.every(isNumber) &&
  inUnit(value[0] as number) &&
  inUnit(value[2] as number)
    ? undefined
    : "Invalid cubicBezier: expected [x1, y1, x2, y2] with x1 and x2 between 0 and 1"

const number: Check = (value) => (isNumber(value) ? undefined : "Invalid number: expected a number")

const strokeStyle: Check = (value) => {
  if (typeof value === "string" && strokeKeywords.includes(value)) return undefined
  if (
    isObject(value) &&
    Array.isArray(value.dashArray) &&
    value.dashArray.every((item: Json) => dimension(item) === undefined) &&
    ["round", "butt", "square"].includes(String(value.lineCap))
  )
    return undefined
  return `Invalid strokeStyle: expected one of ${strokeKeywords.join(", ")} or { dashArray, lineCap }`
}

/** A composite value: an object whose fields have their own types. */
const composite =
  (type: TokenType, fields: Readonly<Record<string, Check>>, optional: readonly string[] = []): Check =>
  (value) => {
    if (!isObject(value)) return `Invalid ${type}: expected an object with ${Object.keys(fields).join(", ")}`
    for (const [field, check] of Object.entries(fields)) {
      const item = value[field]
      if (item === undefined) {
        if (optional.includes(field)) continue
        return `Invalid ${type}: missing "${field}"`
      }
      const problem = check(item)
      if (problem) return `Invalid ${type} "${field}": ${problem}`
    }
    return undefined
  }

const boolean: Check = (value) => (typeof value === "boolean" ? undefined : "expected true or false")

const oneShadow = composite(
  "shadow",
  { color, offsetX: dimension, offsetY: dimension, blur: dimension, spread: dimension, inset: boolean },
  ["inset"],
)

const shadow: Check = (value) => {
  if (!Array.isArray(value)) return oneShadow(value)
  if (value.length === 0) return "Invalid shadow: expected at least one shadow"
  for (const item of value) {
    const problem = oneShadow(item)
    if (problem) return problem
  }
  return undefined
}

const gradientStop = composite("gradient", { color, position: number })
const gradient: Check = (value) => {
  if (!Array.isArray(value) || value.length < 2) return "Invalid gradient: expected a list of at least two stops"
  for (const stop of value) {
    const problem = gradientStop(stop)
    if (problem) return problem
  }
  return undefined
}

const checks: Readonly<Record<TokenType, Check>> = {
  color,
  dimension,
  fontFamily,
  fontWeight,
  duration,
  cubicBezier,
  number,
  strokeStyle,
  border: composite("border", { color, width: dimension, style: strokeStyle }),
  transition: composite("transition", { duration, delay: duration, timingFunction: cubicBezier }, ["delay"]),
  shadow,
  gradient,
  typography: composite(
    "typography",
    { fontFamily, fontSize: dimension, fontWeight, letterSpacing: dimension, lineHeight: number },
    ["fontWeight", "letterSpacing", "lineHeight"],
  ),
}

export const validate = (type: TokenType, value: Json): string | undefined => checks[type](value)
