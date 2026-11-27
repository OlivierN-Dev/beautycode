// Schema of dessein/state.json, mirror of dessein/templates/state.schema.json. Keep both in step.
import { Schema } from "effect"

export const Mode = Schema.Literals(["persuade", "operate", "read", "experience"])
export type Mode = typeof Mode.Type

export const Step = Schema.Literals(["spec", "build", "render", "review", "done"])
export type Step = typeof Step.Type

export const Verdict = Schema.Literals(["PASS", "REVISE", "ESCALATE", "UNVERIFIED", "SELF-PASS"])
export type Verdict = typeof Verdict.Type

export const Round = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 2 }))
export const Score = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 100 }))
export const Gate = Schema.Literals(["pending", "approved"])

export const ScreenState = Schema.Struct({
  id: Schema.String,
  mode: Mode,
  step: Step,
  round: Round,
  verdict: Schema.NullOr(Verdict),
  score: Schema.optionalKey(Schema.NullOr(Score)),
  degraded: Schema.optionalKey(Schema.Array(Schema.String)),
  open_issues: Schema.optionalKey(Schema.Array(Schema.String)),
  accepted_by_user: Schema.optionalKey(Schema.Boolean),
})
export type ScreenState = typeof ScreenState.Type

export const DesseinState = Schema.Struct({
  version: Schema.Literal(1),
  gates: Schema.Struct({ direction: Gate, pilot: Gate }),
  screens: Schema.Array(ScreenState),
})
export type DesseinState = typeof DesseinState.Type

/** The state of a project before its first screen. */
export const empty: DesseinState = { version: 1, gates: { direction: "pending", pilot: "pending" }, screens: [] }
