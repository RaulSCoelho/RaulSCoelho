// Barra o fim da resposta, o push e o PR enquanto houver código novo sem as revisões de config.mjs.
// Sabe que uma revisão viu exatamente este conteúdo, pelo hash de cada arquivo. Não sabe se ela foi bem feita.
import { spawnSync } from 'node:child_process'
import {
  appendFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { closingHeading, guarded, MAIN, plans, reviewer, reviews } from './config.mjs'
import { commandsOf, publications } from './publications.mjs'

const self = fileURLToPath(import.meta.url)
const RECORD = 'gate-record'

// Prazo menor que o do hook em .claude/settings.json: hook que estoura o tempo deixa o comando passar.
const remote = () => ({ timeout: 5_000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
function run(cwd, program, args, options) {
  const { status, stdout, stderr, error } = spawnSync(program, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    ...options
  })
  if (status !== 0) throw new Error(`${program} ${args.slice(0, 2).join(' ')}: ${stderr || error?.message || 'falhou'}`)
  return stdout
}
const git = (cwd, args, options) => run(cwd, 'git', args, options)
const list = text => text.split('\0').filter(Boolean)
const pathOf = pair => pair.slice(0, pair.lastIndexOf(':'))
const isGone = pair => /:gone-\w+$/.test(pair)

export function openRepo(cwd) {
  const root = git(cwd, ['rev-parse', '--show-toplevel']).trim()
  const common = resolve(root, git(root, ['rev-parse', '--git-common-dir']).trim())
  // Dentro do .git: dividido pelos worktrees e nunca commitado.
  const dir = join(common, RECORD)
  const hasMain = spawnSync('git', ['rev-parse', '--verify', '--quiet', `${MAIN}^{commit}`], { cwd: root }).status === 0
  // Sem a branch remota, a comparação é com uma árvore vazia: tudo é novo.
  const nothing = git(root, ['hash-object', '-t', 'tree', '--stdin'], { input: '' }).trim()
  const baseOf = (ref = 'HEAD') => (hasMain ? git(root, ['merge-base', ref, MAIN]).trim() : nothing)
  const commitOf = ref => git(root, ['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).trim()

  // O que difere no intervalo, como "caminho:hash". Arquivo apagado é "caminho:gone-<hash que tinha>".
  function changes(...range) {
    const parts = list(git(root, ['diff', '--raw', '-z', '--no-renames', '--no-abbrev', ...range]))
    const pairs = []
    for (let i = 0; i < parts.length; i += 2) {
      const [, , old, hash, state] = parts[i].split(' ')
      pairs.push(`${parts[i + 1]}:${state === 'D' ? `gone-${old}` : hash}`)
    }
    return pairs
  }
  // O que `ref` tem e a branch remota não.
  const committed = (ref = 'HEAD') => changes(baseOf(ref), ref)

  const isCovered = path => Object.values(reviews).some(({ covers }) => covers(path))
  // O Git guarda de um link só o destino; hash-object leria o arquivo apontado.
  const isLink = path => lstatSync(join(root, path)).isSymbolicLink()
  const hashOfLink = path => git(root, ['hash-object', '--stdin'], { input: readlinkSync(join(root, path)) }).trim()
  // O mesmo, com o que ainda não está em commit.
  function working() {
    const changed = changes(baseOf())
    const untracked = list(git(root, ['ls-files', '-z', '--others', '--exclude-standard'])).filter(
      // Outro repositório ou worktree aqui dentro aparece como pasta, e não é código deste.
      path => !path.endsWith('/')
    )
    const present = new Set([...changed.filter(pair => !isGone(pair)).map(pathOf), ...untracked])
    const code = [...present].filter(isCovered)
    const files = code.filter(path => !isLink(path))
    const hashes = files.length
      ? git(root, ['hash-object', '--stdin-paths'], { input: files.join('\n') })
          .trim()
          .split('\n')
      : []
    return [
      ...files.map((path, i) => `${path}:${hashes[i]}`),
      ...code.filter(isLink).map(path => `${path}:${hashOfLink(path)}`),
      ...changed.filter(pair => isGone(pair) && !present.has(pathOf(pair)) && isCovered(pathOf(pair)))
    ]
  }

  const covered = (kind, pairs) =>
    pairs.filter(pair => reviews[kind].covers(pathOf(pair)) && !(reviews[kind].skipsDeleted && isGone(pair)))
  function read(file) {
    try {
      return readFileSync(join(dir, file), 'utf8')
    } catch (error) {
      if (error.code === 'ENOENT') return ''
      throw error
    }
  }
  const entries = () =>
    read('reviewed.jsonl')
      .split('\n')
      .filter(Boolean)
      .map(line => JSON.parse(line))
  function record(kind, pairs, extra = {}) {
    mkdirSync(dir, { recursive: true })
    // Acrescentado, porque duas revisões podem terminar juntas.
    appendFileSync(
      join(dir, 'reviewed.jsonl'),
      `${JSON.stringify({ at: new Date().toISOString(), kind, pairs: covered(kind, pairs), ...extra })}\n`
    )
  }
  // { revisão: [caminhos] } que ainda falta revisar.
  function pending(pairs, ignore = []) {
    const done = Object.fromEntries(Object.keys(reviews).map(kind => [kind, new Set(ignore)]))
    for (const entry of entries()) for (const pair of entry.pairs) done[entry.kind]?.add(pair)
    return Object.fromEntries(
      Object.keys(reviews)
        .map(kind => [
          kind,
          covered(kind, pairs)
            .filter(pair => !done[kind].has(pair))
            .map(pathOf)
        ])
        .filter(([, paths]) => paths.length)
    )
  }
  const sessionFile = id => `session-${String(id).replace(/[^\w-]/g, '')}.json`
  const session = id => JSON.parse(read(sessionFile(id)) || 'null')
  function saveSession(id, value) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, sessionFile(id)), JSON.stringify(value))
  }
  // O commit mais novo com tudo antes dele já visto pelo revisor: a próxima revisão começa ali, não no último commit.
  function reviewedUpTo() {
    const base = baseOf()
    const range = hasMain ? `${base}..HEAD` : 'HEAD'
    const commits = git(root, ['rev-list', '--first-parent', range]).split('\n').filter(Boolean)
    // Só depois da base atual: um commit anterior à integração da principal esconderia do revisor o que mudou com ela.
    const afterBase = commit => !hasMain || git(root, ['merge-base', base, commit]).trim() === base
    return commits.find(commit => !pending(committed(commit)).independent && afterBase(commit)) ?? base
  }
  return {
    root,
    common,
    nothing,
    commitOf,
    committed,
    working,
    record,
    pending,
    reviewedUpTo,
    session,
    saveSession
  }
}

export function describe(pending) {
  const how = kind =>
    reviews[kind].skill
      ? `carregue a skill ${kind}, confira estes arquivos e corrija o que achar`
      : `faça commit e rode em segundo plano: node "${self}" review`
  return Object.entries(pending)
    .map(
      ([kind, paths]) =>
        `- ${kind}: ${paths.slice(0, 5).join(', ')}${paths.length > 5 ? ` e mais ${paths.length - 5}` : ''}\n  ${how(kind)}`
    )
    .join('\n')
}

// As linhas de um plano com caixa aberta, fora de blocos de código e da seção de fechamento.
export function openBoxes(text) {
  const open = []
  let fence = ''
  let closing = 0
  for (const line of text.split(/\r?\n/)) {
    // Uma cerca só fecha com outra do mesmo tipo, do mesmo tamanho ou maior, sem nada depois.
    const [, mark, info] = /^\s*(`{3,}|~{3,})(.*)$/.exec(line) ?? []
    if (mark && !fence) fence = mark
    else if (mark && mark.startsWith(fence) && !info.trim()) {
      fence = ''
      continue
    }
    if (fence) continue
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading && !(closing && heading[1].length > closing))
      closing = closingHeading.test(heading[2]) ? heading[1].length : 0
    if (!closing && /^\s*([-*+]|\d+[.)])\s+\[ \]/.test(line)) open.push(line.trim())
  }
  return open
}

const permission = (decision, reason) => ({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: reason }
})

// O commit que o GitHub integraria, que pode não ser o local.
function headOfPull(repo, pull) {
  const args = ['pr', 'view', ...(pull ? [pull] : []), '--json', 'headRefOid', '--jq', '.headRefOid']
  return repo.commitOf(run(repo.root, 'gh', args, remote()).trim())
}
// Os commits que um PR novo mostraria: a branch no remoto e, sem --head, a local, que o `gh` envia.
function headsOfNew(repo, name) {
  const branch = name || git(repo.root, ['branch', '--show-current']).trim()
  const published = git(repo.root, ['ls-remote', MAIN.split('/')[0], `refs/heads/${branch}`], remote()).split('\t')[0]
  if (name && !published) throw new Error(`${name} não está no remoto`)
  return [...(published ? [published] : []), ...(name ? [] : ['HEAD'])].map(ref => repo.commitOf(ref))
}

// Por que esta publicação não pode sair, ou nada.
function refusal(repo, { ref, head, pull, sha, implicit }) {
  // `git config` sai com 1 quando não há nada configurado.
  const configured =
    implicit &&
    spawnSync('git', ['config', '--get-regexp', '^(remote\\..*\\.(push|mirror)|push\\.default)$'], {
      cwd: repo.root,
      encoding: 'utf8'
    }).stdout
  if (configured && /^remote\.|\smatching$/m.test(configured))
    return 'a configuração do Git pode enviar outras branches. Faça push de uma, pelo nome.'
  const commits =
    ref !== undefined ? [repo.commitOf(ref)] : head !== undefined ? headsOfNew(repo, head) : [headOfPull(repo, pull)]
  const missing = repo.pending(commits.flatMap(commit => repo.committed(commit)))
  if (Object.keys(missing).length) return `código sem a revisão obrigatória.\n${describe(missing)}`
  if (pull !== undefined && sha !== commits[0])
    return `integre só o commit conferido. Acrescente, separada das outras opções: --match-head-commit ${commits[0]}`
  if (head === undefined) return undefined
  for (const commit of commits)
    for (const path of repo
      .committed(commit)
      .filter(pair => !isGone(pair))
      .map(pathOf)
      .filter(path => plans.test(path))) {
      const open = openBoxes(git(repo.root, ['show', `${commit}:${path}`]))
      if (open.length)
        return `${path} tem ${open.length} item(ns) em aberto, a começar por "${open[0]}". Conclua com evidência, ou tire do plano o que o responsável aceitou adiar.`
    }
  return undefined
}

function beforePublishing(repo, publication, cwd) {
  if (publication.problem) return publication.problem
  try {
    const target = publication.dir === undefined ? repo : openRepo(resolve(cwd, publication.dir))
    return target.common === repo.common
      ? refusal(target, publication)
      : 'rode a partir do repositório a que ele pertence.'
  } catch (error) {
    return `não deu para saber o que sairia. Diga a branch pelo nome e, se ela não estiver aqui, busque-a antes.\n${error.message}`
  }
}

// Dispensar uma revisão, ou registrar a de alguém que este script não viu trabalhar.
const byHand = /gate\.mjs["']?\s+(skip\b|review\b[^\n;|&]*\s--by\b)/
const writes =
  /\s--(write|fix)\b|\btee\b|\bsed\b[^|;]*\s-\w*i|\b(python3?|node|perl|mv|cp|rm|ln|truncate)\b|\bgit\s+(checkout|restore|apply|stash)\b/

// Os caminhos que um comando pode escrever: o destino de cada `>` e, se alguma parte dele escreve, toda palavra, porque o
// caminho pode estar em outra parte (`rg … | xargs sed -i`). Cada um a partir daqui e de todo `cd` do comando.
function writtenBy(command, cwd) {
  const all = commandsOf(command)
    .map(({ words }) => words)
    .filter(words => !(words[0] === 'git' && /^(add|commit)$/.test(words[1])))
  const dirs = [cwd]
  for (const [name, to] of all) if (name === 'cd' && to) dirs.push(resolve(dirs.at(-1), to))
  const redirected = all.flatMap(words =>
    words.flatMap((word, i) => {
      const target = /(?:^|[^<>=-])>[>|]?([^>]*)$/.exec(word)
      return target ? [target[1] || (words[i + 1] ?? '')] : []
    })
  )
  const files = all.some(words => writes.test(words.join(' '))) ? [...redirected, ...all.flat()] : redirected
  return files.filter(Boolean).flatMap(file => dirs.map(dir => `${resolve(dir, file)}/`))
}

function beforeTool(repo, project, input, foreign) {
  const { tool_name: tool, tool_input: args = {}, cwd } = input
  const own = 'O registro das revisões só é escrito pelas próprias revisões.'
  if (tool !== 'Bash') {
    const file = resolve(cwd, args.file_path ?? args.notebook_path ?? '')
    if (file.includes(`/${RECORD}/`)) return permission('deny', own)
    const lock = guarded.find(path => [repo.root, project.root].some(root => file.startsWith(join(root, path))))
    return lock ? permission('ask', `${lock} guarda as travas do projeto: só muda com a sua aprovação.`) : null
  }
  const command = (args.command ?? '').replace(/\\\n/g, ' ')
  // Antes de tudo: aprovar outra coisa no mesmo comando não pode deixar sair código sem revisão.
  const found = publications(command).filter(({ dir, elsewhere }) => dir !== undefined || elsewhere || !foreign)
  if (found.filter(({ head, pull }) => (head ?? pull) !== undefined).length > 1)
    return permission('deny', 'Não publicado: um comando de PR por vez.')
  if (found.some(({ ref }) => ref !== undefined) && found.some(({ head }) => head !== undefined))
    return permission(
      'deny',
      'Não publicado: abra o PR num comando separado, depois do push, para conferir o que está no remoto.'
    )
  for (const publication of found) {
    const reason = beforePublishing(repo, publication, cwd)
    if (reason) return permission('deny', `Não publicado: ${reason}`)
  }
  if (byHand.test(command))
    return permission('ask', 'Dispensar uma revisão obrigatória, ou aceitar a de um substituto? Só você decide isso.')
  // Rodar a trava ou os testes não muda nada.
  const rest = command.replace(/\bnode\s+("[^"]*gate\.mjs"|\S*gate\.mjs|--test\b)/g, 'gate')
  const files = writtenBy(rest, cwd)
  // Um script escrito no próprio comando pode mexer em qualquer caminho que cite.
  const script = /\b(python3?|node|perl)\b[^\n;&|]*(<<|\s-[ce]\b)/.test(rest)
  if (files.some(file => file.includes(`/${RECORD}/`)) || (script && command.includes(RECORD)))
    return permission('deny', own)
  const lock = guarded.find(
    path =>
      (script && command.includes(path)) ||
      [repo.root, project.root].some(root =>
        files.some(
          file =>
            file.startsWith(`${resolve(root, path)}/`) ||
            // Copiar para .claude/ troca o que há dentro.
            (file.startsWith(`${root}/`) && file !== `${root}/` && join(root, path).startsWith(file))
        )
      )
  )
  if (lock)
    return permission(
      'ask',
      `Este comando pode mudar ${lock}, que guarda as travas do projeto: só com a sua aprovação.`
    )
  return null
}

const ATTEMPTS = 3
function beforeStop(repo, input) {
  const state = repo.session(input.session_id) ?? { ignore: [] }
  const pairs = repo.working()
  const missing = repo.pending(pairs, state.ignore)
  // O revisor em segundo plano acorda a sessão quando termina.
  if (/gate\.mjs[\\"']*\s+review\b/.test(JSON.stringify(input.background_tasks ?? []))) delete missing.independent
  if (!Object.keys(missing).length) return null
  const key = JSON.stringify([missing, pairs])
  const count = state.key === key ? state.count + 1 : 1
  repo.saveSession(input.session_id, { ...state, key, count })
  if (count <= ATTEMPTS)
    return {
      decision: 'block',
      reason: `Código novo sem a revisão obrigatória. Rode o que falta, corrija os achados e só então termine:\n${describe(missing)}`
    }
  // Sem progresso, o responsável precisa ver, em vez de um laço sem fim.
  return {
    systemMessage: `⚠ Revisão obrigatória pendente: ${Object.keys(missing).join(', ')}. Push e PR seguem bloqueados.`
  }
}

export function hook(input, projectDir) {
  const project = openRepo(projectDir)
  let here = null
  try {
    here = openRepo(input.cwd)
  } catch {
    // Fora de qualquer repositório.
  }
  // Outro worktree do mesmo repositório vale por si. Outro repositório tem as próprias travas.
  const foreign = here !== null && here.common !== project.common
  const repo = here && !foreign ? here : project
  const { hook_event_name: event, session_id: id } = input
  if (event === 'SessionStart') {
    // O que já estava aqui não é desta sessão. O push continua cobrando.
    if (!repo.session(id)) repo.saveSession(id, { ignore: repo.working() })
    return null
  }
  if (event === 'PostToolUse') {
    const kind = input.tool_input?.skill?.split(':').at(-1)
    if (reviews[kind]?.skill && !foreign) repo.record(kind, repo.working())
    return null
  }
  if (event === 'PreToolUse') return beforeTool(repo, project, input, foreign)
  if (event === 'Stop') return beforeStop(repo, input)
  return null
}

// Roda a revisão ela mesma, para o registro não vir antes nem sem ela.
function runReviewer(repo, commit, base) {
  const temporary = mkdtempSync(join(tmpdir(), 'review-'))
  const report = join(temporary, 'report.md')
  const copy = join(temporary, 'copy')
  const commitTree = (...args) =>
    git(repo.root, [
      '-c',
      'user.name=gate',
      '-c',
      'user.email=gate@localhost',
      'commit-tree',
      '-m',
      'review',
      ...args
    ]).trim()
  // Sem nada revisado antes, o revisor compara com um commit vazio, criado só para ele.
  const from = base === repo.nothing ? commitTree(base) : base
  const to = base === repo.nothing ? commitTree('-p', from, `${commit}^{tree}`) : commit
  // Uma cópia do commit: o que mudar aqui enquanto isso não é visto nem registrado.
  git(repo.root, ['worktree', 'add', '--detach', copy, to])
  try {
    const [program, ...args] = reviewer.command(from, report)
    run(copy, program, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    return readFileSync(report, 'utf8')
  } finally {
    git(repo.root, ['worktree', 'remove', '--force', copy])
    rmSync(temporary, { recursive: true, force: true })
  }
}

export function review(repo, { by, report } = {}) {
  const commit = repo.commitOf('HEAD')
  const committed = repo.committed(commit)
  if (!repo.pending(committed).independent) {
    // O que está solto e não é desta tarefa não impede a revisão dos commits.
    const loose = repo.pending(repo.working()).independent
    if (loose) throw new Error(`O revisor lê commits. Faça commit antes: ${loose.join(', ')}`)
    return 'O revisor já viu todos os commits.'
  }
  const base = repo.reviewedUpTo()
  const text = by ? readFileSync(report, 'utf8') : runReviewer(repo, commit, base)
  if (!text.trim()) throw new Error('Parecer vazio ou interrompido: não conta como revisão.')
  // Do revisor cruzado, o script sabe que terminou e o que leu. O substituto declara as duas coisas.
  const seal = `Revisão concluída: ${base}..${commit}`
  if (by && text.trim().split(/\r?\n/).at(-1).trim() !== seal)
    throw new Error(
      `O parecer não diz que terminou de ler estes commits. Quem revisou escreve no fim, numa linha própria:\n${seal}`
    )
  if (reviewer.blocking.test(text))
    throw new Error(
      `Parecer com achado bloqueante: ainda não libera. Corrija, faça commit e rode de novo. Se o achado não procede, o responsável dispensa com skip.\n\n${text}`
    )
  repo.record('independent', committed, { by: by ?? reviewer.name, base, commit, report: text })
  return text
}

function status(repo) {
  const tracked = list(git(repo.root, ['ls-files', '-z']))
  const coverage = Object.entries(reviews).map(
    ([kind, { covers }]) => `- ${kind}: cobre ${tracked.filter(covers).length} de ${tracked.length} arquivos`
  )
  const missing = repo.pending(repo.working())
  if (Object.keys(missing).length) process.exitCode = 1
  return [
    describe(missing) || 'Nenhuma revisão pendente.',
    `\nCobertura (config.mjs):\n${coverage.join('\n')}`,
    `\nPróxima revisão independente: ${repo.reviewedUpTo()}..${repo.commitOf('HEAD')}`
  ].join('\n')
}

const usage = `Uso: node gate.mjs status
     node gate.mjs review [--by <quem revisou> --report <arquivo do parecer>]
     node gate.mjs skip <${Object.keys(reviews).join('|')}> <motivo>`

function main([command, ...args]) {
  if (command === 'hook') {
    const input = JSON.parse(readFileSync(0, 'utf8'))
    try {
      const answer = hook(input, process.env.CLAUDE_PROJECT_DIR ?? input.cwd)
      if (answer) console.log(JSON.stringify(answer))
    } catch (error) {
      // Trava quebrada: nada é publicado, e o resto do trabalho segue com o erro à vista.
      if (input.hook_event_name === 'PreToolUse' && publications(input.tool_input?.command ?? '').length)
        console.log(JSON.stringify(permission('deny', `A trava de revisões falhou: ${error.message}`)))
      else console.log(JSON.stringify({ systemMessage: `⚠ A trava de revisões falhou: ${error.message}` }))
    }
    return
  }
  const repo = openRepo(process.cwd())
  if (command === 'status') return console.log(status(repo))
  if (command === 'review') {
    const [byFlag, by, reportFlag, report] = args
    if (args.length && !(byFlag === '--by' && by && reportFlag === '--report' && report)) throw new Error(usage)
    return console.log(review(repo, { by, report }))
  }
  if (command === 'skip') {
    const [kind, ...why] = args
    const reason = why.join(' ').trim()
    if (!reviews[kind] || reason.length < 10) throw new Error(usage)
    repo.record(kind, repo.working(), { skipped: reason })
    return console.log(`${kind}: dispensada para o código atual.`)
  }
  throw new Error(usage)
}

if (process.argv[1] && realpathSync(process.argv[1]) === self) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
