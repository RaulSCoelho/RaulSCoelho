// Rode com `node --test`. Cada teste usa um repositório temporário. Ao adaptar config.mjs, adapte os caminhos abaixo.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { afterEach, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { MAIN, reviewer, reviews } from './config.mjs'
import { hook, openBoxes, openRepo, review } from './gate.mjs'
import { publications } from './publications.mjs'

const UI = 'packages/ui/src/components/card.tsx'
const SENSITIVE = 'apps/api/src/auth/session.ts'
const PLAIN = 'packages/config/a.mjs'
const LOCKS = ['tools/gates/reviews/config.mjs', '.claude/settings.json']
const PLAN = 'docs/plans/2026-01-01-card.md'

// Rodando dentro de um hook do Git, estas variáveis fariam os testes mexerem no repositório de verdade.
for (const name of execFileSync('git', ['rev-parse', '--local-env-vars']).toString().split('\n').filter(Boolean))
  delete process.env[name]

const REMOTE_MAIN = `refs/remotes/${MAIN}`
const [REMOTE] = MAIN.split('/')
const original = { ...reviewer }
const { PATH } = process.env
let base
let root
const git = (...args) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    cwd: root,
    stdio: 'pipe'
  }).toString()
const write = (path, text) => {
  mkdirSync(dirname(join(root, path)), { recursive: true })
  writeFileSync(join(root, path), text)
}
const commit = () => {
  git('add', '-A')
  git('commit', '-qm', 'x')
  return git('rev-parse', 'HEAD').trim()
}
const event = (name, rest = {}) => hook({ hook_event_name: name, session_id: 's1', cwd: root, ...rest }, root)
const answer = (command, rest) =>
  event('PreToolUse', { tool_name: 'Bash', tool_input: { command }, ...rest })?.hookSpecificOutput
const bash = (command, rest) => answer(command, rest)?.permissionDecision
const skill = name => event('PostToolUse', { tool_name: 'Skill', tool_input: { skill: name } })
const independent = () => {
  const repo = openRepo(root)
  repo.record('independent', repo.committed())
}
const reviewAll = () => {
  for (const kind of Object.keys(reviews)) if (reviews[kind].skill) skill(kind)
  independent()
}
const missing = () => Object.keys(openRepo(root).pending(openRepo(root).working()))
// Um revisor de mentira: o texto é o parecer, e `saw.txt` guarda o que ele teria para ler.
const reviewerSays = (text, code = 0) => {
  const script = `const { execFileSync } = require('node:child_process'); const { writeFileSync } = require('node:fs');
    writeFileSync(${JSON.stringify(join(base, 'saw.txt'))}, execFileSync('git', ['diff', '--name-only', process.argv[1], 'HEAD']));
    writeFileSync(process.argv[2], ${JSON.stringify(text)}); process.exit(${code})`
  reviewer.command = (from, report) => [process.execPath, '-e', script, from, report]
}
const saw = () => readFileSync(join(base, 'saw.txt'), 'utf8').trim().split('\n')

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'gate-'))
  root = join(base, 'project')
  mkdirSync(root)
  git('init', '-qb', 'main')
  write('README.md', '# x')
  write(UI, 'export const Card = 1')
  commit()
  git('update-ref', REMOTE_MAIN, 'HEAD')
})
afterEach(() => {
  Object.assign(reviewer, original)
  process.env.PATH = PATH
  rmSync(base, { recursive: true, force: true })
})

test('interface nova pede as duas revisões de interface e a independente, e cada mudança pede de novo', () => {
  assert.equal(event('Stop'), null)
  write(UI, 'export const Card = 2')
  assert.deepEqual(missing(), ['web-design-guidelines', 'modern-web-guidance', 'independent'])
  const { decision, reason } = event('Stop')
  assert.equal(decision, 'block')
  assert.match(reason, /card\.tsx/)
  skill('web-design-guidelines')
  skill('modern-web-guidance:modern-web-guidance')
  assert.deepEqual(missing(), ['independent'])
  commit()
  independent()
  assert.equal(event('Stop'), null)
  write(UI, 'export const Card = 3')
  assert.equal(missing().length, 3)
})

