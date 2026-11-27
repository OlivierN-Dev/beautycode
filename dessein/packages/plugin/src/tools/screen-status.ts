import { Tool } from "@opencode/plugin/effect"
import { Effect, Schema } from "effect"
import { ScreenEvent, type store } from "../state"
import type { DesseinState } from "../state/schema"

export const name = "screen_status"

export const Input = Schema.Struct({
  screen: Schema.String.annotate({ description: "Id of the screen, as in SCREENS.md (for example bookings-list)" }),
  event: ScreenEvent.annotate({
    description:
      "Fields of the screen that change. A new screen needs mode and step; it starts at round 0 with verdict null",
  }),
})

const describe = (state: DesseinState) =>
  state.screens.map((screen) => `${screen.id}: ${screen.step}, round ${screen.round}, ${screen.verdict ?? "no verdict"}`)

/** The `screen_status` tool: records a screen's progress in `dessein/state.json` and publishes the new state. */
export function tool<E>(states: ReturnType<typeof store>, published: (state: DesseinState) => Effect.Effect<void, E>) {
  return {
    name,
    options: { codemode: false },
    description:
      "Record a screen's progress (step, round, verdict, score, degraded tools, open issues) in dessein/state.json. " +
      "The only way to change the pipeline state; an update that breaks the state schema is refused.",
    input: Input,
    execute: (input: typeof Input.Type) =>
      states.update(input.screen, input.event, published).pipe(
        Effect.map((state) => ({ content: ["State recorded.", ...describe(state)].join("\n"), metadata: { state } })),
        Effect.mapError(
          (error) =>
            new Tool.Error({
              message: error instanceof Error ? error.message : `Unable to record the state of ${input.screen}`,
              error,
            }),
        ),
      ),
  } satisfies Tool.Info<typeof Input>
}
