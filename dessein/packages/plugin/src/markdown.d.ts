declare module "*.md" {
  const content: string
  export default content
}

// JSON templates imported with `type: "text"`. A project that resolves JSON modules types them as their parsed value
// instead, which `jsonText` in content.ts checks at runtime.
declare module "*.schema.json" {
  const content: string
  export default content
}
