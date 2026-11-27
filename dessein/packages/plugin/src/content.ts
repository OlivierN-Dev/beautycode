// Product content, embedded at build time: Bun inlines each text import into the bundle and the compiled binary,
// so nothing is read from the installation directory at runtime (PROMPTS.md, "rules embedded in my installed version").
import dessein from "../../../agents/dessein.md" with { type: "text" }
import codeQuality from "../../../rules/code-quality.md" with { type: "text" }
import craftFloor from "../../../rules/craft-floor.md" with { type: "text" }
import security from "../../../rules/security.md" with { type: "text" }
import shipping from "../../../rules/shipping.md" with { type: "text" }
import slopTells from "../../../rules/slop-tells.md" with { type: "text" }
import uxPrinciples from "../../../rules/ux-principles.md" with { type: "text" }

/** Agent files of `dessein/agents/`, by agent id. */
export const agents = { dessein } as const
export type AgentID = keyof typeof agents

/** Rule files of `dessein/rules/` (FORMAT.md is for humans and never embedded). */
export const rules = {
  "code-quality": codeQuality,
  "craft-floor": craftFloor,
  security,
  shipping,
  "slop-tells": slopTells,
  "ux-principles": uxPrinciples,
} as const
export type RuleFile = keyof typeof rules
