// tokens.css: one custom property per token on `:root`, named after the token's path.
import type { Token } from "../parse"
import { cssValue, typographyFields } from "./values"

/** The stable CSS name of a path segment: kebab-case, lower case, only letters, digits and dashes. */
export const segmentName = (segment: string) =>
  segment
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")

/** `color.textMuted` → `--color-text-muted`. */
export const propertyName = (path: string) => `--${path.split(".").map(segmentName).join("-")}`

/** The declarations of one token: `[name, value]` pairs (several for a typography token). */
export function declarations(token: Token): readonly (readonly [string, string])[] {
  const name = propertyName(token.path)
  if (token.type === "typography")
    return typographyFields(token.value).map(([suffix, value]) => [`${name}-${suffix}`, value])
  if (token.alias !== undefined) return [[name, `var(${propertyName(token.alias)})`]]
  return [[name, cssValue(token.type, token.value)]]
}

export function css(tokens: readonly Token[], header: string): string {
  const lines = tokens.flatMap(declarations).map(([name, value]) => `  ${name}: ${value};`)
  return `${header}\n:root {\n${lines.join("\n")}\n}\n`
}
