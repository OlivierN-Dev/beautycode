import type { Plugin } from "@opencode/plugin/tui"
import type { ResolvedTheme } from "@opencode/theme/tui"
import { empty, type DesseinState } from "@dessein/plugin/state"
import { useTerminalDimensions } from "@opentui/solid"
import { SidebarScreens, type ScreensSource } from "../../dessein/screens"
import type { Story } from "./index"
import { StoryFooter } from "./footer"

const initial: DesseinState = {
  ...empty,
  screens: [
    { id: "home", mode: "persuade", step: "done", round: 1, verdict: "PASS", score: 91 },
    { id: "checkout", mode: "operate", step: "review", round: 1, verdict: "REVISE", score: 72 },
    { id: "settings", mode: "operate", step: "build", round: 0, verdict: null },
  ],
}

/** One step further for every screen not done: what successive `screen_status` calls publish. */
function advance(state: DesseinState): DesseinState {
  const steps = ["spec", "build", "render", "review", "done"] as const
  return {
    ...state,
    screens: state.screens.map((screen) => {
      const step = steps[Math.min(steps.indexOf(screen.step) + 1, steps.length - 1)]
      return { ...screen, step, verdict: step === "done" ? "PASS" : screen.verdict }
    }),
  }
}

/**
 * A fixture standing in for Dessein's RPC: `state.get` answers `start` (an `Error` makes it fail, like a server
 * without Dessein's plugin), and `emit` publishes a `state.changed`.
 */
export function screensFixture(start: DesseinState | Error = initial) {
  const handlers = new Set<(state: DesseinState) => void>()
  const latest = { value: start instanceof Error ? empty : start }
  const source: ScreensSource = {
    get: () => (start instanceof Error ? Promise.reject(start) : Promise.resolve(start)),
    onChange(handler) {
      handlers.add(handler)
      return () => handlers.delete(handler)
    },
  }
  const emit = (state: DesseinState) => {
    latest.value = state
    for (const handler of handlers) handler(state)
  }
  return { source, emit, advance: () => emit(advance(latest.value)), reset: () => emit(initial), clear: () => emit(empty) }
}

/** The sidebar, at its width in a session, fed by the fixture. */
export function ScreensStoryView(props: { theme: ResolvedTheme; fixture: ReturnType<typeof screensFixture> }) {
  return (
    <box width={42} flexShrink={0} backgroundColor={props.theme.background.raised.base} padding={1}>
      <SidebarScreens theme={props.theme} source={props.fixture.source} />
    </box>
  )
}

function ScreensStory(props: { context: Plugin.Context }) {
  const dimensions = useTerminalDimensions()
  const theme = props.context.theme
  const fixture = screensFixture()

  props.context.keymap.layer(() => ({
    commands: [
      {
        bind: "escape",
        title: "Back to storybook",
        group: "Storybook",
        run: () => props.context.ui.router.navigate({ type: "plugin", name: "storybook" }),
      },
      { bind: "n", title: "Advance every screen", group: "Storybook", run: fixture.advance },
      { bind: "x", title: "Clear screens", group: "Storybook", run: fixture.clear },
      { bind: "r", title: "Reset", group: "Storybook", run: fixture.reset },
    ],
  }))

  return (
    <box
      width={dimensions().width}
      height={dimensions().height}
      flexDirection="column"
      backgroundColor={theme.background.base}
    >
      <box flexDirection="row" flexGrow={1} paddingTop={1} paddingLeft={2} paddingRight={2}>
        <box flexGrow={1} />
        <ScreensStoryView theme={theme} fixture={fixture} />
      </box>
      <StoryFooter
        context={props.context}
        title="storybook / screens sidebar"
        message="Each key emits a state.changed event"
        controls={[
          { shortcut: "n", label: "advance" },
          { shortcut: "x", label: "clear" },
          { shortcut: "r", label: "reset" },
          { shortcut: "esc", label: "back" },
        ]}
      />
    </box>
  )
}

export const screensStory: Story = {
  id: "screens",
  title: "Screens sidebar",
  render: (context) => <ScreensStory context={context} />,
}
