// Product content, embedded at build time: Bun inlines each text import into the bundle and the compiled binary,
// so nothing is read from the installation directory at runtime (PROMPTS.md, "rules embedded in my installed version").
import artDirector from "../../../agents/art-director.md" with { type: "text" }
import critic from "../../../agents/critic.md" with { type: "text" }
import dessein from "../../../agents/dessein.md" with { type: "text" }
import reviewer from "../../../agents/reviewer.md" with { type: "text" }
import uiBuilder from "../../../agents/ui-builder.md" with { type: "text" }
import uxArchitect from "../../../agents/ux-architect.md" with { type: "text" }
import codeQuality from "../../../rules/code-quality.md" with { type: "text" }
import craftFloor from "../../../rules/craft-floor.md" with { type: "text" }
import security from "../../../rules/security.md" with { type: "text" }
import shipping from "../../../rules/shipping.md" with { type: "text" }
import slopTells from "../../../rules/slop-tells.md" with { type: "text" }
import uxPrinciples from "../../../rules/ux-principles.md" with { type: "text" }

/** Agent files of `dessein/agents/`, by agent id. `backend.md` is not embedded: the back end waits for v1 (Q31). */
export const agents = {
  dessein,
  "art-director": artDirector,
  "ux-architect": uxArchitect,
  "ui-builder": uiBuilder,
  critic,
  reviewer,
} as const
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