test('superfície sensível pede a revisão de segurança; documento, texto traduzido e lockfile não pedem nada', () => {
  write(SENSITIVE, 'export {}')
  assert.deepEqual(missing(), ['differential-review', 'independent'])
  skill('differential-review')
  assert.deepEqual(missing(), ['independent'])
  rmSync(join(root, 'apps'), { recursive: true })
  for (const lock of LOCKS) {
    write(lock, '{}')
    assert.deepEqual(missing(), ['differential-review', 'independent'], lock)
    rmSync(join(root, lock))
  }
  write('apps/web/Dockerfile', 'FROM scratch')
  assert.deepEqual(missing(), ['independent'], 'tipo de arquivo que ninguém listou')
  rmSync(join(root, 'apps'), { recursive: true })
  write('docs/a.md', '# a')
  write('apps/web/messages/en.json', '{}')
  write('pnpm-lock.yaml', 'x')
  assert.deepEqual(missing(), [])
})

test('push e PR esperam a revisão dos commits, e nada mais é barrado', () => {
  write(UI, 'export const Card = 2')
  assert.equal(bash('git push'), undefined, 'mudança solta não impede o push de commits revisados')
  assert.equal(bash('git add -A && git commit -m x && git push'), 'deny', 'ainda não dá para conferir o commit')
  commit()
  git('init', '-q', '--bare', join(base, 'remote'))
  git('remote', 'add', REMOTE, join(base, 'remote'))
  assert.match(answer('gh pr create --fill').permissionDecisionReason, /sem a revisão/)
  for (const command of [
    'git push',
    'git -C . push -u origin x',
    'gh pr create --fill',
    "gh pr create --body 'gate.mjs skip'",
    'git push origin main:other'
  ])
    assert.equal(bash(command), 'deny', command)
  for (const command of [
    'git status',
    'git stash push',
    'git log --grep push',
    'gh pr view 5',
    'gh pr merge --help',
    'git push -h'
  ])
    assert.equal(bash(command), undefined, command)
  skill('web-design-guidelines')
  skill('modern-web-guidance')
  assert.equal(bash('git push'), 'deny')
  independent()
  assert.equal(bash('git push'), undefined)
  assert.equal(bash('gh pr create --fill'), undefined)
  git('config', `remote.${REMOTE}.push`, 'refs/heads/feature')
  assert.equal(bash('git push'), 'deny', 'a configuração envia outra branch')
  assert.equal(bash(`git push ${REMOTE} main`), undefined)
})

test('confere o que sai, não a branch em uso', () => {
  git('switch', '-qc', 'feature')
  write(UI, 'export const Card = 2')
  commit()
  git('switch', '-q', 'main')
  assert.equal(bash('git push'), undefined)
  assert.equal(bash('git push origin feature'), 'deny')
  assert.equal(bash('gh pr create --head feature --title x'), 'deny')
  git('switch', '-q', 'feature')
  reviewAll()
  git('init', '-q', '--bare', join(base, 'remote'))
  git('remote', 'add', REMOTE, join(base, 'remote'))
  assert.equal(bash('gh pr create --fill'), undefined)
  assert.equal(
    bash('git push origin feature && gh pr create --fill'),
    'deny',
    'o PR mostraria um commit que ainda não está lá'
  )
  assert.equal(
    bash('gh pr create --fill; gh pr create --fill'),
    'deny',
    'cada um consulta o remoto, e o hook tem prazo'
  )
  assert.equal(bash('gh pr create --head feature'), 'deny', 'ainda não está lá')
  git('push', '-q', 'origin', 'feature')
  assert.equal(bash('gh pr create --head feature'), undefined)
  write(UI, 'export const Card = 3')
  commit()
  git('push', '-q', 'origin', 'feature')
  git('reset', '-q', '--hard', 'HEAD~1')
  assert.equal(bash('gh pr create --head feature'), 'deny', 'o remoto tem um commit mais novo')
  assert.equal(bash('gh pr create --fill'), 'deny')
  assert.equal(bash('git push origin feature'), undefined)
  assert.equal(bash('git push origin nowhere'), 'deny', 'o que não encontra não deixa sair')
})

