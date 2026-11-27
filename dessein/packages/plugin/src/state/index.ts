// Screen state: only the plugin writes dessein/state.json, through the screen_status tool.
import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"
import { Effect, Schema, Semaphore } from "effect"
import { DesseinState, Mode, Round, Score, Step, Verdict, empty } from "./schema"

/** What a `screen_status` call changes on one screen. A new screen starts at round 0 with no verdict. */
export const ScreenEvent = Schema.Struct({
  mode: Schema.optionalKey(Mode),
  step: Schema.optionalKey(Step),
  round: Schema.optionalKey(Round),
  verdict: Schema.optionalKey(Schema.NullOr(Verdict)),
  score: Schema.optionalKey(Schema.NullOr(Score)),
  degraded: Schema.optionalKey(Schema.Array(Schema.String)),
  open_issues: Schema.optionalKey(Schema.Array(Schema.String)),
  accepted_by_user: Schema.optionalKey(Schema.Boolean),
})
export type ScreenEvent = typeof ScreenEvent.Type

/** A state update or a state file refused because the result would not match the state schema. */
export class InvalidState extends Schema.TaggedError<InvalidState>()("Dessein.InvalidState", {
  message: Schema.String,
}) {}

const decode = (value: unknown, what: string) =>
  Schema.decodeUnknownEffect(DesseinState)(value).pipe(
    Effect.mapError((error) => new InvalidState({ message: `${what} does not match the state schema: ${error.message}` })),
  )

/** The state after `event` on screen `id`, validated against the state schema. */
export function apply(state: DesseinState, id: string, event: ScreenEvent) {
  const index = state.screens.findIndex((screen) => screen.id === id)
  const screen = index === -1 ? { id, round: 0, verdict: null, ...event } : { ...state.screens[index], ...event, id }
  // Not yet a valid screen: a new one may lack its mode or step until `decode` checks it.
  const screens: unknown[] = [...state.screens]
  screens.splice(index === -1 ? screens.length : index, 1, screen)
  return decode({ ...state, screens }, `Screen "${id}"`)
}

/** Relative path of the state file in a project. */
export const file = path.join("dessein", "state.json")

/** Reads and writes one project's `dessein/state.json`; updates run one at a time. */
export function store(directory: string) {
  const target = path.join(directory, file)
  const lock = Semaphore.makeUnsafe(1)

  const read = Effect.tryPromise({
    try: () => readFile(target, "utf8"),
    catch: (cause) => cause,
  }).pipe(
    Effect.flatMap((text) =>
      Effect.try({ try: (): unknown => JSON.parse(text), catch: () => new InvalidState({ message: `${file} is not valid JSON` }) }),
    ),
    Effect.flatMap((value) => decode(value, file)),
    Effect.catchIf(
      (cause): cause is NodeJS.ErrnoException => cause instanceof Error && "code" in cause && cause.code === "ENOENT",
      () => Effect.succeed(empty),
    ),
  )

  // Written to a sibling file, then renamed: a reader never sees half a state.
  const write = (state: DesseinState) =>
    Effect.tryPromise(async () => {
      await mkdir(path.dirname(target), { recursive: true })
      const temporary = `${target}.${process.pid}.tmp`
      await writeFile(temporary, JSON.stringify(state, null, 2) + "\n")
      await rename(temporary, target)
    })

  return {
    /** The project's state; a project without a state file has the empty state. */
    read,
    /** Applies `event` to screen `id`, writes the new state and runs `published` with it. Nothing is written on error. */
    update: <E>(id: string, event: ScreenEvent, published: (state: DesseinState) => Effect.Effect<void, E>) =>
      lock.withPermit(
        read.pipe(
          Effect.flatMap((state) => apply(state, id, event)),
          Effect.tap(write),
          Effect.tap(published),
        ),
      ),
  }
}
