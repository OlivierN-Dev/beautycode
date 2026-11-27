export * as ConfigDefaults from "./defaults.js"

import { Info } from "@opencode/schema/config"

// Dessein patch #6: nothing about the user leaves the machine by default. The host loads these settings as a
// path-less document below every other config source, so any user, project or managed setting replaces them, and
// `dessein debug config` shows them. The browser plugin needs the desktop app, so it cannot work in a terminal.
export const info = new Info({
  update: "disable",
  share: "disabled",
  automations: false,
  plugins: ["-opencode.browser"],
})
