// Dessein patch #4: users set DESSEIN_X; the code keeps reading OPENCODE_X. Imported first by the entry point, so
// modules that read the environment while loading already see the translated names.

const prefix = "DESSEIN_"

/** Copies every `DESSEIN_X` to `OPENCODE_X` unless `OPENCODE_X` is already set, even to an empty string. */
export function translate(env: NodeJS.ProcessEnv) {
  for (const [name, value] of Object.entries(env)) {
    if (!name.startsWith(prefix) || name === prefix || value === undefined) continue
    const target = `OPENCODE_${name.slice(prefix.length)}`
    if (env[target] === undefined) env[target] = value
  }
}

translate(process.env)

export * as DesseinEnv from "./dessein-env"