test('integra só o commit conferido', () => {
  git('switch', '-qc', 'feature')
  write(UI, 'export const Card = 2')
  const head = commit()
  mkdirSync(join(base, 'bin'))
  writeFileSync(join(base, 'bin/gh'), `#!/bin/sh\necho ${head}\n`)
  chmodSync(join(base, 'bin/gh'), 0o755)
  process.env.PATH = `${join(base, 'bin')}${delimiter}${PATH}`
  assert.match(answer(`gh pr merge 5 --rebase --match-head-commit ${head}`).permissionDecisionReason, /sem a revisão/)
  reviewAll()
  assert.match(answer('gh pr merge 5 --rebase').permissionDecisionReason, new RegExp(`--match-head-commit ${head}`))
  assert.equal(bash('gh pr merge 5 --rebase --match-head-commit 1234567'), 'deny')
  assert.equal(bash(`gh pr merge 5 --rebase --match-head-commit ${head}`), undefined)
  writeFileSync(join(base, 'bin/gh'), '#!/bin/sh\nexit 1\n')
  assert.equal(bash(`gh pr merge 5 --rebase --match-head-commit ${head}`), 'deny', 'sem resposta do GitHub, não sai')
})

test('worktree dentro do repositório não derruba a trava', () => {
  git('worktree', 'add', '-q', '-b', 'inner', join(root, '.claude/worktrees/w'))
  assert.deepEqual(missing(), [])
  write(PLAIN, '1')
  assert.equal(event('Stop').decision, 'block')
})

test('squash, rebase e a principal que avança não cobram de novo', () => {
  git('switch', '-qc', 'feature')
  write(PLAIN, '1')
  commit()
  independent()
  git('switch', '-q', 'main')
  write(PLAIN, '2')
  commit()
  git('update-ref', REMOTE_MAIN, 'HEAD')
  git('switch', '-q', 'feature')
  git('reset', '-q', '--hard', 'main')
  assert.deepEqual(missing(), [])
  assert.equal(bash('git push'), undefined)
})

test('outro worktree vale por si, e outro repositório tem as próprias travas', () => {
  const tree = join(base, 'tree')
  git('worktree', 'add', '-q', '-b', 'feature', tree)
  writeFileSync(join(tree, UI), 'export const Card = 2')
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qam', 'x'], { cwd: tree })
  assert.equal(bash('git push'), undefined)
  assert.equal(bash('git push', { cwd: tree }), 'deny')
  assert.equal(bash(`cd ${tree} && git push`), 'deny')
  const other = join(base, 'other')
  const inOther = (...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: other })
  execFileSync('git', ['init', '-q', other])
  inOther('commit', '-q', '--allow-empty', '-m', 'x')
  inOther('update-ref', REMOTE_MAIN, 'HEAD')
  assert.equal(bash('git push', { cwd: other }), undefined)
  assert.equal(bash(`cd ${other} && git push`), 'deny')
  assert.equal(bash(`(cd ${other} && ls); git push`), undefined, 'o cd acaba com o subshell')
  assert.equal(bash(`(cd ${root} && ls); git push`, { cwd: tree }), 'deny')
  assert.equal(bash(`cd ${tree} && git push`, { cwd: other }), 'deny')
  assert.equal(bash(`git -C ${tree} push origin feature`, { cwd: other }), 'deny')
  assert.equal(bash('cd /nowhere && git push'), 'deny')
  const edit = event('PreToolUse', { tool_name: 'Edit', tool_input: { file_path: join(root, LOCKS[0]) }, cwd: other })
  assert.equal(edit.hookSpecificOutput.permissionDecision, 'ask')
  write(PLAIN, '1')
  write(SENSITIVE, '1')
  event('PostToolUse', { tool_name: 'Skill', tool_input: { skill: 'differential-review' }, cwd: other })
  assert.ok(missing().includes('differential-review'), 'a skill leu o outro repositório')
  assert.equal(event('Stop', { cwd: other }).decision, 'block', 'sair da pasta não encerra a cobrança')
})

