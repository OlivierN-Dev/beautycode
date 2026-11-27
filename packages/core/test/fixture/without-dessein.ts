import { Config } from "@opencode/core/config"

// Dessein patch #7: @dessein/plugin disables OpenCode's "build", "plan" and "general" agents and makes "dessein" the
// default. Upstream tests that rely on those agents add this replacement to opt out of the plugin, the same way a user
// would (`"plugins": ["-dessein"]`). Every other config source still loads as with the default Config node.
export const withoutDessein = Config.node.replace(
  Config.configured({ content: JSON.stringify({ plugins: ["-dessein"] }) }),
)
