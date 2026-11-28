import path from "node:path"

/**
 * The executable that `packages/cli/script/build.ts --single` builds for a machine (`dessein-<os>-<arch>`, `.exe` on
 * Windows), under the repository `root`. `DESSEIN_BINARY` overrides it.
 */
export function hostBinary(
  root: string,
  platform: NodeJS.Platform = process.platform,
  arch: string = process.arch,
): string {
  const override = process.env["DESSEIN_BINARY"]
  if (override) return override
  const windows = platform === "win32"
  return path.join(
    root,
    "packages/cli/dist",
    `dessein-${windows ? "windows" : platform}-${arch}`,
    "bin",
    windows ? "dessein.exe" : "dessein",
  )
}
