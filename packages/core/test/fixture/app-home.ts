// Runs in a child process whose HOME is a temporary directory and whose XDG variables are unset, so the global
// paths resolve exactly as they would for a real user. Loads the real config for the project directory given as
// argv[2], applies its file-based agents, and prints what was read as JSON.
import { Effect, Layer } from "effect"
import { Agent } from "@opencode/core/agent"
import { Bus } from "@opencode/core/bus"
import { Config } from "@opencode/core/config"
import { ConfigAgentPlugin } from "@opencode/core/config/plugin/agent"
import { Credential } from "@opencode/core/credential"
import { AppNodeBuilder } from "@opencode/core/effect/app-node-builder"
import { Watcher } from "@opencode/core/filesystem/watcher"
import { Location } from "@opencode/core/location"
import { AbsolutePath } from "@opencode/core/schema"
import { WellKnown } from "@opencode/core/wellknown"
import { LayerNode } from "@opencode/util/effect/layer-node"
import { FSUtil } from "@opencode/util/fs-util"
import { Global } from "@opencode/util/global"
import { emptyCredentialNode, emptyWellknownNode } from "./config-nodes"
import { location } from "./location"
import { agentHost, host } from "../plugin/host"

const directory = AbsolutePath.make(process.argv[2]!)

const layer = AppNodeBuilder.build(LayerNode.group([Config.node, Bus.node, Agent.node, FSUtil.node, Global.node]), [
  Config.node.replace(Config.configured({ system: false })),
  Location.node.replace(Layer.succeed(Location.Service, Location.Service.of(location({ directory })))),
  Credential.node.replace(emptyCredentialNode),
  WellKnown.node.replace(emptyWellknownNode),
  Watcher.node.replace(Watcher.testLayer),
])

const program = Effect.gen(function* () {
  const config = yield* Config.Service
  const agents = yield* Agent.Service
  const entries = yield* config.entries()
  yield* ConfigAgentPlugin.Plugin.effect(host({ agent: agentHost(agents) }))
  return {
    documents: entries.flatMap((entry) => (entry.type === "document" && entry.path ? [entry.path] : [])),
    directories: entries.flatMap((entry) => (entry.type === "directory" ? [entry.path] : [])),
    agents: (yield* agents.list()).map((agent) => agent.id),
  }
})

const result = await Effect.runPromise(program.pipe(Effect.scoped, Effect.provide(layer)))
console.log(JSON.stringify(result))
process.exit(0)