test('PR não sai com caixa aberta no plano, fora as do fechamento', () => {
  git('init', '-q', '--bare', join(base, 'remote'))
  git('remote', 'add', REMOTE, join(base, 'remote'))
  git('switch', '-qc', 'feature')
  write(PLAN, '- [x] a\n- [ ] revisar segurança\n\n## Fechamento\n\n- [ ] abrir PR\n')
  commit()
  assert.match(answer('gh pr create --fill').permissionDecisionReason, /revisar segurança/)
  assert.equal(bash('git push origin feature'), undefined, 'o push da branch não depende do plano')
  write(PLAN, '- [x] a\n- [x] revisar segurança\n\n## Fechamento\n\n- [ ] abrir PR\n')
  commit()
  assert.equal(bash('gh pr create --fill'), undefined)
  assert.deepEqual(openBoxes('```\n- [ ] exemplo\n```\n# Fechamento\n## PR\n- [ ] x\n# Outra\n1. [ ] y\n* [ ] z'), [
    '1. [ ] y',
    '* [ ] z'
  ])
  assert.deepEqual(openBoxes('````md\n```\n````\n- [ ] fora'), ['- [ ] fora'], 'cerca dentro de cerca')
  assert.deepEqual(openBoxes('## Antes do fechamento\n- [ ] testar\n## 5. Fechamento\r\n- [ ] abrir PR\r\n'), [
    '- [ ] testar'
  ])
})

test('lê o comando como o shell leria', () => {
  const of = command => JSON.stringify(publications(command))
  assert.equal(of('git push'), '[{"ref":"HEAD","implicit":true}]')
  assert.equal(of('PR_URL="$(gh pr create --fill)"'), '[{"head":""}]', 'roda mesmo entre aspas')
  assert.equal(of('out="$(git push origin x 2>&1)" && echo "`git push origin y`"'), '[{"ref":"x"},{"ref":"y"}]')
  assert.equal(of('git push $(git remote) feat'), '[{"ref":"feat"}]')
  assert.equal(of('gh pr create --base $(git branch --show-current) --head feat'), '[{"head":"feat"}]')
  assert.equal(of("# when it's ready\ngit push origin x # it's done"), '[{"ref":"x"}]')
  assert.equal(of('(cd a && ls); git push origin x; (cd b; git push origin y)'), '[{"ref":"x"},{"ref":"y","dir":"b"}]')
  assert.equal(of('cd x && git -c a=b push -u origin +feat:main 2>&1 | tail -1'), '[{"ref":"feat","dir":"x"}]')
  assert.equal(of('git push -o ci.skip origin HEAD:refs/heads/x > /dev/null'), '[{"ref":"HEAD"}]')
  assert.equal(of('git push origin --delete old; git push origin :old'), '[]')
  assert.equal(
    of('gh pr merge 5 --rebase --match-head-commit abc && git switch main && git pull'),
    '[{"pull":"5","sha":"abc"}]'
  )
  assert.equal(of("gh pr merge -b 'x y' --match-head-commit=abc"), '[{"pull":"","sha":"abc"}]')
  assert.equal(
    of("gh pr merge 5 -b '--match-head-commit' -t abc"),
    '[{"pull":"5","sha":""}]',
    'o corpo não é uma opção'
  )
  assert.equal(of('gh pr merge 5 --body --help'), '[{"pull":"5","sha":""}]', 'aqui --help é o corpo')
  for (const quiet of [
    "git commit -m 'git push later'",
    "git commit -F - <<'E'\ngit push\nE",
    'git stash push',
    'gh pr view 5 --json title',
    "rg 'gh pr create' docs",
    'gh pr merge --help | head',
    'gh pr create -h',
    'git push --help',
    'git push --dry-run',
    'gh pr merge 5 --disable-auto',
    "echo '$(git push)'",
    `gh pr view 5 --jq "$(cat <<'E'\ngit push\nE\n)"`
  ])
    assert.equal(of(quiet), '[]', quiet)
  assert.equal(of('gh pr create -t x --head feat'), '[{"head":"feat"}]')
  assert.equal(of("gh pr create --title '-Hmain' --head feat"), '[{"head":"feat"}]', 'o título não é uma opção')
  assert.equal(of('gh pr new --fill'), '[{"head":""}]', 'outro nome de create')
  for (const flag of ['--head=feat', '-H feat', '-d -H feat'])
    assert.equal(of(`gh pr create ${flag} -t x`), '[{"head":"feat"}]', flag)
  for (const refused of [
    'gh pr create -dH feat',
    'gh pr create -Hfeat',
    "gh pr create -dt '--title' --head=feat --fill",
    'gh pr create --head a --head b',
    'gh pr create --head',
    'git push origin :',
    'git push origin +:',
    'gh pr merge 5 -R a/b',
    'GH_REPO=a/b gh pr merge 5',
    'gh pr create --head them:feat',
    'git push --all',
    "bash -c 'git push'",
    'git -C ../other push',
    'gh repo create me/x --private --source=. --push',
    'git --git-dir=../other/.git push origin x',
    'GIT_DIR=../other/.git git push origin x',
    'git switch x && git push',
    "git commit -qF - <<'E'\nx\nE\ngit push"
  ])
    assert.match(of(refused), /problem/, refused)
})

