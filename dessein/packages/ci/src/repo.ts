import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { patchTests } from "./patch-tests"
import type { Repo } from "./plan"

export const root = path.resolve(import.meta.dir, "../../../..")

function scriptsOf(file: string): Record<string, string> {
  if (!existsSync(file)) return {}
  const json: unknown = JSON.parse(readFileSync(file, "utf8"))
  if (typeof json !== "object" || json === null || !("scripts" in json)) return {}
  const scripts = json.scripts
  if (typeof scripts !== "object" || scripts === null) return {}
  return Object.fromEntries(
    Object.entries(scripts).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  )
}

/** Reads what the ci plan needs from the repository at `dir`. */
export function readRepo(dir: string): Repo {
  return {
    scripts: scriptsOf(path.join(dir, "package.json")),
    patches: readFileSync(path.join(dir, "dessein/PATCHES.md"), "utf8"),
    typecheckable: (pkg) => "typecheck" in scriptsOf(path.join(dir, pkg, "package.json")),
    patchTests,
  }
}
