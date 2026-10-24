// Fails when src/ breaks the architecture documented in AGENTS.md. Run: pnpm check:arch
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'src')
const quiet = process.argv.includes('--quiet')
const errors = []
const fail = (file, msg) => errors.push(`${file}: ${msg}`)

const REQUIRED = [
  'index.ts',
  'types/index.ts',
  'components/index.ts',
  'api/keys.ts',
  'api/service.ts',
  'api/mappers.ts',
  'api/queries.ts',
  'api/mutations.ts',
]
const FORBIDDEN_DEPS = [
  '@reduxjs/toolkit', 'redux', 'react-redux', 'swr', 'mobx', 'jotai', 'recoil', 'valtio',
  'styled-components', '@emotion/react', '@emotion/styled', 'moment', 'next', 'react-router-dom',
  '@mui/material', '@chakra-ui/react', 'antd',
]

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

const posix = (p) => p.split(sep).join('/')
const files = walk(src).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('routeTree.gen.ts'))
const IMPORT_RE =
  /(?:import|export)\s[^'";]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g

for (const file of files) {
  const rel = posix(relative(src, file))
  const owner = rel.match(/^features\/([^/]+)\//)?.[1]
  const text = readFileSync(file, 'utf8')

  for (const m of text.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2] ?? m[3]
    let target = null
    if (spec.startsWith('@/') || spec.startsWith('#/')) target = spec.slice(2)
    else if (spec.startsWith('.')) target = posix(relative(src, resolve(dirname(file), spec)))
    target = target?.replace(/\.(ts|tsx)$/, '') ?? null

    if (spec === 'axios' && rel !== 'shared/lib/api-client.ts')
      fail(rel, `imports axios; use apiClient from @/shared/lib/api-client (configured once)`)

    if (!target) continue

    const targetFeature = target.match(/^features\/([^/]+)(\/.*)?$/)
    if (targetFeature) {
      const [, name, deep] = targetFeature
      if (owner && name !== owner) fail(rel, `imports feature "${name}"; features are self-contained, move shared code to src/shared`)
      if (rel.startsWith('shared/')) fail(rel, `shared/ must not import from features/ ("${spec}")`)
      if (rel.startsWith('routes/') && deep) fail(rel, `routes import a feature through its barrel only: @/features/${name}`)
    }

    if (target === 'shared/lib/api-client' && !/^features\/[^/]+\/api\/service\.ts$/.test(rel))
      fail(rel, `apiClient may only be used in features/<feature>/api/service.ts`)
  }

  if (rel !== 'shared/lib/api-client.ts' && /\bfetch\(/.test(text))
    fail(rel, `raw fetch(); go through apiClient in a service.ts`)
}

// naming, tokens, storage
for (const file of files) {
  const rel = posix(relative(src, file))
  const name = rel.split('/').at(-1)
  const text = readFileSync(file, 'utf8')
  const isUi = rel.startsWith('shared/components/ui/')
  const isRoute = rel.startsWith('routes/')
  const isIntegration = rel.startsWith('integrations/')
  if (!isUi && !isRoute && !isIntegration && rel !== 'router.tsx' && rel !== 'start.ts') {
    const inComponents = /(^|\/)components\//.test(rel)
    if (inComponents && name !== 'index.ts' && !/^[A-Z][A-Za-z0-9]*\.tsx$/.test(name))
      fail(rel, 'components are PascalCase.tsx (plus index.ts)')
    if (!inComponents && !/^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z]+)?\.tsx?$/.test(name))
      fail(rel, 'non-component files are kebab-case')
    if (/(^|\/)hooks\//.test(rel) && !name.startsWith('use-')) fail(rel, 'hook files start with use-')
    if (/(^|\/)stores\//.test(rel) && !name.endsWith('-store.ts')) fail(rel, 'store files end with -store.ts')
  }
  if (file.endsWith('.tsx') && !isUi) {
    if (/['"`\s\[]#[0-9a-fA-F]{3,8}\b/.test(text) || /\b(rgb|rgba|hsl|hsla|oklch)\(/.test(text))
      fail(rel, 'colour literal; use mcoli-ui token classes')
    if (/\bdark:(bg|text|border|ring|fill|stroke)-/.test(text))
      fail(rel, 'no dark: colour overrides; tokens switch on the .dark class')
  }
  if (/\b(localStorage|sessionStorage)\b/.test(text) && !rel.startsWith('shared/lib/'))
    fail(rel, 'browser storage is touched in src/shared/lib only')
}

const MUST_HAVE_TEST = []
for (const file of files) {
  const rel = posix(relative(src, file))
  if (/^features\/[^/]+\/api\/mappers\.ts$/.test(rel) || rel === 'shared/lib/api-client.ts')
    MUST_HAVE_TEST.push(rel)
}
for (const rel of MUST_HAVE_TEST) {
  const testFile = join(root, 'tests', rel.replace(/\.ts$/, '.test.ts'))
  if (!existsSync(testFile)) fail(rel, `missing tests/${posix(relative(join(root, 'tests'), testFile))}`)
}

const featuresDir = join(src, 'features')
if (existsSync(featuresDir)) {
  for (const name of readdirSync(featuresDir)) {
    if (!statSync(join(featuresDir, name)).isDirectory()) {
      fail(`features/${name}`, 'loose file in features/; every feature is a folder')
      continue
    }
    for (const req of REQUIRED)
      if (!existsSync(join(featuresDir, name, req))) fail(`features/${name}`, `missing ${req}`)
  }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }))
  if (FORBIDDEN_DEPS.includes(dep)) fail('package.json', `"${dep}" is outside the chosen stack (see AGENTS.md "Stack")`)

for (const name of ['tailwind.config.ts', 'tailwind.config.js', 'tailwind.config.cjs'])
  if (existsSync(join(root, name))) fail(name, 'Tailwind v4 is configured in CSS (@theme); no JS config')

if (errors.length) {
  console.error(`Architecture check failed (${errors.length}):\n- ${errors.join('\n- ')}\nRules: guides/frontend/`)
  process.exit(1)
}
if (!quiet) console.log('Architecture check passed')
