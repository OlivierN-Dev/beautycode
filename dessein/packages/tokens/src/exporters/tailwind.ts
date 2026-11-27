// Tailwind v4 theme: an `@theme` block whose variables sit in Tailwind's namespaces (`--color-*` gives `bg-*`,
// `text-*`...), with resolved values so the file compiles on its own.
// Namespaces: https://tailwindcss.com/docs/theme#theme-variable-namespaces
import type { Token, TokenType } from "../parse"
import { segmentName } from "./css"
import { cssValue, typographyFields } from "./values"

interface Namespace {
  readonly prefix: string
  /** First path segments that only name the group (`color.surface` → `--color-surface`, not `--color-color-surface`). */
  readonly groups: readonly string[]
}

const ns = (prefix: string, ...groups: string[]): Namespace => ({ prefix, groups })

const byType: Partial<Record<TokenType, Namespace>> = {
  color: ns("color", "color", "colors", "colour", "colours"),
  fontFamily: ns("font", "font", "fonts", "font-family", "font-families"),
  fontWeight: ns("font-weight", "font-weight", "font-weights", "weight", "weights"),
  cubicBezier: ns("ease", "ease", "easing", "easings"),
  shadow: ns("shadow", "shadow", "shadows", "elevation"),
}

// Dimensions and numbers carry no meaning in their type: their group says which namespace they belong to.
const byGroup: Partial<Record<TokenType, readonly Namespace[]>> = {
  dimension: [
    ns("spacing", "space", "spacing"),
    ns("radius", "radius", "radii", "rounded"),
    ns("text", "font-size", "font-sizes", "text", "size"),
    ns("tracking", "letter-spacing", "tracking"),
    ns("breakpoint", "breakpoint", "breakpoints", "screen", "screens"),
    ns("container", "container", "containers"),
  ],
  number: [ns("leading", "line-height", "line-heights", "leading")],
}

const typography = ns("text", "typography", "type", "text", "font-style", "font-styles")

/** The Tailwind variable name of a token, or undefined when no namespace fits. */
function variable(token: Token, namespace: Namespace | undefined): string | undefined {
  if (!namespace) return undefined
  const segments = token.path.split(".").map(segmentName)
  const rest = namespace.groups.includes(segments[0] ?? "") && segments.length > 1 ? segments.slice(1) : segments
  return `--${namespace.prefix}-${rest.join("-")}`
}

function namespaceOf(token: Token): Namespace | undefined {
  if (token.type === "typography") return typography
  const direct = byType[token.type]
  if (direct) return direct
  const first = segmentName(token.path.split(".")[0] ?? "")
  return byGroup[token.type]?.find((candidate) => candidate.groups.includes(first))
}

// Tailwind reads a font size's companions from `--text-<name>--<property>`.
const typographySuffix: Readonly<Record<string, string>> = {
  "font-size": "",
  "line-height": "--line-height",
  "font-weight": "--font-weight",
  "letter-spacing": "--letter-spacing",
}

export function tailwindTheme(tokens: readonly Token[], header: string) {
  const lines: string[] = []
  const unmapped: string[] = []
  for (const token of tokens) {
    const name = variable(token, namespaceOf(token))
    if (name === undefined) {
      unmapped.push(token.path)
      continue
    }
    if (token.type === "typography") {
      for (const [field, value] of typographyFields(token.value)) {
        const suffix = typographySuffix[field]
        if (suffix !== undefined) lines.push(`  ${name}${suffix}: ${value};`)
      }
      continue
    }
    lines.push(`  ${name}: ${cssValue(token.type, token.value)};`)
  }
  return { theme: `${header}\n@theme {\n${lines.join("\n")}\n}\n`, unmapped }
}
