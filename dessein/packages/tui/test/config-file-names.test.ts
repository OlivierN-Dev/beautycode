import { expect, test } from "bun:test"
import path from "node:path"

const src = path.join(import.meta.dir, "..", "src")
// OpenCode's config file and project folder, as a user would read them. Paths that merely end in
// `opencode.json` (the bundled theme assets) are not config names, hence the lookbehind.
const names = [/(?<![\w./-])opencode\.jsonc?\b/, /(?<![\w-])\.opencode[/"'`]/]

test("TUI sources name Dessein's config files, not OpenCode's", async () => {
  const found: string[] = []
  for await (const file of new Bun.Glob("**/*.{ts,tsx}").scan({ cwd: src })) {
    const lines = (await Bun.file(path.join(src, file)).text()).split("\n")
    lines.forEach((line, index) => {
      if (names.some((name) => name.test(line))) found.push(`src/${file}:${index + 1}: ${line.trim()}`)
    })
  }
  expect(found).toEqual([])
})
