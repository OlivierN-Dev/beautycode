import { describe, expect, test } from "bun:test"
import path from "node:path"
import { run } from "./run"
import type { Step } from "./plan"

const steps: Step[] = [
  { name: "first", command: ["first"] },
  { name: "later", command: ["later"], skip: "not written yet" },
  { name: "second", command: ["second"], cwd: "packages/core" },
  { name: "third", command: ["third"] },
]

function recorder(failing: string[] = []) {
  const ran: Array<{ command: string[]; cwd: string }> = []
  const log: string[] = []
  return {
    ran,
    log,
    exec: async (command: string[], cwd: string) => {
      ran.push({ command, cwd })
      return failing.includes(command[0] ?? "") ? 1 : 0
    },
    print: (line: string) => log.push(line),
  }
}

describe("ci runner", () => {
  test("runs every step from the repository root or the step's folder, skipping the ones not ready", async () => {
    const io = recorder()
    expect(await run(steps, { root: "/repo", ...io })).toBe(0)
    // Paths are the platform's: `\repo\packages\core` on Windows.
    expect(io.ran).toEqual([
      { command: ["first"], cwd: path.join("/repo") },
      { command: ["second"], cwd: path.join("/repo", "packages/core") },
      { command: ["third"], cwd: path.join("/repo") },
    ])
    expect(io.log).toContain("ci: skipped later (not written yet)")
  })

  test("stops at the first failing step and fails with its exit code", async () => {
    const io = recorder(["second"])
    expect(await run(steps, { root: "/repo", ...io })).toBe(1)
    expect(io.ran.map((entry) => entry.command[0])).toEqual(["first", "second"])
    expect(io.log).toContain("ci: second failed (exit 1)")
  })
})
