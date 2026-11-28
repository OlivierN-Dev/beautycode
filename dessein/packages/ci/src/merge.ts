// `bun run merge:upstream <tag>`: merges an OpenCode tag (never a rebase) and keeps Dessein's deletions.
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

export type MergeResult = {
  /** "merged": the merge commit exists. "conflicts": the merge is left open for a manual resolution. */
  status: "merged" | "conflicts"
  /** Files upstream modified or added in places Dessein removed; they stay removed. */
  keptDeletions: string[]
  /** Paths still in conflict, to resolve by hand before committing. */
  conflicts: string[]
}

type Git = (args: string[]) => { code: number; out: string; err: string }

function gitIn(root: string): Git {
  return (args) => {
    const result = Bun.spawnSync(["git", ...args], { cwd: root, stdout: "pipe", stderr: "pipe" })
    return { code: result.exitCode, out: result.stdout.toString(), err: result.stderr.toString() }
  }
}

function must(git: Git, args: string[]) {
  const result = git(args)
  if (result.code !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.err.trim()}`)
  return result.out
}

function lines(text: string) {
  return text.split("\0").filter((line) => line !== "")
}

/** Unmerged paths with their two-letter status ("DU" = deleted by us, modified by them). */
function unmerged(git: Git) {
  const entries = lines(must(git, ["status", "--porcelain=v1", "-z", "--untracked-files=no"]))
  return entries
    .map((entry) => ({ code: entry.slice(0, 2), file: entry.slice(3) }))
    .filter((entry) => ["DD", "AU", "UD", "UA", "DU", "AA", "UU"].includes(entry.code))
}

function exists(git: Git, commit: string, file: string) {
  return git(["cat-file", "-e", `${commit}:${file}`]).code === 0
}

/** True when the file's nearest folder that existed at the merge base is gone from our side. */
function insideRemovedFolder(git: Git, base: string, file: string) {
  const parts = file.split("/").slice(0, -1)
  for (let depth = parts.length; depth > 0; depth--) {
    const folder = parts.slice(0, depth).join("/")
    if (exists(git, base, folder)) return !exists(git, "HEAD", folder)
  }
  return false
}

/** True when our side of the file is byte-identical to the previous upstream tag's. */
function untouchedSince(git: Git, previous: string, file: string) {
  return git(["diff", "--quiet", previous, "HEAD", "--", file]).code === 0
}

// A working tree checked out with `core.autocrlf` has CRLF lines: hunks are read with either ending, which is kept.
const versionLine = /^\s*"version": "[^"]*",?$/
const conflictHunk = /^<<<<<<< [^\r\n]*\r?\n([^\r\n]*)\r?\n=======\r?\n([^\r\n]*)\r?\n>>>>>>> [^\r\n]*(\r?\n)/gm

/**
 * Resolves a package.json whose only conflicts are its "version" line (upstream bumps it on every release)
 * with upstream's number. Returns false, leaving the file as it is, when any other line conflicts.
 */
function takeUpstreamVersion(file: string) {
  const text = readFileSync(file, "utf8")
  let other = false
  const resolved = text.replace(conflictHunk, (_hunk, ours: string, theirs: string, eol: string) => {
    if (!versionLine.test(ours) || !versionLine.test(theirs)) other = true
    return `${theirs}${eol}`
  })
  if (other || resolved.includes("<<<<<<< ")) return false
  writeFileSync(file, resolved)
  return true
}

export async function mergeTag(input: {
  root: string
  tag: string
  /** The upstream tag merged last; files Dessein never changed since then take the new tag's version. */
  previous?: string
}): Promise<MergeResult> {
  const git = gitIn(input.root)
  const message = `merge: OpenCode ${input.tag}`
  const base = must(git, ["merge-base", "HEAD", input.tag]).trim()
  const open = () => git(["rev-parse", "-q", "--verify", "MERGE_HEAD"]).code === 0
  if (open()) throw new Error(`git merge ${input.tag} did not start: a merge is already open (resolve or abort it)`)
  const merge = git(["merge", "--no-ff", "--no-commit", "--no-edit", "-m", message, input.tag])
  // A merge that stopped on conflicts still records MERGE_HEAD; without it, git refused to start.
  if (merge.code !== 0 && !open())
    throw new Error(`git merge ${input.tag} did not start: ${(merge.err || merge.out).trim()}`)

  const keptDeletions: string[] = []
  for (const entry of unmerged(git)) {
    if (entry.code !== "DU") continue
    must(git, ["rm", "-q", "--", entry.file])
    keptDeletions.push(entry.file)
  }
  const added = lines(must(git, ["diff", "--cached", "--name-only", "--diff-filter=A", "-z", "HEAD"]))
  for (const file of added) {
    if (!insideRemovedFolder(git, base, file)) continue
    must(git, ["rm", "-q", "-f", "--", file])
    keptDeletions.push(file)
  }
  keptDeletions.sort()

  // Upstream tags releases on side commits, so files we never touched can still conflict.
  for (const entry of unmerged(git)) {
    if (input.previous === undefined || entry.code !== "UU") continue
    if (!untouchedSince(git, input.previous, entry.file)) continue
    must(git, ["checkout", "--theirs", "--", entry.file])
    must(git, ["add", "--", entry.file])
  }
  for (const entry of unmerged(git)) {
    if (entry.code !== "UU" || path.basename(entry.file) !== "package.json") continue
    if (takeUpstreamVersion(path.join(input.root, entry.file))) must(git, ["add", "--", entry.file])
  }

  const conflicts = unmerged(git).map((entry) => entry.file)
  if (conflicts.length > 0) return { status: "conflicts", keptDeletions, conflicts }
  must(git, ["commit", "-q", "--no-edit", "-m", message])
  return { status: "merged", keptDeletions, conflicts }
}
