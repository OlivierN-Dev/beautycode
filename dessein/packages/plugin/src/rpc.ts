import { Rpc } from "@opencode/plugin/effect"
import { Schema } from "effect"
import { DesseinState } from "./state/schema"

/** A capture of one screen in one state at one width, rendered by the plugin (phase 2). */
export const Capture = Schema.Struct({
  screen: Schema.String,
  state: Schema.String,
  width: Schema.Int,
  /** Path of the PNG, relative to the project. */
  path: Schema.String,
})
export type Capture = typeof Capture.Type

const portable = Schema.toStandardSchemaV1

/**
 * Dessein's RPC, registered by the plugin in each project Location. Clients read `state.get` once and follow
 * `state.changed`, which carries the full state after every write of `dessein/state.json`. On the server event stream,
 * events arrive as `rpc.dessein.<name>`. The schemas are Standard Schemas, so Promise clients (the TUI) can call it.
 *
 * Phase 1 gives behaviour to `state.get` and `state.changed` only; the others are declared with their schemas.
 */
export const Definition = Rpc.define({
  id: "dessein",
  methods: {
    "state.get": {
      input: portable(Schema.Struct({})),
      output: portable(DesseinState),
    },
    "captures.list": {
      input: portable(Schema.Struct({ screen: Schema.optionalKey(Schema.String) })),
      output: portable(Schema.Array(Capture)),
    },
  },
  events: {
    "state.changed": { schema: portable(DesseinState) },
    "budget.updated": {
      schema: portable(
        Schema.Struct({
          sessionID: Schema.String,
          /** Spent so far in the session, in US dollars. */
          spent: Schema.Finite,
          /** The session's budget in US dollars, `null` without one. */
          limit: Schema.NullOr(Schema.Finite),
        }),
      ),
    },
    "render.progress": {
      schema: portable(
        Schema.Struct({
          screen: Schema.String,
          state: Schema.String,
          width: Schema.Int,
          /** Captures done so far, out of `total`. */
          done: Schema.Int,
          total: Schema.Int,
        }),
      ),
    },
  },
})
