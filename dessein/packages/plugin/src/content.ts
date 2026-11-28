/// <reference path="./markdown.d.ts" />
// Product content, embedded at build time: Bun inlines each text import into the bundle and the compiled binary,
// so nothing is read from the installation directory at runtime (PROMPTS.md, "rules embedded in my installed version").
import artDirector from "../../../agents/art-director.md" with { type: "text" }
import critic from "../../../agents/critic.md" with { type: "text" }
import dessein from "../../../agents/dessein.md" with { type: "text" }
import desseinPlan from "../../../agents/dessein-plan.md" with { type: "text" }
import reviewer from "../../../agents/reviewer.md" with { type: "text" }
import uiBuilder from "../../../agents/ui-builder.md" with { type: "text" }
import uxArchitect from "../../../agents/ux-architect.md" with { type: "text" }
import codeQuality from "../../../rules/code-quality.md" with { type: "text" }
import craftFloor from "../../../rules/craft-floor.md" with { type: "text" }
import security from "../../../rules/security.md" with { type: "text" }
import shipping from "../../../rules/shipping.md" with { type: "text" }
import slopTells from "../../../rules/slop-tells.md" with { type: "text" }
import uxPrinciples from "../../../rules/ux-principles.md" with { type: "text" }
import directionTemplate from "../../../directions/_template.md" with { type: "text" }
import contemporaryBrutalist from "../../../directions/contemporary-brutalist.md" with { type: "text" }
import swissEditorial from "../../../directions/swiss-editorial.md" with { type: "text" }
import warmCraft from "../../../directions/warm-craft.md" with { type: "text" }
import brief from "../../../templates/BRIEF.md" with { type: "text" }
import decisions from "../../../templates/DECISIONS.md" with { type: "text" }
import design from "../../../templates/DESIGN.md" with { type: "text" }
import screens from "../../../templates/SCREENS.md" with { type: "text" }
import desseinSchema from "../../../templates/dessein.schema.json" with { type: "text" }
import stateSchema from "../../../templates/state.schema.json" with { type: "text" }

// A Windows checkout with `core.autocrlf` gives CRLF files; parsers and copied templates expect LF.
const lf = (text: string): string => text.replaceAll("\r\n", "\n")

/** Agent files of `dessein/agents/`, by agent id. `backend.md` is not embedded: the back end waits for v1 (Q31). */
export const agents = {
  dessein: lf(dessein),
  "dessein-plan": lf(desseinPlan),
  "art-director": lf(artDirector),
  "ux-architect": lf(uxArchitect),
  "ui-builder": lf(uiBuilder),
  critic: lf(critic),
  reviewer: lf(reviewer),
} as const
export type AgentID = keyof typeof agents

/** Rule files of `dessein/rules/` (FORMAT.md is for humans and never embedded). */
export const rules = {
  "code-quality": lf(codeQuality),
  "craft-floor": lf(craftFloor),
  security: lf(security),
  shipping: lf(shipping),
  "slop-tells": lf(slopTells),
  "ux-principles": lf(uxPrinciples),
} as const
export type RuleFile = keyof typeof rules

/** Direction files of `dessein/directions/`, by slug; `_template` is the format a new direction follows. */
export const directions = {
  _template: lf(directionTemplate),
  "contemporary-brutalist": lf(contemporaryBrutalist),
  "swiss-editorial": lf(swissEditorial),
  "warm-craft": lf(warmCraft),
} as const
export type DirectionFile = keyof typeof directions

// TypeScript types a JSON import as its parsed value even with `type: "text"`; Bun gives the file's text.
function jsonText(content: unknown): string {
  if (typeof content !== "string") throw new TypeError("a JSON template was not imported as text")
  return content
}

/** Files of `dessein/templates/`, by the name they take when copied into a user's project. */
export const templates = {
  "BRIEF.md": lf(brief),
  "DECISIONS.md": lf(decisions),
  "DESIGN.md": lf(design),
  "SCREENS.md": lf(screens),
  "dessein.schema.json": lf(jsonText(desseinSchema)),
  "state.schema.json": lf(jsonText(stateSchema)),
} as const
export type TemplateFile = keyof typeof templates
