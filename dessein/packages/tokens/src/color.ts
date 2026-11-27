import { isObject, type Json } from "./json"

/** An sRGB colour with 8-bit channels and an alpha between 0 and 1. */
export interface Rgba {
  readonly r: number
  readonly g: number
  readonly b: number
  readonly a: number
}

const byte = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 255)

/** Reads a validated color token value: a hex string or a W3C sRGB object. */
export function toRgba(value: Json): Rgba {
  if (typeof value === "string") {
    const h = value.slice(1)
    const full = h.length <= 4 ? [...h].map((x) => x + x).join("") : h
    const channel = (index: number) => parseInt(full.slice(index * 2, index * 2 + 2), 16)
    return { r: channel(0), g: channel(1), b: channel(2), a: full.length === 8 ? channel(3) / 255 : 1 }
  }
  if (isObject(value) && Array.isArray(value.components)) {
    const [r, g, b] = value.components.map((component: Json) => byte(Number(component)))
    return { r: r ?? 0, g: g ?? 0, b: b ?? 0, a: typeof value.alpha === "number" ? value.alpha : 1 }
  }
  throw new Error(`Not a color value: ${JSON.stringify(value)}`)
}

const pair = (value: number) => value.toString(16).padStart(2, "0")

/** `#rrggbb`, or `#rrggbbaa` when the colour is translucent. */
export const toHex = ({ r, g, b, a }: Rgba) =>
  `#${pair(r)}${pair(g)}${pair(b)}${a < 1 ? pair(Math.round(a * 255)) : ""}`

/** A translucent colour painted over an opaque one, rounded to 8-bit channels as a screen shows it. */
export const composite = (top: Rgba, bottom: Rgba): Rgba => {
  const mix = (front: number, back: number) => Math.round(front * top.a + back * (1 - top.a))
  return { r: mix(top.r, bottom.r), g: mix(top.g, bottom.g), b: mix(top.b, bottom.b), a: 1 }
}
