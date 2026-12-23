// Duas regras para todo componente:
// 1. o genérico nasce no package de UI; o app fica só com o que depende de rota, API, sessão ou regra dele, e nunca decide
//    aparência;
// 2. um componente parte da biblioteca adotada, ou de peças dela, e diz de quais: `// shadcn: input-group, button`.
// Exceções ficam em exceptions.json, que só muda com a aprovação do responsável.
import { posix } from 'node:path'

import ts from 'typescript'

import { appSpecific, library, notComponent, rawElements, routeFile, STYLES, UI, UI_IMPORT } from './config.mjs'

// Classes que dizem como algo se parece. Layout (flex, grid, gap, tamanho, margem, espaçamento, posição) não está aqui.
const look =
  /^-?(bg|text|font|border|divide|rounded|shadow|ring|outline|leading|tracking|opacity|fill|stroke|decoration|accent|caret|from|via|to|inset-shadow|text-shadow|inset-ring|grayscale|sepia|invert|saturate|contrast|hue-rotate|mix-blend|scale|rotate|skew|delay|blur|backdrop|drop-shadow|brightness|animate|transition|duration|ease|underline-offset)-[\w[(]/
const lookWord =
  /^(border|rounded|shadow|ring|outline|underline|no-underline|line-through|overline|italic|uppercase|lowercase|capitalize|antialiased|tabular-nums|grayscale|sepia|invert|blur|transition)$/
const textLayout = /^text-(left|center|right|start|end|balance|pretty|wrap|nowrap|ellipsis)$/
// `sm:hover:bg-muted!` → `bg-muted`; `[&_p]:font-bold` → `font-bold`; `[color:red]` fica, e é sempre aparência.
const bare = token =>
  token
    .replace(/!$/, '')
    .replace(/^((\[[^\]]*\]|[\w@/*-]+(\[[^\]]*\]|\([^)]*\))?):)+(?=[^\]]*(\[|$))/, '')
    .replace(/^!/, '')
// `[grid-area:main]` só posiciona.
const layoutProperty =
  /^\[(--|grid|flex|align|justify|place|order|gap|(min-|max-)?(width|height|inline-size|block-size)|margin|padding|inset|top|right|bottom|left|position|overflow|display|contain)/
const looks = (token, inClass) => {
  const name = bare(token)
  return (
    !textLayout.test(name) &&
    (look.test(name) || (inClass && (lookWord.test(name) || (/^\[[\w-]+:/.test(name) && !layoutProperty.test(name)))))
  )
}

// Só juntam classes. `buttonVariants({ variant: 'outline' })` escolhe uma variante, e não escreve classe.
const joins = /^(cn|clsx|cx|cva|twMerge)$/
const picksVariant = node => ts.isCallExpression(node) && /Variants$/.test(node.expression.getText())
const isJoinArgument = node => ts.isCallExpression(node.parent) && joins.test(node.parent.expression.getText())
const holdsCode = node => ts.isArrowFunction(node) || ts.isFunctionExpression(node)
// A parte de uma expressão que só escolhe: as strings dela nunca chegam ao resultado.
function conditionOf(node) {
  if (ts.isConditionalExpression(node)) return node.condition
  if (ts.isIfStatement(node) || ts.isSwitchStatement(node) || ts.isCaseClause(node)) return node.expression
  if (ts.isElementAccessExpression(node)) return node.argumentExpression
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return node.left
  return undefined
}
const comparison = new Set(['==', '===', '!=', '!==', '<', '>', '<=', '>='])

// Toda string que pode ser uma classe, e toda tag JSX com as strings do className: `classes` são as escritas ali, e `named`
// as que vêm de uma constante ou função do arquivo.
function read(path, code) {
  const strings = []
  const tags = []
  const values = new Map()
  const open = new Set()
  // Nomes que vêm de outro arquivo do app: o que há neles não se vê daqui.
  const outside = new Set()
  const source = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const scopeOf = node =>
    ts.findAncestor(node.parent, parent => ts.isBlock(parent) || ts.isSourceFile(parent) || ts.isFunctionLike(parent))
  const define = (name, value, scope) => values.set(name.text, [...(values.get(name.text) ?? []), { value, scope }])
  // A declaração a que um nome se refere: a mais interna em volta dele.
  const valueOf = node =>
    values
      .get(node.text)
      ?.filter(({ scope }) => scope.pos <= node.pos && node.end <= scope.end)
      .sort((a, b) => b.scope.pos - a.scope.pos)[0]?.value
  const collect = node => {
    if (ts.isImportDeclaration(node) && /^(@\/|\.)/.test(node.moduleSpecifier.text)) {
      const clause = node.importClause
      const bindings = clause?.namedBindings
      const names = bindings && ts.isNamedImports(bindings) ? bindings.elements : bindings ? [bindings] : []
      for (const { name } of [...(clause?.name ? [clause] : []), ...names]) outside.add(name.text)
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
      define(node.name, node.initializer, scopeOf(node))
    if (ts.isFunctionDeclaration(node) && node.name && node.body) define(node.name, node.body, scopeOf(node))
    // tones.map(tone => …): `tone` é um dos `tones`.
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.arguments[0] &&
      holdsCode(node.arguments[0])
    ) {
      const [first] = node.arguments[0].parameters
      if (first && ts.isIdentifier(first.name)) define(first.name, node.expression.expression, node.arguments[0])
    }
    ts.forEachChild(node, collect)
  }
  collect(source)
  const isText = node =>
    ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)
  const hidden = new Set()
  // Não é o nome de uma propriedade nem a função que junta as classes.
  const isValue = node =>
    node.parent.name !== node &&
    node.parent.propertyName !== node &&
    !(ts.isCallExpression(node.parent) && node.parent.expression === node && joins.test(node.text))
  // `where`: a tag, dentro do className dela; 'never' onde a string não vira classe, escrita direto em outro atributo ou numa
  // condição. O resto pode acabar numa classe, então é conferido: constante que só parece uma classe ganha outro nome.
  const walk = (node, where) => {
    if (ts.isImportDeclaration(node)) return
    if (typeof where === 'object' && ts.isIdentifier(node) && outside.has(node.text) && isValue(node) && !valueOf(node))
      hidden.add(node.text)
    // classes.title: só essa propriedade.
    if (typeof where === 'object' && ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
      const table = valueOf(node.expression)
      const property =
        table &&
        ts.isObjectLiteralExpression(table) &&
        table.properties.find(({ name }) => name?.getText() === node.name.text)
      if (property && ts.isPropertyAssignment(property))
        return walk(property.initializer, { classes: where.named ?? where.classes })
    }
    const value =
      ts.isIdentifier(node) &&
      (node.parent.name !== node || ts.isShorthandPropertyAssignment(node.parent)) &&
      valueOf(node)
    if (value) {
      if (typeof where === 'object' && !open.has(value)) {
        open.add(value)
        walk(value, { classes: where.named ?? where.classes })
        open.delete(value)
      }
      return
    }
    const condition = conditionOf(node)
    if (typeof where === 'object' && ts.isConditionalExpression(node)) where.chooses = true
    // cn({ underline: on }): a chave é a classe, e o valor é a condição. Numa tabela, { a: 'underline' }, é o contrário.
    if (typeof where === 'object' && ts.isPropertyAssignment(node) && isJoinArgument(node.parent)) {
      strings.push({ value: node.name.text ?? '', inClass: true })
      where.classes?.push(...(node.name.text ?? '').split(/\s+/).filter(Boolean))
      where.chooses = true
      return
    }
    if (typeof where === 'object' && picksVariant(node)) {
      // O className de dentro continua valendo.
      ts.forEachChild(node, child => walk(child, 'variant'))
      return
    }
    const styles =
      node.name?.getText() === 'style' &&
      (ts.isPropertyAssignment(node) ? node.initializer : ts.isShorthandPropertyAssignment(node) && node.name)
    const made = styles && (valueOf(ts.isCallExpression(styles) ? styles.expression : styles) ?? styles)
    // `style: 'currency'` de um formatador não tem objeto.
    if (made && /\{/.test(made.getText())) tags.push({ name: '', classes: [], named: [], style: true })
    if (ts.isBinaryExpression(node) && comparison.has(node.operatorToken.getText())) where = 'never'
    if (ts.isPropertyAssignment(node) && node.name.getText() === 'className')
      return walk(node.initializer, { classes: [] })
    if (ts.isShorthandPropertyAssignment(node) && node.name.text === 'className')
      return walk(node.name, { classes: [] })
    if (where === 'never' && (holdsCode(node) || ts.isObjectLiteralExpression(node))) where = undefined
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const own = { name: node.tagName.getText(), classes: [], named: [], style: false }
      tags.push(own)
      for (const attribute of node.attributes.properties) {
        const name = ts.isJsxAttribute(attribute) ? attribute.name.getText() : ''
        if (name === 'style') own.style = true
        walk(attribute, name === 'className' ? own : /class(name)?s?$/i.test(name) ? { classes: [] } : 'never')
      }
      return
    }
    if (isText(node)) {
      const tag = typeof where === 'object' ? where : undefined
      if (where !== 'never' && where !== 'variant') strings.push({ value: node.text, inClass: Boolean(tag) })
      tag?.classes.push(...node.text.split(/\s+/).filter(Boolean))
    }
    ts.forEachChild(node, child => walk(child, child === condition ? 'never' : where))
  }
  walk(source)
  return { strings, tags, hidden: [...hidden] }
}

const has = (classes, pattern) => classes.some(token => pattern.test(bare(token)))
// Caixa com canto arredondado e fundo, borda ou sombra: a biblioteca já tem.
const handMadeBox = ({ name, classes, named }) =>
  /^[a-z]/.test(name) &&
  has([...classes, ...named], /^rounded(-(?!none)|$)/) &&
  has([...classes, ...named], /^(bg-|border(-|$)|shadow(-|$))/)

// Tipos não dizem do que um componente precisa ao rodar.
const importsOf = code =>
  [...code.matchAll(/^import\s+(?!type\s)([^;"']*?from\s+)?["']([^"']+)["']/gm)]
    .filter(([, names]) => !/^\{(\s*type\s[^,}]+,?)+\s*\}/.test(names ?? ''))
    .map(([, , source]) => source)

// `files`: { caminho: código } dos arquivos de config.mjs. Devolve a lista de problemas.
export function checkComponents(files, exceptions = {}) {
  const { noLibrary = {}, appOnly = {} } = exceptions
  const problems = []
  const all = Object.keys(files)
  const paths = all.filter(path => path.endsWith('.tsx') && !notComponent.test(path))
  const resolve = (from, source) => {
    const target = source.startsWith(UI_IMPORT)
      ? UI + source.slice(UI_IMPORT.length)
      : source.startsWith('@/')
        ? `${from.slice(0, from.search(/(^|\/)src\//))}/src/${source.slice(2)}`.replace(/^\//, '')
        : source.startsWith('.')
          ? posix.join(posix.dirname(from), source)
          : null
    return target && (target.endsWith('.tsx') ? target : `${target}.tsx`)
  }

  // `../lib/session` em src/components é o mesmo que `@/lib/session`.
  const asAlias = (from, source) =>
    source.startsWith('.') ? posix.join(posix.dirname(from), source).replace(/^(.*?\/)?src\//, '@/') : source

  // Um componente tem base na biblioteca quando é dela ou usa um dela, direto ou não.
  const official = path =>
    posix.dirname(path) === posix.normalize(library.folder).replace(/\/$/, '') &&
    library.components.has(posix.basename(path, '.tsx'))
  const based = new Set(paths.filter(official))
  for (let before = -1; before !== based.size; ) {
    before = based.size
    for (const path of paths)
      if (importsOf(files[path]).some(source => based.has(resolve(path, source)))) based.add(path)
  }

  for (const [name, entries] of Object.entries({ noLibrary, appOnly }))
    for (const [path, why] of Object.entries(entries)) {
      if (!(path in files)) problems.push(`exceptions.json: ${path} (${name}) não existe. Remova.`)
      else if (typeof why !== 'string' || why.trim().length < 10)
        problems.push(`exceptions.json: ${path} (${name}) não tem motivo.`)
    }

  // A folha de estilos de um app só importa a compartilhada.
  for (const path of all.filter(name => name.endsWith('.css') && !name.startsWith(UI)))
    if (/[{}]/.test(files[path].replace(/\/\*.*?\*\//gs, '')))
      problems.push(`${path}: tem estilos próprios. Leve para ${STYLES}.`)

  const seen = new Map()
  for (const path of paths) {
    const code = files[path]
    const { strings, tags, hidden } = read(path, code)
    const imported = importsOf(code).map(source => resolve(path, source))

    if (path.startsWith(UI)) {
      if (official(path)) continue
      for (const tag of tags.filter(handMadeBox))
        problems.push(
          `${path}: <${tag.name}> é uma caixa feita à mão ("${[...tag.classes, ...tag.named].join(' ')}"). Use ${library.boxes}.`
        )
      if (path in noLibrary) continue
      const used = imported
        .filter(target => target && target in files && based.has(target))
        .map(target => posix.basename(target, '.tsx'))
        .sort()
      if (!used.length) {
        problems.push(
          `${path}: não usa nada de ${library.name}. Monte com os componentes dela; exceção pede a aprovação do responsável (exceptions.json).`
        )
        continue
      }
      const declaration = new RegExp(`^// ${library.name}: (.+)$`, 'm')
      const declared = (declaration.exec(code)?.[1].split(',') ?? []).map(name => name.trim()).sort()
      if (declared.join() !== used.join())
        problems.push(`${path}: diga do que ele é feito, numa linha própria: "// ${library.name}: ${used.join(', ')}".`)
      continue
    }

    if (!routeFile.test(path)) {
      if (!importsOf(code).some(source => appSpecific.test(asAlias(path, source))) && tags.length && !(path in appOnly))
        problems.push(
          `${path}: nada nele é deste app. Leve para o package de UI, com os textos por prop; exceção pede a aprovação do responsável (exceptions.json).`
        )
      const draws = tags.some(({ name }) => /^[a-z]/.test(name))
      if (draws && !imported.some(target => based.has(target)) && !(path in noLibrary))
        problems.push(
          `${path}: desenha elementos sem usar nada de ${library.name}. Monte no package de UI, com os componentes dela.`
        )
    }
    for (const { name } of tags.filter(({ name }) => rawElements.includes(name)))
      problems.push(`${path}: <${name}> cru. Use o componente do package de UI, ou crie lá.`)

    const styled = strings.flatMap(({ value, inClass }) => value.split(/\s+/).filter(token => looks(token, inClass)))
    if (styled.length)
      problems.push(
        `${path}: decide aparência (${[...new Set(styled)].join(' ')}). O app só tem classes de layout: use ou crie um componente, ou uma variante, no package de UI.`
      )
    if (tags.some(({ style }) => style))
      problems.push(`${path}: style inline. Leve para um componente do package de UI.`)

    if (hidden.length)
      problems.push(
        `${path}: classe que vem de outro arquivo (${hidden.join(', ')}), sem como conferir. Escreva-a aqui, ou leve para o package de UI.`
      )

    // Três classes ou mais já são um estilo; a segunda cópia faz dele um componente. Com alternativas
    // (`a ? 'x' : 'y'`), o conjunto não é um só, e fica para a revisão.
    for (const classes of tags
      .filter(tag => !tag.chooses)
      .map(tag => [...tag.classes, ...tag.named])
      .filter(all => all.length >= 3)) {
      const key = [...classes].sort().join(' ')
      if (seen.has(key))
        problems.push(
          `${path}: mesmas classes de ${seen.get(key)} ("${classes.join(' ')}"). Faça um componente no package de UI.`
        )
      else seen.set(key, path)
    }
  }
  return problems
}
