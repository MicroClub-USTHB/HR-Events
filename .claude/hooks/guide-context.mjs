// PreToolUse (Edit/Write): tell the model which guides govern the file it is about to change. Once per guide set per session.
import { existsSync, writeFileSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'

const input = JSON.parse(readFileSync(0, 'utf8'))
const file = input.tool_input?.file_path
if (!file) process.exit(0)

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const rel = relative(projectDir, resolve(projectDir, file)).split('\\').join('/')

const b = 'guides/backend/'
const f = 'guides/frontend/'
const rules = [
  [/^apps\/api\/src\/modules\/[^/]+\/repositories\//, [`${b}repository-pattern.md`, `${b}database-drizzle.md`]],
  [/^apps\/api\/src\/modules\/[^/]+\/tables\//, [`${b}database-drizzle.md`]],
  [/^apps\/api\/(drizzle\/|drizzle\.config)/, [`${b}database-drizzle.md`]],
  [/^apps\/api\/src\/.*\/dtos\//, [`${b}dto-validation.md`]],
  [/^apps\/api\/src\/.*(exceptions\/|status-code\.enum)/, [`${b}exceptions-status-codes.md`]],
  [/^apps\/api\/src\/(.*\.module\.ts|router\/)/, [`${b}nest-wiring.md`, `${b}architecture.md`]],
  [/^apps\/api\/src\/.*(controllers\/|services\/)/, [`${b}http-routing.md`, `${b}architecture.md`]],
  [/^apps\/api\/src\/(configs\/|app\/dtos\/app\.env)/, [`${b}config-env.md`]],
  [/^apps\/api\/test\//, [`${b}testing.md`]],
  [/^apps\/api\/src\//, [`${b}architecture.md`, `${b}naming.md`, `${b}code-style.md`]],
  [/^packages\/contracts\//, [`${b}dto-validation.md`, `${f}data-layer.md`]],
  [/^apps\/web\/src\/features\/[^/]+\/api\//, [`${f}data-layer.md`, `${f}state-management.md`]],
  [/^apps\/web\/src\/(features\/[^/]+\/stores\/|shared\/stores\/)/, [`${f}state-management.md`]],
  [/^apps\/web\/src\/features\//, [`${f}feature-modules.md`, `${f}architecture.md`]],
  [/^apps\/web\/src\/routes\//, [`${f}routing.md`, `${f}tanstack-skills.md`]],
  [/^apps\/web\/src\/shared\/(components|styles)\//, [`${f}ui-mcoli.md`]],
  [/^apps\/web\/src\/shared\/lib\/api-client/, [`${f}data-layer.md`]],
  [/^apps\/web\/tests\//, [`${f}testing.md`]],
  [/^apps\/web\/src\//, [`${f}architecture.md`, `${f}naming-and-style.md`]],
  [/^(guides\/|AGENTS\.md|CLAUDE\.md|apps\/[^/]+\/(AGENTS|CLAUDE)\.md|\.claude\/|\.opencode\/)/, ['guides/general/ai-workflow.md']],
]

const hit = rules.find(([pattern]) => pattern.test(rel))
if (!hit) process.exit(0)

const guides = hit[1]
const marker = join(tmpdir(), `hr-event-guides-${input.session_id ?? 'session'}-${guides.join('+').replace(/\//g, '_')}`)
if (existsSync(marker)) process.exit(0)
writeFileSync(marker, '')

const message =
  `Editing ${rel}. Guides that govern it (read them if you have not this session): ${guides.join(', ')}. ` +
  'Rules are checked automatically (check:arch, oxlint, tsc, tests); scope is phase 1 of the spec only; generators, not hand-made folders.'
process.stdout.write(
  JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: message } }),
)