test('o revisor começa no primeiro commit que não viu, e o registro é do que ele viu', () => {
  const start = git('rev-parse', 'HEAD').trim()
  write(UI, 'export const Card = 2')
  commit()
  write(PLAIN, '1')
  commit()
  assert.equal(openRepo(root).reviewedUpTo(), start, 'só o último commit esconderia o primeiro')
  reviewerSays('Nada a apontar.')
  assert.equal(review(openRepo(root)), 'Nada a apontar.')
  assert.deepEqual(saw(), [PLAIN, UI])
  const seen = git('rev-parse', 'HEAD').trim()
  assert.match(review(openRepo(root)), /já viu/)
  write(PLAIN, '2')
  assert.throws(() => review(openRepo(root)), /Faça commit antes: packages\/config\/a\.mjs/)
  commit()
  assert.equal(openRepo(root).reviewedUpTo(), seen)
  write('packages/config/draft.mjs', 'rascunho de outra pessoa')
  assert.equal(review(openRepo(root)), 'Nada a apontar.', 'o que está solto não impede a revisão dos commits')
  skill('web-design-guidelines')
  skill('modern-web-guidance')
  assert.equal(bash('git push'), undefined)
  assert.deepEqual(missing(), ['independent'], 'mas continua devendo')
  assert.equal(git('worktree', 'list').trim().split('\n').length, 1, 'a cópia é apagada')
})

test('integrar a principal não esconde do revisor o que mudou com ela', () => {
  write(PLAIN, 'x')
  commit()
  git('update-ref', REMOTE_MAIN, 'HEAD')
  git('switch', '-qc', 'feature')
  write('docs/a.md', 'a')
  commit()
  write('packages/config/b.mjs', '1')
  commit()
  git('switch', '-q', 'main')
  write(PLAIN, 'y')
  commit()
  git('update-ref', REMOTE_MAIN, 'HEAD')
  git('switch', '-q', 'feature')
  git('merge', '-q', '--no-edit', 'main')
  write(PLAIN, 'x')
  commit()
  reviewerSays('Nada a apontar.')
  review(openRepo(root))
  assert.ok(saw().includes(PLAIN), 'volta ao conteúdo antigo, diferente da principal')
})

test('sem a branch remota, tudo é novo, e o revisor lê o repositório inteiro', () => {
  git('update-ref', '-d', REMOTE_MAIN)
  assert.deepEqual(missing(), ['web-design-guidelines', 'modern-web-guidance', 'independent'])
  assert.equal(bash('git push -u origin main'), 'deny')
  reviewerSays('Nada a apontar.')
  review(openRepo(root))
  assert.deepEqual(saw(), ['README.md', UI])
  skill('web-design-guidelines')
  skill('modern-web-guidance')
  assert.equal(bash('git push -u origin main'), undefined)
})

