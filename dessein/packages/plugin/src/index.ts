import { define } from "@opencode/plugin/effect/plugin"
import type { SessionContext } from "@opencode/plugin/effect/session"
import { Effect } from "effect"
import { defaultAgent, disabled, files, find, hidden } from "./agents"
import { layers } from "./context"
import { Definition } from "./rpc"
import { store } from "./state"
import { empty } from "./state/schema"
import * as ScreenStatus from "./tools/screen-status"
import { grants, tokenTools } from "./tools/tokens"

/** Plugin id: `"plugins": ["-dessein"]` in `dessein.json` disables it, like any internal plugin. */
export const id = "dessein"

/**
 * `@dessein/plugin`, loaded by OpenCode's server as an internal plugin (PATCHES.md #7). It runs after OpenCode's own
 * agents are declared and before the user's configuration is applied, so `dessein.json` can still adjust our agents.
 */
export const Plugin = define({
  id,
  effect: Effect.fn("DesseinPlugin")(function* (ctx) {
    yield* ctx.agent.transform((editor) => {
      for (const agent of disabled) editor.remove(agent)
      for (const agent of hidden) editor.update(agent, (item) => void (item.hidden = true))
      for (const file of Object.values(files)) {
        editor.update(file.id, (item) => {
          item.description = file.description
          item.mode = file.mode
          // `system` stays empty: a non-empty one replaces OpenCode's base and model-family prompts.
          delete item.system
        })
      }
      editor.default(defaultAgent)
    })

    // Tools backed by the services. Grants come after the agents so they win over their own tool restrictions.
    const tokens = tokenTools(ctx)
    yield* ctx.tool
      .transform((editor) => {
        editor.add(tokens.paletteCheck)
        editor.add(tokens.tokensExport)
      })
      .pipe(Effect.orDie)
    yield* ctx.agent.transform((editor) => {
      for (const [agent, tools] of Object.entries(grants))
        editor.update(agent, (item) => {
          for (const tool of tools) item.permissions.push({ action: tool, resource: "*", effect: "allow" })
        })
    })

    // Layers 2 and 3 (agent prompt, rule files) go right after OpenCode's base prompt, the first system part, and
    // before OpenCode's own instructions (project files, date, environment), so the cached prefix stays the longest.
    // On v2.4.2 they move to the agent's `instructions` field (ARCHITECTURE.md, "Assemblage des prompts").
    // The temperature is set here too: OpenCode does not send an agent's `request.body` to the model.
    yield* ctx.session.hook("context", (event: SessionContext) =>
      Effect.sync(() => {
        const agent = find(event.agent)
        if (!agent) return
        event.system.splice(1, 0, ...layers(agent).map((text) => ({ type: "text" as const, text })))
        if (agent.temperature !== undefined && event.options.temperature === undefined)
          event.options.temperature = agent.temperature
      }),
    )

    // Screen state: `dessein/state.json` is written by `screen_status` only, and every write is published as
    // `rpc.dessein.state.changed`, which clients follow after reading `state.get`.
    const states = store(ctx.location.directory)
    const rpc = yield* ctx.rpc
      .register(Definition, {
        // A state file that no longer matches the schema reads as the empty state, rather than failing the client.
        "state.get": () => states.read.pipe(Effect.orElseSucceed(() => empty)),
        "captures.list": () => Effect.succeed([]),
      })
      .pipe(Effect.orDie)
    const published = (state: typeof empty) =>
      rpc.events
        .emit("state.changed", state)
        .pipe(Effect.catchCause((cause) => Effect.logWarning("failed to publish a state change", { cause })))
    yield* ctx.tool.transform((editor) => editor.add(ScreenStatus.tool(states, published))).pipe(Effect.orDie)
  }),
})

export default Plugin
