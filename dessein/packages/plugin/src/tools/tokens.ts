// `palette_check` and `tokens_export`: the plugin side of the `@dessein/tokens` service. The service stays pure (JSON
// in, JSON out); reading `dessein/tokens.json`, asking permission and writing the exported files happen here.
import { checkPalette, exportTokens, type TokenError } from "@dessein/tokens"
import { Tool } from "@opencode/plugin/effect"
import type { Context } from "@opencode/plugin/effect/plugin"
import { Effect, Schema } from "effect"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

/** Project-relative paths, with forward slashes as permission rules expect. */
export const paths = {
  tokens: "dessein/tokens.json",
  css: "dessein/tokens.css",
  theme: "dessein/tokens.tailwind.css",
} as const

/** Agents granted a tool even when their own rules would hide it: the art-director has no shell but checks contrast. */
export const grants: Readonly<Record<string, readonly string[]>> = { "art-director": ["palette_check"] }

const Pair = Schema.Struct({
  foreground: Schema.String.annotate({ description: 'Foreground colour token path, e.g. "color.text"' }),
  background: Schema.String.annotate({ description: 'Background colour token path, e.g. "color.surface"' }),
  use: Schema.Literals(["body", "large", "component"]).annotate({
    description: "body: body text (4.5:1); large: large text (3:1); component: interface component or focus ring (3:1)",
  }),
})

const PaletteInput = Schema.Struct({
  pairs: Schema.Array(Pair).annotate({ description: "Every text/background and component/background pair to check" }),
})

const Verdict = Schema.Struct({
  foreground: Schema.String,
  background: Schema.String,
  use: Schema.String,
  ratio: Schema.Number,
  required: Schema.Number,
  pass: Schema.Boolean,
})
const PaletteOutput = Schema.Struct({ pass: Schema.Boolean, pairs: Schema.Array(Verdict) })

const ExportInput = Schema.Struct({})
const ExportOutput = Schema.Struct({ files: Schema.Array(Schema.String), unmapped: Schema.Array(Schema.String) })

const failure = (message: string, error?: unknown) =>
  new Tool.Error({ message, ...(error === undefined ? {} : { error }) })

const invalid = (errors: readonly TokenError[]) =>
  failure(
    `${paths.tokens} is invalid:\n${errors.map((error) => `- ${error.path || "(file)"}: ${error.message}`).join("\n")}`,
  )

export function tokenTools(ctx: Context) {
  const root = ctx.location.directory
  const read = Effect.tryPromise({
    try: () => readFile(path.join(root, paths.tokens), "utf8"),
    catch: (error) => failure(`Cannot read ${paths.tokens}: write it first`, error),
  })
  const allow = (context: Tool.Context, action: string, resources: string[]) =>
    ctx.permission.assert({ sessionID: context.sessionID, agent: context.agent, action, resources, save: ["*"] })

  const paletteCheck = {
    name: "palette_check",
    options: { codemode: false },
    description: `Checks the WCAG 2.x contrast of colour token pairs from ${paths.tokens}. Returns each pair's ratio and a pass/fail verdict for its use: body text needs 4.5:1, large text and interface components 3:1. Pass token paths such as "color.text".`,
    input: PaletteInput,
    output: PaletteOutput,
    execute: (input: typeof PaletteInput.Type, context: Tool.Context) =>
      Effect.gen(function* () {
        yield* allow(context, "palette_check", [paths.tokens])
        const result = checkPalette(yield* read, input.pairs)
        if (!result.ok) return yield* invalid(result.errors)
        const output = { pass: result.pass, pairs: [...result.pairs] }
        return { output, content: JSON.stringify(output) }
      }),
  } satisfies Tool.Info<typeof PaletteInput, typeof PaletteOutput>

  const tokensExport = {
    name: "tokens_export",
    options: { codemode: false },
    description: `Exports ${paths.tokens} to ${paths.css} (CSS custom properties) and ${paths.theme} (a Tailwind v4 @theme). Both files are generated: never edit them, change ${paths.tokens} and run this tool again.`,
    input: ExportInput,
    output: ExportOutput,
    execute: (_input: typeof ExportInput.Type, context: Tool.Context) =>
      Effect.gen(function* () {
        const result = exportTokens(yield* read)
        if (!result.ok) return yield* invalid(result.errors)
        yield* allow(context, "edit", [paths.css, paths.theme])
        const contents: readonly (readonly [string, string])[] = [
          [paths.css, result.css],
          [paths.theme, result.theme],
        ]
        yield* Effect.tryPromise({
          try: async () => {
            for (const [file, text] of contents) {
              await mkdir(path.dirname(path.join(root, file)), { recursive: true })
              await writeFile(path.join(root, file), text)
            }
          },
          catch: (error) => failure("Cannot write the exported token files", error),
        })
        const output = { files: [paths.css, paths.theme], unmapped: [...result.unmapped] }
        return { output, content: JSON.stringify(output) }
      }),
  } satisfies Tool.Info<typeof ExportInput, typeof ExportOutput>

  return { paletteCheck, tokensExport }
}