test('parecer que falhou, veio vazio ou tem achado bloqueante não conta', () => {
  write(PLAIN, '1')
  commit()
  reviewerSays('parcial', 1)
  assert.throws(() => review(openRepo(root)))
  reviewerSays(' \n')
  assert.throws(() => review(openRepo(root)), /interrompido/)
  reviewerSays('- [P1] Perde dados — a.mjs:1')
  assert.throws(() => review(openRepo(root)), /Perde dados/)
  assert.deepEqual(missing(), ['independent'])
  reviewerSays('- [P3] Nome confuso — a.mjs:1')
  review(openRepo(root))
  assert.deepEqual(missing(), [])
})

test('revisor substituto entra com nome e parecer, e com a aprovação do responsável', () => {
  write(PLAIN, '1')
  commit()
  const report = join(base, 'report.md')
  writeFileSync(report, '')
  assert.throws(() => review(openRepo(root), { by: 'subagente', report }), /vazio/)
  const seal = () => `Revisão concluída: ${openRepo(root).reviewedUpTo()}..${git('rev-parse', 'HEAD').trim()}`
  const old = seal()
  writeFileSync(report, 'Revisão interrompida por falta de cota.')
  assert.throws(() => review(openRepo(root), { by: 'subagente', report }), /não diz que terminou/)
  write(PLAIN, '2')
  commit()
  writeFileSync(report, `Nada a apontar.\n${old}\n`)
  assert.throws(
    () => review(openRepo(root), { by: 'subagente', report }),
    /não diz que terminou/,
    'parecer de outro commit'
  )
  writeFileSync(report, `${seal()}\nCorreção: parei antes do fim.\n`)
  assert.throws(() => review(openRepo(root), { by: 'subagente', report }), /não diz que terminou/)
  writeFileSync(report, `Nada a apontar.\n${seal()}\n`)
  review(openRepo(root), { by: 'subagente', report })
  assert.deepEqual(missing(), [])
  assert.match(readFileSync(join(root, '.git/gate-record/reviewed.jsonl'), 'utf8'), /"by":"subagente"/)
  assert.equal(bash('node tools/gates/reviews/gate.mjs review --by subagente --report r.md'), 'ask')
  assert.equal(bash('node tools/gates/reviews/gate.mjs review \\\n  --by Ana --report r.md'), 'ask')
  assert.equal(bash('node "tools/gates/reviews/gate.mjs" review'), undefined)
})

test('dispensar revisão e mudar trava pedem o responsável, e ninguém escreve o registro à mão', () => {
  const edit = path =>
    event('PreToolUse', { tool_name: 'Edit', tool_input: { file_path: join(root, path) } })?.hookSpecificOutput
      ?.permissionDecision
  for (const lock of LOCKS) assert.equal(edit(lock), 'ask', lock)
  assert.equal(edit(UI), undefined)
  assert.equal(edit('.git/gate-record/reviewed.jsonl'), 'deny')
  assert.equal(bash('node tools/gates/reviews/gate.mjs skip independent sem cota hoje'), 'ask')
  assert.equal(bash(`sed -i s/a/b/ ${LOCKS[0]}`), 'ask')
  assert.equal(bash('cd tools/gates && sed -i s/a/b/ reviews/config.mjs'), 'ask')
  assert.equal(bash('cd tools && sed -i s/a/b/ gates/reviews/config.mjs'), 'ask')
  assert.equal(bash('cd .claude && cp ../x.json settings.json'), 'ask')
  assert.equal(bash('cp /tmp/settings.json .claude/'), 'ask')
  assert.equal(bash('git checkout main -- .claude'), 'ask')
  assert.equal(bash('sed -i s/a/b/ packages/config/a.mjs'), undefined)
  for (const quiet of [
    'rg gate-record tools/gates',
    'git add tools/gates && git commit -m "chore: update tools/gates\n\nCo-Authored-By: A <a@example.com>"',
    'git diff main -- tools/gates > /tmp/x.diff',
    'cat tools/gates/reviews/config.mjs > /dev/null 2>&1',
    'cp tools.txt /tmp/x',
    'node --test "tools/gates/**/*.test.mjs" 2>&1 | grep -c ok',
    'node tools/gates/reviews/gate.mjs status | grep -c x',
    "node tools/gates/reviews/gate.mjs status && git commit -F - <<'E'\nx\nE",
    'CI=1 timeout 60 node --test "tools/gates/**/*.test.mjs"',
    'time node "tools/gates/reviews/gate.mjs" review'
  ])
    assert.equal(bash(quiet), undefined, quiet)
  for (const change of [
    'echo x > tools/gates/reviews/config.mjs',
    'echo x>tools/gates/a.mjs',
    "rg -l foo tools/gates | xargs sed -i 's/a/b/'",
    'for f in tools/gates/reviews/*.mjs; do sed -i s/a/b/ $f; done',
    'cd "$(git rev-parse --show-toplevel)" && sed -i s/a/b/ tools/gates/reviews/config.mjs',
    '(cd /tmp && ls); sed -i s/a/b/ tools/gates/reviews/config.mjs',
    'cd packages/c && ls; cd - && rm tools/gates/reviews/config.mjs'
  ])
    assert.equal(bash(change), 'ask', change)
  assert.equal(bash("python3 - <<'E'\nopen('tools/gates/reviews/config.mjs', 'w')\nE"), 'ask')
  assert.equal(bash(`npx prettier --write ${LOCKS[0]}`), 'ask')
  assert.equal(bash('node --test "tools/gates/**/*.test.mjs" 2>&1'), undefined)
  assert.equal(bash(`cat ${LOCKS[0]} 2>&1`), undefined)
  assert.equal(bash('echo x >> .git/gate-record/reviewed.jsonl'), 'deny')
})

