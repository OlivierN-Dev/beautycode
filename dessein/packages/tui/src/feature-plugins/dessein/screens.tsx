import { Plugin } from "@opencode/plugin/tui"
import type { ResolvedTheme } from "@opencode/theme/tui"
import { Definition } from "@dessein/plugin/rpc"
import { empty, type DesseinState } from "@dessein/plugin/state"
import { createSignal, For, onCleanup, Show } from "solid-js"

/** Where the sidebar reads the screens' state: the project's state once, then every change. */
export type ScreensSource = {
  get(): Promise<DesseinState>
  /** Calls `handler` with the full state after each change; returns the unsubscribe. */
  onChange(handler: (state: DesseinState) => void): () => void
}

/**
 * The source behind Dessein's RPC: `state.get` in the session's project, then the `state.changed` events published
 * in that same project (another project's events carry another location).
 */
export function rpcSource(context: Plugin.Context, sessionID: string): ScreensSource {
  const rpc = context.client.rpc(Definition)
  const directory = () => context.data.session.get(sessionID)?.location.directory
  return {
    get() {
      const current = directory()
      return rpc["state.get"]({}, current ? { location: { directory: current } } : undefined)
    },
    onChange: (handler) =>
      rpc.events.on("state.changed", (event) => {
        if (event.location.directory === directory()) handler(event.data)
      }),
  }
}

/**
 * The screens of the pipeline with their step and verdict. Provisional content: the real design is phase 2.
 * A project without `dessein/state.json`, or a server that cannot answer, shows the empty state.
 */
export function SidebarScreens(props: { theme: ResolvedTheme; source: ScreensSource }) {
  const [state, setState] = createSignal<DesseinState>(empty)
  // A change that arrives while the first read is in flight is newer than its reply.
  const changed = { value: false }
  onCleanup(
    props.source.onChange((next) => {
      changed.value = true
      setState(next)
    }),
  )
  props.source.get().then(
    (next) => {
      if (!changed.value) setState(next)
    },
    () => undefined,
  )
  const width = () => Math.max(0, ...state().screens.map((screen) => screen.id.length))

  return (
    <box>
      <text fg={props.theme.text.base}>
        <b>Screens</b>
      </text>
      <Show
        when={state().screens.length > 0}
        fallback={<text fg={props.theme.text.muted}>No screens yet</text>}
      >
        <For each={state().screens}>
          {(screen) => (
            <text fg={props.theme.text.muted} wrapMode="none">
              {screen.id.padEnd(width())} {screen.step.padEnd(6)} {screen.verdict ?? "—"}
            </text>
          )}
        </For>
      </Show>
    </box>
  )
}

export default Plugin.define({
  id: "dessein.sidebar.screens",
  setup(context) {
    context.ui.slot({
      replace: "sidebar.content",
      render: (input) => <SidebarScreens theme={context.theme} source={rpcSource(context, input.sessionID)} />,
    })
  },
})
