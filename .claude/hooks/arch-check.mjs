// PostToolUse (Edit/Write): after an edit, run the architecture check for the app that changed and feed violations back.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
const file = (input.tool_input?.file_path ?? '').split('\\').join('/')
const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()

const checks = []
if (file.includes('apps/web/')) checks.push('apps/web/scripts/check-architecture.mjs')
if (file.includes('apps/api/')) checks.push('apps/api/scripts/check-architecture.mjs')
if (/\/(guides|\.claude|\.opencode)\/|AGENTS\.md|CLAUDE\.md|\.env\.example|status-code\.enum|tsconfig\.json/.test(file)) {
  checks.push('scripts/check-ai-environment.mjs')
}

const failures = []
for (const script of checks) {
  const result = spawnSync('node', [join(projectDir, script), '--quiet'], { encoding: 'utf8' })
  if (result.status !== 0) failures.push(result.stderr || result.stdout)
}
if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(2)
}
