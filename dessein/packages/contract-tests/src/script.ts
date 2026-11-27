/** One scripted model turn: what the simulated model answers to the next request it receives. */
export interface Turn {
  readonly text?: string
  readonly toolCalls?: ReadonlyArray<ToolCall>
}

export interface ToolCall {
  readonly name: string
  readonly input: Readonly<Record<string, unknown>>
}

/** A turn that answers with plain text and ends the step. */
export const text = (value: string): Turn => ({ text: value })

/** A turn that calls one tool; the server runs it and sends the result back in a new request. */
export const toolCall = (name: string, input: Readonly<Record<string, unknown>> = {}): Turn => ({
  toolCalls: [{ name, input }],
})
