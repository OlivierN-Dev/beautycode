import path from "node:path"
import type { Step } from "./plan"

export type RunIO = {
  /** Absolute path of the repository root. */
  root: string
  /** Runs a command in `cwd` and resolves with its exit code. */
  exec: (command: string[], cwd: string) => Promise<number>
  print: (line: string) => void
}

/** Runs the steps in order and stops at the first failure. Resolves with the exit code for the process. */
export async function run(steps: Step[], io: RunIO): Promise<number> {
  for (const step of steps) {
    if (step.skip !== undefined) {
      io.print(`ci: skipped ${step.name} (${step.skip})`)
      continue
    }
    io.print(`ci: ${step.name}: ${step.command.join(" ")}`)
    const code = await io.exec(step.command, path.join(io.root, step.cwd ?? ""))
    if (code !== 0) {
      io.print(`ci: ${step.name} failed (exit ${code})`)
      return code
    }
  }
  io.print("ci: all steps passed")
  return 0
}
