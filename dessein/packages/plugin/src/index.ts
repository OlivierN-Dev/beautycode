import { define } from "@opencode/plugin/effect/plugin"
import type { SessionContext } from "@opencode/plugin/effect/session"
import { Effect } from "effect"
import { defaultAgent, disabled, files, find, hidden, writable } from "./agents"
import { instructions, sizeInstructions } from "./context"
import { memoryUses, projectMemory, withoutProjectInstructions } from "./context/memory"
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
          // After any rule already there, so the prompt file's restrictions win; the user's config still comes after.
          item.permissions.push(...file.permissions)
          for (const resource of writable[file.id] ?? [])
            item.permissions.push({ action: "edit", resource, effect: "allow" })
          // `system` stays empty: a non-empty one replaces OpenCode's base and model-family prompts. Layers 2 and 3
          // (agent prompt, rule files) are the agent's `instructions`, which OpenCode sends after its own.
          delete item.system
          item.instructions = instructions(file, item.name)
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

    // The context hook sizes layer 3 for the model: the agent's `instructions` carry the `Condensed` sections, swapped
    // for the complete rules on a large model. The temperature is set here too: OpenCode does not send an agent's
    // `request.body` to the model.
    // The model's context window, read from the catalog (Q19). A model the catalog cannot answer for counts as large:
    // OpenCode itself gives unknown models 200k tokens.
    const contextOf = (model: SessionContext["model"]) =>
      ctx.model.list({ location: { directory: ctx.location.directory } }).pipe(
        Effect.map(
          (models) =>
            models.data.find((info) => info.providerID === model.providerID && info.id === model.id)?.limit.context,
        ),
        Effect.catch((error) =>
          Effect.logWarning("Dessein: model catalog not read, sizing rules for a large model", error).pipe(
            Effect.as(undefined),
          ),
        ),
        Effect.map((context) => (context === undefined || context <= 0 ? Number.POSITIVE_INFINITY : context)),
      )

    // Layer 4 (project memory) goes last, after OpenCode's instructions: it changes the most between calls. The
    // project's `AGENTS.md` stays where OpenCode puts it (its instructions part, which also follows its edits during
    // the session) and is removed for the agents PROMPTS.md §3 does not list it for.
    yield* ctx.session.hook("context", (event: SessionContext) =>
      Effect.gen(function* () {
        const agent = find(event.agent)
        if (!agent) return
        const contextTokens = yield* contextOf(event.model)
        sizeInstructions(event.system, agent, contextTokens)
        if (!memoryUses[agent.id].agentsMd) withoutProjectInstructions(event.system)
        const memory = yield* Effect.tryPromise(() => projectMemory(ctx.location.directory, agent.id)).pipe(
          Effect.catch((error) =>
            Effect.logWarning("Dessein: project memory not read", error).pipe(Effect.as(undefined)),
          ),
        )
        if (memory !== undefined) event.system.push({ type: "text", text: memory })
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
        "state.get": () =>
          states.read.pipe(
            Effect.catch((error) =>
              Effect.logWarning("Dessein: state.json not read, answering the empty state", error).pipe(
                Effect.as(empty),
              ),
            ),
          ),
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
