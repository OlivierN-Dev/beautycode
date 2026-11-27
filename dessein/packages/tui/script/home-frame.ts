// Prints the home screen rendered as text (run from this package so bunfig.toml preloads OpenTUI's Solid
// transform). Used by the branding check: `bun script/home-frame.ts`.
import "../test/preload"
import { renderHomeFrame } from "../test/fixture/home-frame"

const frame = await renderHomeFrame()
process.stdout.write(frame)
process.exit(0)
