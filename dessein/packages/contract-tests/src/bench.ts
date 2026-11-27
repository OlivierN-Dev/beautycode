import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { OpenCode } from "@opencode/sdk"
import { ScriptedModel, baseURL, modelID, titleModelID } from "./model"

export const providerID = "bench"

export interface StartOptions {
  /** Merged over the bench config (the simulated provider and model). */
  readonly config?: Readonly<Record<string, unknown>>
  /** Extra host options, merged over the bench defaults. */
  readonly host?: OpenCode.CreateOptions
  /**
   * Files written into the project folder before the host starts, by relative path. Files OpenCode loads at
   * activation (such as `AGENTS.md`) must be here: the bench turns the file watcher off, so later writes go unseen.
   */
  readonly files?: Readonly<Record<string, string>>
  /** Config of the scripted model in the bench provider, such as `{ limit: { context: 32_000 } }`. */
  readonly scripted?: Readonly<Record<string, unknown>>
}

export interface Bench {
  /** The in-process OpenCode host, driven through its public API. */
  readonly opencode: OpenCode.Interface
  /** The simulated model: script its turns, read the requests it received. */
  readonly model: ScriptedModel
  /** Temporary project folder, removed on close. */
  readonly directory: string
  /** URLs of every outbound request that was not for the simulated model; each one was refused. */
  readonly outbound: ReadonlyArray<string>
  /** Sends a message and waits until the session is idle. */
  readonly prompt: (sessionID: string, text: string) => Promise<void>
  /** Text of each assistant message of the session, in order. */
  readonly assistantText: (sessionID: string) => Promise<ReadonlyArray<string>>
  readonly close: () => Promise<void>
  readonly [Symbol.asyncDispose]: () => Promise<void>
}

export async function start(options: StartOptions = {}): Promise<Bench> {
  const root = await mkdtemp(path.join(tmpdir(), "dessein-bench-"))
  const directory = path.join(root, "project")
  await mkdir(directory)
  for (const [name, content] of Object.entries(options.files ?? {})) {
    const file = path.join(directory, name)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, content)
  }
  const model = new ScriptedModel()
  const outbound: string[] = []

  const fetch = async (input: Request | string | URL, init?: RequestInit) => {
    const request = new Request(input, init)
    if (request.method === "POST" && request.url === `${baseURL}/chat/completions`) return model.handle(request)
    outbound.push(request.url)
    throw new TypeError(`The contract bench refuses outbound requests: ${request.method} ${request.url}`)
  }

  const opencode = await OpenCode.create({
    models: { fetch: false },
    fs: { filewatcher: false },
    fetch,
    ...options.host,
    config: {
      directory: path.join(root, "config"),
      content: JSON.stringify({
        model: `${providerID}/${modelID}`,
        // Session titles are generated in parallel with the turn; a model of their own keeps them out of the script.
        agents: { title: { model: `${providerID}/${titleModelID}` } },
        providers: {
          [providerID]: {
            name: "Contract bench",
            package: "@opencode/ai/providers/openai-compatible",
            settings: { baseURL, apiKey: "bench" },
            models: { [modelID]: options.scripted ?? {}, [titleModelID]: {} },
          },
        },
        ...options.config,
      }),
      ...options.host?.config,
    },
  })

  const close = async () => {
    await opencode.close()
    await rm(root, { recursive: true, force: true })
  }

  try {
    await activated(opencode, directory)
  } catch (error) {
    await close()
    throw error
  }

  return {
    opencode,
    model,
    directory,
    outbound,
    prompt: async (sessionID, text) => {
      await opencode.sessions.prompt({ sessionID, text })
      await opencode.experimental.session.wait({ sessionID })
    },
    assistantText: async (sessionID) => {
      const messages = await opencode.message.list({ sessionID, order: "asc" })
      return messages.data.flatMap((message) =>
        message.type === "assistant"
          ? [message.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("")]
          : [],
      )
    },
    close,
    [Symbol.asyncDispose]: close,
  }
}

const ACTIVATION_TIMEOUT = 10_000

/**
 * A cold location activates its plugins in the background, and reads such as `agent.list` do not wait for it (only
 * session entry points do). The plugin inventory stays empty until the whole generation, internal plugins included,
 * is active; waiting for it makes every later read see Dessein's plugin, or its absence when it is disabled.
 */
async function activated(opencode: OpenCode.Interface, directory: string) {
  const deadline = Date.now() + ACTIVATION_TIMEOUT
  while ((await opencode.plugin.list({ location: { directory } })).data.length === 0) {
    if (Date.now() > deadline) throw new Error(`Plugins of ${directory} were not active after ${ACTIVATION_TIMEOUT} ms`)
    await Bun.sleep(10)
  }
}