test('não cobra o que já estava aqui, espera o revisor em segundo plano e desiste com aviso', () => {
  write(UI, 'export const Card = 2')
  event('SessionStart')
  assert.equal(event('Stop'), null)
  write(PLAIN, '1')
  assert.equal(event('Stop', { background_tasks: [{ command: 'pnpm start' }] }).decision, 'block')
  assert.equal(event('Stop', { background_tasks: [{ command: 'node "tools/gates/reviews/gate.mjs" review' }] }), null)
  assert.equal(event('Stop').decision, 'block')
  assert.equal(event('Stop').decision, 'block')
  assert.match(event('Stop').systemMessage, /independent/)
  write(PLAIN, '2')
  assert.equal(event('Stop').decision, 'block', 'mudança nova recomeça a contagem')
})

test('arquivo apagado pede a revisão independente, e link simbólico tem o hash que o Git guarda', () => {
  rmSync(join(root, UI))
  assert.deepEqual(missing(), ['independent'])
  commit()
  independent()
  assert.deepEqual(missing(), [])
  mkdirSync(join(root, 'packages/real'), { recursive: true })
  symlinkSync('real', join(root, 'packages/link'))
  assert.deepEqual(missing(), ['independent'])
  commit()
  independent()
  assert.deepEqual(missing(), [])
  assert.equal(git('status', '--porcelain'), '', 'o registro nunca aparece no working tree')
})

test('como o Claude Code chama: responde em JSON, também por um link, e recusa publicar se a própria trava falhar', () => {
  const link = join(base, 'link.mjs')
  symlinkSync(fileURLToPath(new URL('gate.mjs', import.meta.url)), link)
  const call = (command, project) => {
    const input = JSON.stringify({
      hook_event_name: 'PreToolUse',
      session_id: 's1',
      cwd: project,
      tool_name: 'Bash',
      tool_input: { command }
    })
    return spawnSync(process.execPath, [link, 'hook'], {
      input,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: project }
    })
  }
  write(PLAIN, '1')
  commit()
  assert.equal(JSON.parse(call('git push', root).stdout).hookSpecificOutput.permissionDecision, 'deny')
  assert.equal(call('git status', root).stdout, '')
  // `base` não é um repositório.
  assert.match(
    JSON.parse(call('git push', base).stdout).hookSpecificOutput.permissionDecisionReason,
    /A trava de revisões falhou/
  )
  const broken = call('ls', base)
  assert.equal(broken.status, 0, 'o resto do trabalho segue')
  assert.match(JSON.parse(broken.stdout).systemMessage, /trava de revisões/)
})
