import { createAppFixture } from "./app"
import { createFetch, worktree } from "./tui-client"

// The shared fixture server places its project under /tmp/opencode; the home screen shows that
// path, so this render moves the project to a neutral folder.
const project = "/home/user/project"
const fixture = createFetch()

/**
 * The home screen as text: the whole app started on a fixture server with no session, the
 * default theme and designs, rendered once it is idle. The branding check scans this frame.
 */
export async function renderHomeFrame(input: { width?: number; height?: number } = {}) {
  await using app = await createAppFixture({
    width: input.width ?? 120,
    height: input.height ?? 36,
    config: { animations: false, theme: { name: "dessein" }, experimental: { "new-designs": true } },
    fetch: async (url, request) => {
      if (url.pathname === "/api/event") return undefined
      const response = await fixture.fetch(request)
      const body = (await response.text()).replaceAll(worktree, project)
      return new Response(body, { status: response.status, headers: response.headers })
    },
  })
  await app.ready
  await app.waitForFrame((frame) => frame.includes("commands"))
  await app.waitForVisualIdle()
  return app.captureCharFrame()
}
