// O que cada projeto adapta: caminhos, revisões e revisor. O motor (gate.mjs e publications.mjs) não conhece a stack.
// Os caminhos abaixo são de um monorepo com apps/, packages/ui e infra/. `gate.mjs status` mostra quantos arquivos cada
// revisão cobre: zero onde deveria haver algo é caminho errado, e a trava não cobraria nada.

// A branch remota cujo conteúdo já foi revisado. Enquanto ela não existir, tudo no repositório é novo.
export const MAIN = 'origin/main'

// Tudo é código, menos isto. Lista do que sai, e não do que entra, para um tipo de arquivo novo já nascer coberto.
const notCode = [
  /\.(md|txt|png|jpe?g|gif|webp|avif|ico|woff2?|pdf|mp4)$/,
  /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock|bun\.lock|skills-lock\.json|LICENSE)$/,
  // Textos traduzidos.
  /(^|\/)messages\/[^/]+\.json$/,
  // Skills copiadas: passam pela admissão da cadeia de suprimentos.
  /^(\.agents|\.claude\/(skills|agents))\//
]
const isCode = path => !notCode.some(pattern => pattern.test(path))
const isTest = path => /\.(test|spec)\.[cm]?[jt]sx?$/.test(path)

const isUi = path =>
  isCode(path) &&
  !isTest(path) &&
  (path.startsWith('packages/ui/src/') || /^(apps|packages)\/.*\.(tsx|css)$/.test(path))

// As superfícies de docs/security.md, por pasta inteira. Uma nova entra aqui na tarefa que a criar.
const sensitive = [
  /^apps\/api\//,
  /^infra\//,
  /^\.github\//,
  /^\.claude\/settings/,
  /^tools\/gates\//,
  /^pnpm-workspace\.yaml$/
]
const isSensitive = path => isCode(path) && sensitive.some(pattern => pattern.test(path))

// Que arquivos cada revisão cobre. Sem uma destas skills, troque pela que o projeto usa, aqui e nos testes. As de `skill` contam quando a skill é carregada; `independent` é a do revisor abaixo.
export const reviews = {
  'web-design-guidelines': { covers: isUi, skill: true, skipsDeleted: true },
  'modern-web-guidance': { covers: isUi, skill: true, skipsDeleted: true },
  'differential-review': { covers: isSensitive, skill: true },
  independent: { covers: isCode }
}

// O revisor cruzado: roda numa cópia limpa do commit e escreve o parecer em `report`. Troque pelo que o projeto adotou.
export const reviewer = {
  name: 'codex',
  command: (base, report) => ['codex', 'exec', 'review', '--base', base, '-o', report],
  // Achado que não deixa a revisão contar. É o formato do Codex: "[P1] Título — arquivo:linha".
  blocking: /\[P[01]\]/
}

// Plano alterado na branch não vira PR com caixa aberta, menos as da seção de fechamento (PR, checks, integração).
export const plans = /^docs\/(superpowers\/)?plans\/.+\.md$/
export const closingHeading = /^[\d.\s]*(fechamento|closing)\b/i

// As próprias travas e o que as liga: mudar pede aprovação do responsável.
export const guarded = ['tools/gates/', '.claude/settings.json', '.claude/settings.local.json']
