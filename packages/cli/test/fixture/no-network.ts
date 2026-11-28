// Preloaded by dessein-upgrade.test.ts: any request through the global fetch is reported and refused.
const refuse = (input: string | URL | Request) => {
  const url = input instanceof Request ? input.url : String(input)
  console.error(`NETWORK ${url}`)
  return Promise.reject(new Error(`network request refused in test: ${url}`))
}
globalThis.fetch = Object.assign(refuse, { preconnect: () => {} })
