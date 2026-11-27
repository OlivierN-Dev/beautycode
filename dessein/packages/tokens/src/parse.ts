// W3C Design Tokens (https://www.designtokens.org/tr/drafts/format/): groups, tokens, `$type` inheritance,
// aliases (`"{group.token}"`, whole values or inside composite values) and cycle detection.
import { isObject, type Json, type JsonObject } from "./json"
import { validate } from "./types"

export type { Json } from "./json"

export const tokenTypes = [
  "color",
  "dimension",
  "fontFamily",
  "fontWeight",
  "duration",
  "cubicBezier",
  "number",
  "strokeStyle",
  "border",
  "transition",
  "shadow",
  "gradient",
  "typography",
] as const
export type TokenType = (typeof tokenTypes)[number]

/** A token after validation: its dotted path, its type and its value with every alias resolved. */
export interface Token {
  readonly path: string
  readonly type: TokenType
  readonly value: Json
  /** Set when the whole value is an alias: the path of the token it points to. */
  readonly alias?: string
  readonly description?: string
}

/** A problem in `tokens.json`, at the path of the token (or group) to fix; `""` is the whole file. */
export interface TokenError {
  readonly path: string
  readonly message: string
}

export type ParseResult =
  | { readonly ok: true; readonly tokens: readonly Token[] }
  | { readonly ok: false; readonly errors: readonly TokenError[] }

const ALIAS = /^\{([^{}]+)\}$/

const isTokenType = (value: unknown): value is TokenType => tokenTypes.some((type) => type === value)

/** The target path of an alias string, or undefined for any other value. */
export const aliasTarget = (value: Json): string | undefined =>
  typeof value === "string" ? ALIAS.exec(value)?.[1] : undefined

interface RawToken {
  readonly path: string
  readonly type: TokenType | undefined
  readonly value: Json
  readonly description: string | undefined
  /** Already reported (unknown own `$type`): aliases to it fail without a second error. */
  readonly invalid?: true
}

type Resolution = { readonly ok: true; readonly type: TokenType; readonly value: Json } | { readonly ok: false }

/** Parses and validates `tokens.json`, given as file contents or as already parsed JSON. */
export function parseTokens(source: string | unknown): ParseResult {
  let document: unknown = source
  if (typeof source === "string") {
    try {
      document = JSON.parse(source)
    } catch (error) {
      return { ok: false, errors: [{ path: "", message: `Invalid JSON: ${(error as Error).message}` }] }
    }
  }
  if (!isObject(document))
    return { ok: false, errors: [{ path: "", message: "Expected an object of groups and tokens" }] }

  const errors: TokenError[] = []
  const raw = new Map<string, RawToken>()
  collect(document, [], undefined, raw, errors)

  const resolved = new Map<string, Resolution>()
  const failed = new Set<string>()
  const resolutionErrors = new Map<string, string>()
  const fail = (path: string, message: string) => {
    if (!resolutionErrors.has(path)) resolutionErrors.set(path, message)
  }

  const resolveValue = (value: Json, stack: readonly string[]): Json | undefined => {
    const target = aliasTarget(value)
    if (target !== undefined) {
      const resolution = resolveToken(target, stack, stack[stack.length - 1] ?? "")
      return resolution.ok ? resolution.value : undefined
    }
    if (Array.isArray(value)) {
      const items: Json[] = []
      for (const item of value) {
        const next = resolveValue(item, stack)
        if (next === undefined) return undefined
        items.push(next)
      }
      return items
    }
    if (isObject(value)) {
      const entries: [string, Json][] = []
      for (const [key, item] of Object.entries(value)) {
        const next = resolveValue(item, stack)
        if (next === undefined) return undefined
        entries.push([key, next])
      }
      return Object.fromEntries(entries)
    }
    return value
  }

  const resolveToken = (path: string, stack: readonly string[], from: string): Resolution => {
    const known = resolved.get(path)
    if (known) return known
    const token = raw.get(path)
    if (!token) {
      fail(from, `Alias "{${path}}" points to no token`)
      return { ok: false }
    }
    if (token.invalid) return { ok: false }
    const start = stack.indexOf(path)
    if (start !== -1) {
      const cycle = stack.slice(start)
      cycle.forEach((member, index) => {
        const order = [...cycle.slice(index), ...cycle.slice(0, index), member]
        fail(member, `Alias cycle: ${order.join(" -> ")}`)
        failed.add(member)
      })
      return { ok: false }
    }

    const next = [...stack, path]
    const result = ((): Resolution => {
      const target = aliasTarget(token.value)
      if (target !== undefined) {
        const resolution = resolveToken(target, next, path)
        if (!resolution.ok) return resolution
        if (token.type !== undefined && token.type !== resolution.type) {
          fail(path, `Alias "{${target}}" is a ${resolution.type}, expected a ${token.type}`)
          return { ok: false }
        }
        return resolution
      }
      if (token.type === undefined) {
        fail(path, "Token has no $type (set it on the token or a parent group)")
        return { ok: false }
      }
      const value = resolveValue(token.value, next)
      if (value === undefined) return { ok: false }
      const problem = validate(token.type, value)
      if (problem) {
        fail(path, problem)
        return { ok: false }
      }
      return { ok: true, type: token.type, value }
    })()
    // A member of a cycle stays failed even when its own branch returned first.
    const final = failed.has(path) ? { ok: false as const } : result
    resolved.set(path, final)
    return final
  }

  const tokens: Token[] = []
  for (const token of raw.values()) {
    const resolution = resolveToken(token.path, [], token.path)
    if (!resolution.ok) continue
    const alias = aliasTarget(token.value)
    tokens.push({
      path: token.path,
      type: resolution.type,
      value: resolution.value,
      ...(alias === undefined ? {} : { alias }),
      ...(token.description === undefined ? {} : { description: token.description }),
    })
  }

  for (const path of raw.keys()) {
    const message = resolutionErrors.get(path)
    if (message !== undefined) errors.push({ path, message })
  }
  if (errors.length > 0) return { ok: false, errors }
  return { ok: true, tokens }
}

function collect(
  group: JsonObject,
  parents: readonly string[],
  inherited: TokenType | undefined,
  out: Map<string, RawToken>,
  errors: TokenError[],
) {
  const groupPath = parents.join(".")
  let type = inherited
  if (group.$type !== undefined) {
    if (isTokenType(group.$type)) type = group.$type
    else errors.push({ path: groupPath, message: `Unknown $type ${JSON.stringify(group.$type)}` })
  }
  for (const [name, node] of Object.entries(group)) {
    if (name.startsWith("$")) continue
    const path = [...parents, name].join(".")
    if (/[.{}]/.test(name)) {
      errors.push({ path, message: 'A token or group name cannot contain ".", "{" or "}"' })
      continue
    }
    if (!isObject(node)) {
      errors.push({ path, message: "Expected a token (an object with $value) or a group" })
      continue
    }
    if (!("$value" in node)) {
      collect(node, [...parents, name], type, out, errors)
      continue
    }
    let own = type
    if (node.$type !== undefined) {
      if (!isTokenType(node.$type)) {
        errors.push({ path, message: `Unknown $type ${JSON.stringify(node.$type)}` })
        out.set(path, { path, type: undefined, value: null, description: undefined, invalid: true })
        continue
      }
      own = node.$type
    }
    const value = node.$value
    if (value === undefined) continue
    out.set(path, {
      path,
      type: own,
      value,
      description: typeof node.$description === "string" ? node.$description : undefined,
    })
  }
}
