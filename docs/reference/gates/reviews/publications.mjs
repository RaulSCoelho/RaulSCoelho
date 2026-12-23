// Descobre o que um comando de shell publicaria. Protege contra esquecer uma revisão, não contra quem esconde um push.

// Onde termina o `$(` ou a crase que abre em `start`: o que há dentro roda, mesmo entre aspas duplas.
function endOfSubstitution(text, start) {
  if (text[start] === '`') {
    const end = text.indexOf('`', start + 1)
    return end < 0 ? text.length : end
  }
  for (let i = start + 2, depth = 1, quote = ''; i < text.length; i++) {
    if (text[i] === '\\' && quote !== "'") i++
    else if (quote) quote = text[i] === quote ? '' : quote
    else if (/['"]/.test(text[i])) quote = text[i]
    else if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return i
  }
  return text.length
}

// Separa um comando em comandos simples: { words, depth }, com a profundidade do subshell, de onde um `cd` não sai.
export function commandsOf(source, outer = 0) {
  const text = source
    .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2(?=\n|\)|$)/g, '$3')
    .replace(/\\\n/g, ' ')
  let depth = outer
  const commands = [{ words: [], depth }]
  let word = null
  const end = () => {
    if (word !== null) commands.at(-1).words.push(word)
    word = null
  }
  // `2>&1`, `@{u}` e `${x}` não separam comandos.
  const separates = (char, i) =>
    /[;&|\n(){}`]/.test(char) &&
    !(char === '&' && text[i - 1] === '>') &&
    !(char === '{' && /[$@]/.test(text[i - 1] ?? '')) &&
    !(char === '}' && /[$@]\{[^}]*$/.test(text.slice(0, i)))
  const substitutes = i => text[i] === '`' || text.startsWith('$(', i)
  // O que há dentro vem antes do comando de fora, que segue inteiro.
  const substitution = i => {
    const end = endOfSubstitution(text, i)
    commands.splice(-1, 0, ...commandsOf(text.slice(i + (text[i] === '`' ? 1 : 2), end), depth + 1))
    word = (word ?? '') + text.slice(i, end + 1)
    return end
  }
  for (let i = 0, quote = ''; i < text.length; i++) {
    const char = text[i]
    if (quote) {
      if (char === quote) quote = ''
      else if (char === '\\' && quote === '"') word += text[++i] ?? ''
      else if (quote === '"' && substitutes(i)) i = substitution(i)
      else word += char
    } else if (substitutes(i)) i = substitution(i)
    else if (char === '#' && word === null) {
      // Comentário: um apóstrofo nele não abre aspas.
      while (i + 1 < text.length && text[i + 1] !== '\n') i++
    } else if (char === "'" || char === '"') {
      quote = char
      word ??= ''
    } else if (char === '\\') word = (word ?? '') + (text[++i] ?? '')
    else if (separates(char, i)) {
      end()
      if (char === '(') depth++
      if (char === ')') depth = Math.max(outer, depth - 1)
      commands.push({ words: [], depth })
    } else if (/\s/.test(char)) end()
    else word = (word ?? '') + char
  }
  end()
  return commands
}

const gitValueFlags = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace'])
const pushValueFlags = new Set(['-o', '--push-option', '--repo', '--receive-pack', '--exec'])
const createValueFlags = new Set(
  '-a --assignee -B --base -b --body -F --body-file -H --head -l --label -m --milestone -p --project -r --reviewer -T --template -t --title -R --repo --recover'.split(
    ' '
  )
)
const mergeValueFlags = new Set(
  '-A --author-email -b --body -F --body-file --match-head-commit -t --subject -R --repo'.split(' ')
)
const wrapped = /\bgit\b[^;&|\n]*\spush\b|\bgh\s+pr\s+(create|new|merge)\b/
// Movem o HEAD: o que vem depois deles não dá para conferir antes de rodarem.
const moves = new Set(
  'commit merge rebase cherry-pick revert am pull switch checkout reset branch update-ref fetch tag'.split(' ')
)
// Só como primeira palavra: mais adiante, poderia ser o valor de outra opção.
const asksHelp = words => words[0] === '--help' || words[0] === '-h'

function positionals(words, valueFlags) {
  const found = []
  for (let i = 0; i < words.length; i++) {
    if (valueFlags.has(words[i])) i++
    else if (!words[i].startsWith('-') && !/^\d?[<>]/.test(words[i])) found.push(words[i])
    else if (/^\d?[<>]+$/.test(words[i])) i++
  }
  return found
}

// Os valores de uma opção; `undefined` quando uma opção curta vem grudada em outra e não dá para ter certeza.
function valuesOf(words, names, valueFlags) {
  const values = []
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    if (/^-[^-]./.test(word)) return undefined
    const long = names.find(name => name.startsWith('--') && word.startsWith(`${name}=`))
    if (long) values.push(word.slice(long.length + 1))
    else if (names.includes(word)) values.push(words[i + 1] ?? '')
    if (valueFlags.has(word)) i++
  }
  return values
}

// O --head de `gh pr create`: '' quando não há, `undefined` quando não está claro.
function headIn(words) {
  const heads = valuesOf(words, ['-H', '--head'], createValueFlags)
  return !heads || heads.length > 1 || heads[0] === '' ? undefined : (heads[0] ?? '')
}

function ofPush(words) {
  if (asksHelp(words)) return []
  if (words.some(word => /^--(all|branches|mirror|tags|follow-tags)$/.test(word)))
    return [{ problem: 'faça push de uma branch por vez, pelo nome.' }]
  const refs = positionals(words, pushValueFlags).slice(1)
  if (['--delete', '-d', '--dry-run', '-n'].some(flag => words.includes(flag))) return []
  // Sem dizer a branch, a configuração do Git decide o que sai.
  if (!refs.length) return [{ ref: 'HEAD', implicit: true }]
  if (refs.some(spec => /^\+?:$/.test(spec)))
    return [{ problem: '":" publica toda branch de mesmo nome. Faça push de uma, pelo nome.' }]
  return refs
    .map(spec => spec.replace(/^\+/, '').split(':')[0])
    .filter(Boolean)
    .map(ref => ({ ref: ref === '@' ? 'HEAD' : ref }))
}

function ofPullRequest(words, gh) {
  const pr = words.indexOf('pr', gh)
  const rest = words.slice(pr + 2)
  const action = words[pr + 1] === 'new' ? 'create' : words[pr + 1]
  if (!/^(create|merge)$/.test(action) || asksHelp(rest)) return []
  if (words.some(word => /^(-R|--repo(=|$)|GH_REPO=)/.test(word)))
    return [{ problem: 'só dá para conferir branch ou PR deste repositório.' }]
  if (action === 'merge') {
    if (rest.includes('--disable-auto')) return []
    const shas = valuesOf(rest, ['--match-head-commit'], mergeValueFlags)
    return [{ pull: positionals(rest, mergeValueFlags)[0] ?? '', sha: shas?.length === 1 ? shas[0] : '' }]
  }
  const head = headIn(rest)
  if (head === undefined)
    return [{ problem: 'escreva cada opção separada do valor e das outras, com um --head no máximo.' }]
  if (head.includes(':')) return [{ problem: 'só dá para conferir branch ou PR deste repositório.' }]
  return [{ head }]
}

// Na ordem do comando: { ref } de um push (`implicit` quando ele não diz a branch), { head } de um PR novo e { pull, sha } de uma integração ('' é a branch atual, ou
// o PR dela), ou { problem }. `dir` é para onde um `cd` foi antes.
export function publications(source) {
  const found = []
  let moved = false
  // O diretório em cada profundidade: ao sair do subshell, vale o de antes.
  const dirs = [undefined]
  for (const { words, depth } of commandsOf(source)) {
    while (dirs.length <= depth) dirs.push(dirs.at(-1))
    dirs.length = depth + 1
    if (!words.length) continue
    const shell = words.findIndex(word => /^(.*\/)?(ba|z|da)?sh$|^(eval|xargs|ssh)$/.test(word))
    if (shell >= 0 && wrapped.test(words.slice(shell + 1).join(' '))) {
      found.push({ problem: 'rode o push ou o comando de PR direto, não dentro de outro shell.' })
      continue
    }
    if (words[0] === 'cd' || words[0] === 'pushd')
      dirs[depth] =
        dirs[depth] === undefined || words[1]?.startsWith('/') ? (words[1] ?? '~') : `${dirs[depth]}/${words[1]}`
    const dir = dirs[depth]
    const git = words.findIndex(word => /^(.*\/)?git$/.test(word))
    const gh = words.findIndex((word, i) => /^(.*\/)?gh$/.test(word) && words.indexOf('pr', i) > i)
    let here = []
    if (
      words.some((word, i) => /^(.*\/)?gh$/.test(word) && words[i + 1] === 'repo' && words[i + 2] === 'create') &&
      words.includes('--push')
    )
      here = [{ problem: 'crie o repositório sem --push, e faça o push num comando separado.' }]
    if (git >= 0) {
      let at = git + 1
      let elsewhere = words.slice(0, git).some(word => /^GIT_(DIR|WORK_TREE)=/.test(word))
      for (; words[at]?.startsWith('-'); at++) {
        elsewhere ||= /^--(git-dir|work-tree|namespace)=/.test(words[at])
        if (gitValueFlags.has(words[at])) {
          elsewhere ||= words[at] !== '-c' && words[at + 1] !== '.'
          at++
        }
      }
      if (words[at] === 'push')
        here = elsewhere
          ? [{ problem: 'rode o push no próprio repositório, sem -C.', elsewhere }]
          : ofPush(words.slice(at + 1))
      else if (
        moves.has(words[at]) &&
        !(
          words[at] === 'branch' &&
          words.slice(at + 1).every(word => /^(--show-current|--list|--all|-[arv]+)$/.test(word))
        )
      )
        moved = true
    }
    if (gh >= 0) {
      here = ofPullRequest(words, gh)
      if (words[words.indexOf('pr', gh) + 1] === 'checkout') moved = true
    }
    if (here.length && moved)
      here = [{ problem: 'publique num comando separado, depois do commit, para dar para conferir o que sai.' }]
    found.push(...here.map(publication => (dir === undefined ? publication : { ...publication, dir })))
  }
  return found
}
