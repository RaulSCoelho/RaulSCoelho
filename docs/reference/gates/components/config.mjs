// O que cada projeto adapta: onde ficam os componentes, a biblioteca que é a base deles e o que prende um ao app.

// O package de UI: a pasta dos componentes e o caminho pelo qual os apps os importam.
export const UI = 'packages/ui/src/components/'
export const UI_IMPORT = '@acme/ui/components/'
export const STYLES = 'packages/ui/src/styles/globals.css'

// Todo .tsx do package de UI, e todo .tsx e .css dos apps.
export const files = ['packages/ui/src/components/**/*.tsx', 'apps/*/src/**/*.{tsx,css}']

// A fundação aprovada. `components` são os nomes de arquivo que vêm dela: os da biblioteca adotada ou, com design system
// próprio, os primitives aprovados. Lista de ui.shadcn.com/r/index.json em 2026-12-22; acrescente um nome quando o usar.
export const library = {
  name: 'shadcn',
  // A pasta deles. Com primitives/ e composites/ separados, aponte para primitives/.
  folder: UI,
  components: new Set(
    'accordion alert alert-dialog aspect-ratio attachment avatar badge breadcrumb bubble button button-group calendar card carousel chart checkbox code-block collapsible combobox command context-menu dialog direction drawer dropdown-menu empty field form hover-card input input-group input-otp item kbd label marker menubar message message-scroller native-select navigation-menu pagination popover progress questionnaire radio-group resizable scroll-area select separator sheet sidebar skeleton slider sonner spinner switch table tabs textarea toast toggle toggle-group tooltip trace'.split(
      ' '
    )
  ),
  // O que usar no lugar de uma caixa feita à mão.
  boxes: 'Item, Alert, Card, Empty ou Badge'
}

// Um import destes prende o componente ao app: rota, sessão, API ou código próprio dele. Traduzir um texto, juntar classes
// ou mostrar uma imagem não prende. Import relativo chega aqui já como `@/`.
export const appSpecific =
  /^(@\/(?!components\/|i18n(\/|$)|lib\/(utils|cn)$)|next\/(?!image$|dynamic$|font\/|script$)|better-auth)/

// Arquivos que o framework exige no app (App Router do Next).
export const routeFile =
  /\/src\/app\/(.+\/)?(page|layout|template|default|loading|error|global-error|not-found|forbidden|unauthorized|icon|apple-icon|opengraph-image|twitter-image)\.tsx$/

// Testes e exemplos não são componentes do produto.
export const notComponent = /\.(test|spec|stories)\.tsx$/

// Elementos que o app não escreve crus, porque o package de UI tem o componente. Deixe só os que ele já tem, e acrescente
// cada um junto com o componente. `style` fica: CSS não nasce no app.
export const rawElements =
  'button input textarea select dialog label fieldset form table details progress hr svg h1 main style'.split(' ')
