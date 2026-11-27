// `bun run merge:upstream vX.Y.Z`: step 1 of the update procedure in dessein/PATCHES.md.
import { mergeTag } from "./merge"
import { root } from "./repo"

const tag = process.argv[2]
if (tag === undefined || !/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error("usage: bun run merge:upstream vX.Y.Z (fetch it first: git fetch upstream --tags)")
  process.exit(2)
}

// The fork's base is an upstream tag, so the newest `v*` tag reachable from HEAD is the one merged last.
const describe = Bun.spawnSync(["git", "describe", "--tags", "--abbrev=0", "--match", "v*", "HEAD"], { cwd: root })
const previous = describe.exitCode === 0 ? describe.stdout.toString().trim() : undefined
console.log(`merge: ${previous ?? "no previous tag"} -> ${tag}`)

const result = await mergeTag({ root, tag, ...(previous === undefined ? {} : { previous }) })
console.log(`merge: kept ${result.keptDeletions.length} Dessein deletion(s) upstream had changed`)
for (const file of result.keptDeletions) console.log(`  kept deleted: ${file}`)
if (result.status === "merged") {
  console.log(`merge: ${tag} merged and committed`)
  process.exit(0)
}
console.log(`merge: ${result.conflicts.length} conflict(s) to resolve by hand, then git commit:`)
for (const file of result.conflicts) console.log(`  ${file}`)
process.exit(1)
