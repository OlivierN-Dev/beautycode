// WCAG 2.x contrast of colour token pairs, with a verdict for the pair's use.
import { composite, toHex, toRgba } from "./color"
import { contrastRatio } from "./contrast"
import { aliasTarget, parseTokens, type Token, type TokenError } from "./parse"

/** What the foreground is used for: body text (4.5:1), large text or an interface component (3:1). */
export type ContrastUse = "body" | "large" | "component"

export const requiredRatio: Readonly<Record<ContrastUse, number>> = { body: 4.5, large: 3, component: 3 }

/** Two colour tokens, by path (`color.text`) or alias (`{color.text}`). */
export interface PalettePair {
  readonly foreground: string
  readonly background: string
  readonly use: ContrastUse
}

export interface PairVerdict {
  readonly foreground: string
  readonly background: string
  readonly use: ContrastUse
  /** Rounded to two decimals; the verdict uses the exact ratio, never rounded up. */
  readonly ratio: number
  readonly required: number
  readonly pass: boolean
}

export type PaletteResult =
  | { readonly ok: true; readonly pass: boolean; readonly pairs: readonly PairVerdict[] }
  | { readonly ok: false; readonly errors: readonly TokenError[] }

/** Checks each pair of `tokens.json` (file contents or parsed JSON). */
export function checkPalette(source: string | unknown, pairs: readonly PalettePair[]): PaletteResult {
  const parsed = parseTokens(source)
  if (!parsed.ok) return parsed
  const byPath = new Map(parsed.tokens.map((token) => [token.path, token]))
  const errors: TokenError[] = []

  const color = (reference: string): Token | undefined => {
    const path = aliasTarget(reference) ?? reference
    const token = byPath.get(path)
    if (!token) errors.push({ path, message: "No token at this path" })
    else if (token.type !== "color") errors.push({ path, message: `Token is a ${token.type}, expected a color` })
    else return token
    return undefined
  }

  const verdicts: PairVerdict[] = []
  for (const pair of pairs) {
    const foreground = color(pair.foreground)
    const background = color(pair.background)
    if (!foreground || !background) continue
    const back = toRgba(background.value)
    if (back.a < 1) {
      errors.push({ path: background.path, message: "A background must be opaque to check contrast" })
      continue
    }
    const front = composite(toRgba(foreground.value), back)
    const ratio = contrastRatio(toHex(front), toHex(back))
    const required = requiredRatio[pair.use]
    verdicts.push({
      foreground: foreground.path,
      background: background.path,
      use: pair.use,
      ratio: Math.round(ratio * 100) / 100,
      required,
      pass: ratio >= required,
    })
  }
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, pass: verdicts.every((verdict) => verdict.pass), pairs: verdicts }
}
