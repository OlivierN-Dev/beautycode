// `bun run ci`: exactly what the CI workflow runs.
import { plan } from "./plan"
import { readRepo, root } from "./repo"
import { run } from "./run"

const code = await run(plan(readRepo(root)), {
  root,
  exec: async (command, cwd) => Bun.spawn(command, { cwd, stdio: ["inherit", "inherit", "inherit"] }).exited,
  print: (line) => console.log(line),
})
process.exit(code)
