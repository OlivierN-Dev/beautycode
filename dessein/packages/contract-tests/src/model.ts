import type { Turn } from "./script"

/** Base URL of the simulated provider. `.invalid` never resolves, so only the bench's fetch can answer it. */
export const baseURL = "https://model.invalid/v1"
/** The model every agent uses; its requests consume the script. */
export const modelID = "scripted"
/** The model of OpenCode's hidden `title` agent; answered with a fixed title, outside the script. */
export const titleModelID = "title"
export const sessionTitle = "Contract bench session"

export interface ChatMessage {
  readonly role: string
  readonly content?: unknown
  readonly tool_calls?: ReadonlyArray<unknown>
  readonly tool_call_id?: string
}

export interface ChatTool {
  readonly type: string
  readonly function: { readonly name: string; readonly description?: string; readonly parameters?: unknown }
}

/** A request the simulated model received, as OpenCode sent it on the OpenAI chat wire format. */
export interface CapturedRequest {
  readonly url: string
  readonly body: {
    readonly model: string
    readonly messages: ReadonlyArray<ChatMessage>
    readonly tools?: ReadonlyArray<ChatTool>
    readonly [key: string]: unknown
  }
  /** Text of every system message, in order. */
  readonly system: ReadonlyArray<string>
  /** Names of the tools offered to the model. */
  readonly tools: ReadonlyArray<string>
}

export class ScriptedModel {
  readonly requests: CapturedRequest[] = []
  readonly #turns: Turn[] = []

  /** Queue turns; each request the model receives consumes the next one. */
  enqueue(...turns: Turn[]) {
    this.#turns.push(...turns)
  }

  /** Answers `POST {baseURL}/chat/completions`. */
  async handle(request: Request): Promise<Response> {
    const body = parseBody(await request.json())
    if (body.model === titleModelID) return stream({ text: sessionTitle })
    this.requests.push({
      url: request.url,
      body,
      system: body.messages.filter((message) => message.role === "system").map((message) => textOf(message.content)),
      tools: (body.tools ?? []).map((tool) => tool.function.name),
    })
    const turn = this.#turns.shift()
    // 400 is not retried, so an unscripted request fails the turn at once instead of hanging the test.
    if (!turn)
      return Response.json(
        { error: { message: `The scripted model has no turn left for request ${this.requests.length}` } },
        { status: 400 },
      )
    return stream(turn)
  }
}

const stream = (turn: Turn) => new Response(sse(turn), { headers: { "content-type": "text/event-stream" } })

function sse(turn: Turn): string {
  const chunks: Record<string, unknown>[] = []
  if (turn.text !== undefined)
    chunks.push({ choices: [{ index: 0, delta: { role: "assistant", content: turn.text } }] })
  const calls = turn.toolCalls ?? []
  calls.forEach((call, index) =>
    chunks.push({
      choices: [
        {
          index: 0,
          delta: {
            tool_calls: [
              {
                index,
                id: `call_${index + 1}`,
                type: "function",
                function: { name: call.name, arguments: JSON.stringify(call.input) },
              },
            ],
          },
        },
      ],
    }),
  )
  chunks.push({ choices: [{ index: 0, delta: {}, finish_reason: calls.length > 0 ? "tool_calls" : "stop" }] })
  chunks.push({ choices: [], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } })
  const frames = chunks.map(
    (chunk) => `data: ${JSON.stringify({ id: "chatcmpl-bench", object: "chat.completion.chunk", ...chunk })}\n\n`,
  )
  return frames.join("") + "data: [DONE]\n\n"
}

function parseBody(value: unknown): CapturedRequest["body"] {
  if (!isRecord(value) || typeof value.model !== "string" || !Array.isArray(value.messages))
    throw new Error("The scripted model received a request that is not an OpenAI chat completion")
  return value as CapturedRequest["body"]
}

function textOf(content: unknown): string {
  if (typeof content === "string") return content
  if (Array.isArray(content))
    return content.map((part) => (isRecord(part) && typeof part.text === "string" ? part.text : "")).join("")
  return ""
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}
