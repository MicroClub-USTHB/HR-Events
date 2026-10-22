// PreToolUse: refuse edits to generated files, the spec and the AI guardrails themselves.
import { readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
const file = input.tool_input?.file_path
if (!file) process.exit(0)

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const rel = relative(projectDir, resolve(projectDir, file)).split('\\').join('/')

const rules = [
  [/(^|\/)routeTree\.gen\.ts$/, 'routeTree.gen.ts is generated. Add or rename a route file, then run `pnpm --filter @hr-event/web generate-routes`.'],
  [/(^|\/)pnpm-lock\.yaml$/, 'Do not edit the lockfile by hand. Use `pnpm add/remove`.'],
  [/^docs\//, 'docs/ holds the approved specification and is read-only. Ask the user to change it.'],
  [/(^|\/)tailwind\.config\.[cm]?[jt]s$/, 'Tailwind v4 is configured in CSS (@theme in src/shared/styles/globals.css). Do not create a JS config.'],
  [/^\.claude\/(hooks\/|settings\.json)|^\.intent\/|^\.githooks\//, 'The AI guardrails are protected. If one is wrong, tell the user instead of editing it.'],
  [/^(scripts\/check-ai-environment\.mjs|apps\/[^/]+\/scripts\/check-architecture\.mjs|apps\/[^/]+\/\.oxlintrc\.json)$/, 'Checkers and lint config are guardrails. If a rule is wrong, tell the user instead of editing it.'],
]

for (const [pattern, message] of rules) {
  if (pattern.test(rel)) {
    console.error(`Blocked edit to ${rel}: ${message}`)
    process.exit(2)
  }
}
