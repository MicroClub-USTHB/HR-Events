// Verifies the guides / AGENTS.md / agents / commands / skills / hooks / checkers agree with each other and with the repo.
// Run: pnpm check:ai. Rules: guides/general/ai-workflow.md
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');
const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);
const posix = (p) => p.split(sep).join('/');
const read = (p) => readFileSync(join(root, p), 'utf8');
const exists = (p) => existsSync(join(root, p));

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.turbo', '.output', '.tanstack', 'coverage']);
function walk(dir) {
    const abs = join(root, dir);
    if (!existsSync(abs)) return [];
    return readdirSync(abs).flatMap((name) => {
        if (SKIP_DIRS.has(name)) return [];
        const rel = posix(join(dir, name));
        return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
    });
}

const docs = [
    ...walk('guides'),
    ...walk('.claude').filter((f) => f.endsWith('.md')),
    ...walk('.opencode').filter((f) => f.endsWith('.md')),
    'AGENTS.md', 'CLAUDE.md', 'README.md', '.github/copilot-instructions.md',
    'apps/web/AGENTS.md', 'apps/web/CLAUDE.md', 'apps/api/AGENTS.md', 'apps/api/CLAUDE.md',
].filter((f) => f.endsWith('.md') && exists(f));

const ROOTS = ['apps/', 'packages/', 'guides/', 'docs/', '.claude/', '.opencode/', '.githooks/', '.github/', 'scripts/'];
const PNPM_BUILTINS = new Set([
    'add', 'install', 'i', 'exec', 'dlx', 'up', 'update', 'remove', 'rm', 'run', 'why', 'outdated', 'approve',
    'audit', 'store', 'list', 'ls', 'turbo', 'prune', 'link', 'patch', 'rebuild', 'create', 'init', 'config', '-r',
    '-s', '--filter', 'approve-builds', 'self-update', 'env',
]);

const pkgScripts = new Map();
for (const f of ['package.json', ...walk('apps').filter((p) => /^apps\/[^/]+\/package\.json$/.test(p)), ...walk('packages').filter((p) => /^packages\/[^/]+\/package\.json$/.test(p))]) {
    const pkg = JSON.parse(read(f));
    pkgScripts.set(pkg.name, new Set(Object.keys(pkg.scripts ?? {})));
}
const rootScripts = pkgScripts.get('hr-event') ?? new Set();

