import { expect, test } from "bun:test"
import { compile } from "tailwindcss"
import { exportTokens } from "./index"

// The generated theme goes through Tailwind v4's own compiler, as a user's stylesheet would import it.
test("a stylesheet importing the generated theme compiles with Tailwind v4 and token classes use the token variables", async () => {
  const result = exportTokens(await Bun.file(new URL("../fixtures/valid.tokens.json", import.meta.url)).text())
  if (!result.ok) throw new Error(JSON.stringify(result.errors))

  const loaded: string[] = []
  const compiler = await compile(`@import "./dessein/tokens.theme.css";\n@tailwind utilities;\n`, {
    base: "/project",
    loadStylesheet: async (id, base) => {
      loaded.push(id)
      return { path: `${base}/${id}`, base, content: result.theme }
    },
  })
  const css = compiler.build(["bg-surface", "text-text", "p-md", "rounded-card", "font-body", "shadow-raised"])

  expect(loaded).toEqual(["./dessein/tokens.theme.css"])
  expect(css).toMatch(/\.bg-surface \{\s*background-color: var\(--color-surface\);/)
  expect(css).toMatch(/\.text-text \{\s*color: var\(--color-text\);/)
  expect(css).toMatch(/\.p-md \{\s*padding: var\(--spacing-md\);/)
  expect(css).toMatch(/\.rounded-card \{\s*border-radius: var\(--radius-card\);/)
  expect(css).toMatch(/\.font-body \{\s*font-family: var\(--font-body\);/)
  // Tailwind emits the theme variables the classes use, with the token values.
  expect(css).toContain("--color-surface: #fafaf9;")
  expect(css).toContain("--spacing-md: 1rem;")
})