// 1-3: links, paths, scripts
for (const file of docs) {
    const text = read(file);
    const dir = dirname(file);

    for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
        const target = m[1];
        if (/^(https?:|mailto:|#)/.test(target)) continue;
        const path = target.split('#')[0];
        if (path && !existsSync(resolve(join(root, dir), decodeURIComponent(path)))) fail(file, `broken link "${target}"`);
    }

    for (const m of text.matchAll(/`([^`\n]+)`/g)) {
        const token = m[1].trim();
        if (!ROOTS.some((r) => token.startsWith(r))) continue;
        if (/[*<>{}…]|\.\.\./.test(token) || token.includes(' --')) continue;
        const clean = token.replace(/[.,:;]+$/, '').replace(/\/$/, '');
        if (!exists(clean)) fail(file, `references missing path \`${token}\``);
    }

    const code = [...text.matchAll(/```[\s\S]*?```|`[^`\n]+`/g)].map((x) => x[0]).join('\n');
    for (const m of code.matchAll(/pnpm\s+(?:-s\s+)?--filter\s+(\S+)\s+(?:run\s+)?([\w:.-]+)/g)) {
        const scripts = pkgScripts.get(m[1]);
        if (!scripts) fail(file, `unknown package "${m[1]}" in "${m[0]}"`);
        else if (!scripts.has(m[2]) && !PNPM_BUILTINS.has(m[2])) fail(file, `script "${m[2]}" does not exist in ${m[1]} ("${m[0]}")`);
    }
    for (const m of code.matchAll(/(?<![\w-])pnpm\s+(?:-s\s+)?(?!--filter)([\w:.-]+)/g)) {
        const word = m[1];
        if (PNPM_BUILTINS.has(word) || /^[-.]/.test(word)) continue;
        if (!rootScripts.has(word)) fail(file, `"pnpm ${word}" is not a root script (use --filter for package scripts)`);
    }
}

// 4: mirrors and front matter
function frontMatter(text) {
    const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (!m) return null;
    const fields = {};
    for (const line of m[1].split('\n')) {
        const kv = line.match(/^([\w-]+):\s*(.*)$/);
        if (kv) fields[kv[1]] = kv[2];
    }
    return { fields, body: m[2].trim() };
}
const kinds = ['agents', 'commands'];
for (const kind of kinds) {
    const claude = walk(`.claude/${kind}`).map((f) => basename(f));
    const open = walk(`.opencode/${kind}`).map((f) => basename(f));
    for (const f of claude) if (!open.includes(f)) fail(`.opencode/${kind}/${f}`, 'missing mirror of .claude');
    for (const f of open) if (!claude.includes(f)) fail(`.claude/${kind}/${f}`, 'missing mirror of .opencode');
    for (const f of claude.filter((x) => open.includes(x))) {
        const a = frontMatter(read(`.claude/${kind}/${f}`));
        const b = frontMatter(read(`.opencode/${kind}/${f}`));
        if (!a || !b) { fail(`.claude/${kind}/${f}`, 'missing front matter'); continue; }
        if (a.body !== b.body) fail(`.claude/${kind}/${f}`, 'body differs from the .opencode mirror');
        if (!a.fields.description) fail(`.claude/${kind}/${f}`, 'front matter needs description');
        if (kind === 'agents') {
            if (a.fields.name !== basename(f, '.md')) fail(`.claude/agents/${f}`, 'front matter name must equal the file name');
            if (!a.fields.tools) fail(`.claude/agents/${f}`, 'front matter needs tools');
            if (b.fields.mode !== 'subagent') fail(`.opencode/agents/${f}`, 'front matter needs mode: subagent');
        }
    }
}
const claudeSkills = walk('.claude/skills').filter((f) => f.endsWith('SKILL.md'));
const openSkills = walk('.opencode/skills').filter((f) => f.endsWith('SKILL.md'));
for (const f of claudeSkills) {
    const twin = f.replace('.claude/', '.opencode/');
    if (!exists(twin)) { fail(f, 'missing .opencode mirror'); continue; }
    if (read(f) !== read(twin)) fail(f, 'differs from the .opencode mirror');
    const fm = frontMatter(read(f));
    const folder = basename(dirname(f));
    if (!fm || fm.fields.name !== folder || !fm.fields.description) fail(f, `front matter needs name: ${folder} and a description`);
}
for (const f of openSkills) if (!exists(f.replace('.opencode/', '.claude/'))) fail(f, 'missing .claude mirror');

// 5: hooks
const settings = JSON.parse(read('.claude/settings.json'));
for (const [event, groups] of Object.entries(settings.hooks ?? {})) {
    for (const group of groups) {
        for (const hook of group.hooks ?? []) {
            for (const arg of hook.args ?? []) {
                const m = String(arg).match(/^\$\{CLAUDE_PROJECT_DIR\}\/(.+)$/);
                if (m && !exists(m[1])) fail('.claude/settings.json', `${event} hook points at missing file ${m[1]}`);
            }
        }
    }
}

// 6: CLAUDE.md imports AGENTS.md
for (const f of ['CLAUDE.md', 'apps/web/CLAUDE.md', 'apps/api/CLAUDE.md']) {
    if (!exists(f)) { fail(f, 'missing'); continue; }
    if (!/^@AGENTS\.md\s*$/m.test(read(f))) fail(f, 'must import its sibling AGENTS.md with "@AGENTS.md"');
    if (!exists(join(dirname(f), 'AGENTS.md'))) fail(f, 'no sibling AGENTS.md');
}

// 7: forbidden-stack lists documented == enforced
function scriptList(file) {
    const m = read(file).match(/FORBIDDEN_DEPS\s*=\s*\[([\s\S]*?)\]/);
    return m ? [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]).sort() : [];
}
function docList(file, key) {
    const m = read(file).match(new RegExp(`<!--\\s*forbidden-deps:${key}\\s*([\\s\\S]*?)-->`));
    return m ? m[1].split(/[\s,]+/).filter(Boolean).sort() : null;
}
for (const [key, script, guide] of [
    ['web', 'apps/web/scripts/check-architecture.mjs', 'guides/frontend/architecture.md'],
    ['api', 'apps/api/scripts/check-architecture.mjs', 'guides/backend/architecture.md'],
]) {
    const enforced = scriptList(script);
    const documented = docList(guide, key);
    if (!documented) fail(guide, `missing <!-- forbidden-deps:${key} ... --> block`);
    else if (JSON.stringify(enforced) !== JSON.stringify(documented))
        fail(guide, `forbidden-deps:${key} differs from ${script} (documented: ${documented.join(',')}; enforced: ${enforced.join(',')})`);
}

// 8: alias list in backend code-style == tsconfig paths
{
    const tsconfig = JSON.parse(read('apps/api/tsconfig.json'));
    const paths = Object.keys(tsconfig.compilerOptions.paths).sort();
    const m = read('guides/backend/code-style.md').match(/`(@app\/\*[^`]*)`/);
    const documented = m ? [...m[1].matchAll(/@\w+\/\*/g)].map((x) => x[0]).sort() : [];
    if (JSON.stringify(paths) !== JSON.stringify(documented))
        fail('guides/backend/code-style.md', `alias list differs from apps/api/tsconfig.json (tsconfig: ${paths.join(' ')}; documented: ${documented.join(' ')})`);
}

// 9: env tables vs .env.example
{
    const agents = read('AGENTS.md');
    const documented = { web: new Set(), api: new Set() };
    for (const m of agents.matchAll(/^\|\s*(web|api)\s*\|\s*`([A-Z0-9_]+)`/gm)) documented[m[1]].add(m[2]);
    for (const app of ['web', 'api']) {
        const example = new Set([...read(`apps/${app}/.env.example`).matchAll(/^([A-Z0-9_]+)=/gm)].map((m) => m[1]));
        for (const v of example) if (!documented[app].has(v)) fail('AGENTS.md', `env table is missing ${app} variable ${v} (present in apps/${app}/.env.example)`);
        for (const v of documented[app]) if (!example.has(v)) fail('AGENTS.md', `env table lists ${app} variable ${v} that apps/${app}/.env.example lacks`);
    }
}

// 10: every guide linked from guides/README.md
{
    const readme = read('guides/README.md');
    for (const f of walk('guides').filter((p) => p.endsWith('.md') && p !== 'guides/README.md')) {
        if (!readme.includes(f.replace('guides/', ''))) fail('guides/README.md', `does not link ${f}`);
    }
}

// 11: status-code blocks documented
{
    const guide = read('guides/backend/exceptions-status-codes.md');
    for (const f of walk('apps/api/src').filter((p) => p.endsWith('.status-code.enum.ts'))) {
        const values = [...read(f).matchAll(/=\s*(\d{5})/g)].map((m) => m[1]);
        if (values.length && !guide.includes(`\`${values[0]}\``)) fail('guides/backend/exceptions-status-codes.md', `status-code block ${values[0]} (${f}) is not in the allocation table`);
    }
}

// 12: AGENTS.md stay thin pointers
for (const f of ['AGENTS.md', 'apps/web/AGENTS.md', 'apps/api/AGENTS.md']) {
    if (!exists(f)) { fail(f, 'missing'); continue; }
    const lines = read(f).split('\n').length;
    if (lines > 170) fail(f, `${lines} lines; AGENTS.md is an entry point, move rules into guides/ and link them`);
    if (!/guides\//.test(read(f))) fail(f, 'must point at guides/');
}

// 13: generators exist where documented
for (const f of ['apps/web/scripts/new-feature.mjs', 'apps/api/scripts/new-module.mjs', 'apps/web/scripts/check-architecture.mjs', 'apps/api/scripts/check-architecture.mjs', '.githooks/pre-commit', '.githooks/commit-msg'])
    if (!exists(f)) fail(f, 'missing');

if (errors.length) {
    console.error(`AI environment check failed (${errors.length}):\n- ${errors.join('\n- ')}\nRules: guides/general/ai-workflow.md`);
    process.exit(1);
}
if (!quiet) console.log('AI environment check passed');
