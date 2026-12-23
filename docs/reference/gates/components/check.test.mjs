// Testes da própria verificação, com arquivos de mentira. Ao adaptar config.mjs, adapte os caminhos e imports abaixo.
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { checkComponents } from './check.mjs'
import { library, rawElements, UI, UI_IMPORT } from './config.mjs'

const APP = 'apps/web/src/'
const COMPONENTS = `${APP}components/`
const base = {
  [`${library.folder}button.tsx`]: 'export const Button = () => <button />;',
  [`${library.folder}item.tsx`]: 'export const Item = () => <li />;'
}
const check = (path, code, exceptions) => checkComponents({ ...base, [path]: code }, exceptions)
const button = `import { Button } from "${UI_IMPORT}${library.folder.slice(UI.length)}button";\n`
const session = 'import { authClient } from "@/lib/auth-client";\n'

test('recusa componente genérico no app, mesmo que traduza os textos ou importe tipos do app', () => {
  const code = `${button}import { useTranslations } from "next-intl";\nimport type { ErrorKey } from "@/lib/errors";\nexport const PasswordInput = () => <Button />;`
  const path = `${COMPONENTS}password-input.tsx`
  assert.match(check(path, code).join(), /Leve para o package de UI/)
  assert.match(
    check(path, `// só deste app\n${code}`).join(),
    /Leve para o package de UI/,
    'comentário não cria exceção'
  )
  assert.deepEqual(check(path, code, { appOnly: { [path]: 'as regras de senha da nossa API' } }), [])
  assert.match(
    check(`${COMPONENTS}loading.tsx`, code).join(),
    /Leve para/,
    'nome de arquivo de rota fora de src/app não vale'
  )
  assert.deepEqual(check(`${COMPONENTS}sign-out.tsx`, session + code), [])
  assert.deepEqual(check(`${COMPONENTS}sign-out.tsx`, `${session}${code}`.replaceAll('"', "'")), [])
})

test('recusa aparência no app, mesmo num componente que usa a API', () => {
  const styled = jsx =>
    check(`${COMPONENTS}plan.tsx`, `${session}${button}const tones = ["x"];\nexport const Plan = () => ${jsx};`).join()
  for (const classes of [
    'rounded-xl',
    'bg-muted p-4',
    'text-sm',
    'sm:hover:text-[13px]',
    '[&_p]:font-bold',
    'border',
    '-tracking-wide',
    '[color:red]',
    'underline',
    'dark:bg-card!'
  ])
    assert.match(styled(`<div className="${classes}"><Button /></div>`), /decide aparência/, classes)
  assert.match(styled('<div className={cn("flex", on && "bg-muted")}><Button /></div>'), /bg-muted/)
  assert.match(styled('<div className={`flex ${x} shadow-lg`}><Button /></div>'), /shadow-lg/)
  assert.match(
    check(`${APP}app/page.tsx`, 'const tones = ["bg-brand"];\nexport default function Page() { return null; }').join(),
    /bg-brand/,
    'numa constante'
  )
  assert.match(styled('<div style={{ color: "red" }}><Button /></div>'), /style inline/)
  assert.equal(
    styled(
      '<div className="mx-auto grid max-w-sm grid-cols-[repeat(auto-fill,minmax(12ch,1fr))] gap-3 p-4 text-center text-balance sm:grid-cols-2 lg:pt-[calc(1rem+2px)] short:shrink-0"><Button variant="outline">the border is underlined</Button></div>'
    ),
    ''
  )
  assert.equal(styled('<div id="text-result" data-kind={"font-size"}><Button /></div>'), '', 'não é classe')
})

test('segue a classe até a constante, a função ou o estado de onde ela vem', () => {
  const from = (before, jsx) =>
    check(`${COMPONENTS}plan.tsx`, `${session}${button}${before}\nexport const Plan = () => ${jsx};`).join()
  assert.match(
    from('const box = "border rounded shadow";', '<div className={box}><Button /></div>'),
    /border rounded shadow/
  )
  assert.match(
    from('const tones = { a: "underline" };', '<div className={cn("flex", tones.a)}><Button /></div>'),
    /underline/
  )
  assert.match(from('const tone = () => "shadow";', '<div className={tone()}><Button /></div>'), /shadow/)
  assert.match(
    from('const tones = ["shadow"];', '<>{tones.map((tone) => <div key={tone} className={tone}><Button /></div>)}</>'),
    /shadow/
  )
  assert.match(from('const [tone] = useState("bg-muted");', '<Button className={tone} />'), /bg-muted/)
  assert.match(from('', '<Button className={name} onClick={() => setName("bg-muted")} />'), /bg-muted/)
  assert.match(
    from('const box = "underline";\nconst styles = { box };', '<div className={styles.box}><Button /></div>'),
    /underline/
  )
  assert.match(from('const className = "underline";', '<div {...{ className }}><Button /></div>'), /underline/)
  assert.match(from('', '<div {...{ className: "shadow" }}><Button /></div>'), /shadow/)
  assert.match(
    from('const plain = variant === "outline";', '<div className={plain && "shadow"}><Button /></div>'),
    /shadow/
  )
  assert.equal(
    from(
      'const plain = variant === "outline";',
      '<div className={plain ? "flex" : variant === "border" ? "grid" : "p-4"}><Button /></div>'
    ),
    '',
    'condição não é classe'
  )
})

test('a folha de estilos do app só importa a compartilhada', () => {
  const css = text => checkComponents({ [`${APP}app/globals.css`]: text }).join()
  assert.match(css('@import "@acme/ui/globals.css";\n.card { color: red; }'), /estilos próprios/)
  assert.equal(css('/* a { } */\n@import "@acme/ui/globals.css";\n@source "../";'), '')
})

test('recusa componente feito à mão, no app ou no package de UI', () => {
  const path = `${UI}stepper.tsx`
  assert.match(check(path, 'export const Stepper = () => <div />;').join(), /não usa nada de shadcn/)
  assert.deepEqual(
    check(path, 'export const Stepper = () => <div />;', { noLibrary: { [path]: 'ela não tem um passo a passo' } }),
    []
  )
  const notice =
    'import { usePathname } from "next/navigation";\nexport const Notice = () => <div role="alert">{usePathname()}</div>;'
  assert.match(check(`${COMPONENTS}notice.tsx`, notice).join(), /sem usar nada de shadcn/, 'mesmo sem classe')
  const logo = { [`${UI}logo.tsx`]: 'export const Logo = () => <i />;' }
  const withLogo = `import { usePathname } from "next/navigation";\nimport { Logo } from "${UI_IMPORT}logo";\nexport const Notice = () => <div><Logo />{usePathname()}</div>;`
  assert.match(
    checkComponents({ ...base, ...logo, [`${COMPONENTS}notice.tsx`]: withLogo }).join(),
    /notice\.tsx: desenha elementos/,
    'o logo não é da biblioteca'
  )
})

test('componente do package diz do que é feito, e não tem caixa à mão ao lado de um botão', () => {
  const path = `${UI}notice.tsx`
  const code = (declared, box = '') =>
    `${declared}${button}export const Notice = () => <div className="${box}"><Button className="rounded-full bg-muted" /></div>;`
  assert.match(check(path, code('')).join(), /"\/\/ shadcn: button"/)
  assert.match(check(path, code('// shadcn: button, item\n')).join(), /"\/\/ shadcn: button"/, 'diz mais do que usa')
  assert.deepEqual(check(path, code('// shadcn: button\n', 'flex rounded-md')), [])
  assert.match(check(path, code('// shadcn: button\n', 'rounded-md border p-4')).join(), /caixa feita à mão/)
  assert.match(check(path, code('// shadcn: button\n', 'sm:rounded-xl bg-muted')).join(), /caixa feita à mão/)
})

test('recusa exceção sem motivo ou de arquivo que não existe mais', () => {
  const path = `${UI}x.tsx`
  const problems = check(path, 'export const X = 1;', {
    noLibrary: { [path]: 'porque', [`${UI}gone.tsx`]: 'ela não tem isso' }
  })
  assert.match(problems.join(), /não tem motivo.*não existe/)
})

test('recusa elemento cru e classes copiadas no app', () => {
  for (const name of rawElements)
    assert.match(check(`${APP}app/page.tsx`, `export default () => <${name} />;`).join(), new RegExp(`<${name}> cru`))
  const layout = classes => `export default () => <p className="${classes}" />;`
  const pages = {
    [`${APP}app/a/page.tsx`]: layout('flex gap-2 p-4'),
    [`${APP}app/b/page.tsx`]: layout('p-4 flex gap-2')
  }
  assert.match(checkComponents(pages).join(), /mesmas classes de/)
})

test('pega o que uma revisão independente achou passando, e deixa de recusar o que é legítimo', () => {
  const page = code => check(`${APP}app/page.tsx`, code).join()
  const styled = classes => page(`export default () => <div className=${classes} />;`)
  for (const classes of ['"line-through"', '"hover:!bg-red-500"', '{cn({ underline: on })}'])
    assert.match(styled(classes), /decide aparência/, classes)
  for (const classes of [
    '"*:bg-muted"',
    '"**:text-red-500"',
    '"inset-shadow-sm"',
    '"no-underline"',
    '"hover:scale-105"',
    '"grayscale"',
    '{buttonVariants({ variant, className: "shadow" })}'
  ])
    assert.match(styled(classes), /decide aparência/, classes)
  assert.equal(styled('"[grid-area:main]"'), '')
  assert.equal(styled(`{buttonVariants({ variant: "outline" })}`), '', 'variante do catálogo')
  assert.equal(
    page('import { isAdmin } from "@/lib/session";\nexport default () => <div className={cn({ "p-4": isAdmin })} />;'),
    '',
    'condição'
  )
  assert.match(
    page('import { tone } from "../tone";\nexport default () => <div className={tone()} />;'),
    /outro arquivo \(tone\)/
  )
  for (const spread of [
    '{ style: colors }',
    '{ style }',
    '{ style: getStyle() }',
    '{ style: on ? { color: "red" } : undefined }'
  ])
    assert.match(
      page(
        `const colors = { color: "red" };\nconst style = { color: "red" };\nfunction getStyle() { return { color: "red" }; }\nexport default () => <div {...${spread}} />;`
      ),
      /style inline/,
      spread
    )
  assert.equal(
    page(
      'const all = { a: "flex gap-2", b: "grid gap-4" };\nexport default () => <><p className={all.a} /><p className={all.b} /></>;'
    ),
    '',
    'cada uma tem duas'
  )
  assert.match(
    page(
      'const row = "flex gap-2 p-4";\nexport default () => <><p className={row} /><p className="p-4 flex gap-2" /></>;'
    ),
    /mesmas classes/
  )
  assert.match(
    page('import { tone } from "../tone";\nexport default () => <div className={cn("flex", tone)} />;'),
    /outro arquivo \(tone\)/
  )
  assert.equal(page('import { cn } from "@/lib/utils";\nexport default () => <div className={cn("flex")} />;'), '')
  assert.match(
    page('const props = { style: { color: "red" } };\nexport default () => <div {...props} />;'),
    /style inline/
  )
  assert.equal(page('const price = { style: "currency" };\nexport default () => <div>{f(price)}</div>;'), '')
  assert.match(page('export default () => <style>{`a { color: red }`}</style>;'), /<style> cru/)
  assert.equal(page('export default () => <pre>{"<button>"}</pre>;'), '', 'texto não é elemento')
  assert.equal(
    page(
      'export default () => <><p className={on ? "flex gap-2" : "grid"} /><p className={on ? "flex gap-2" : "grid"} /></>;'
    ),
    ''
  )

  const generic = (name, imported, jsx = '<Button />') =>
    check(`${COMPONENTS}${name}.tsx`, `${button}${imported}\nexport const X = () => ${jsx};`).join()
  assert.match(generic('cta', 'import { cn } from "@/lib/utils";'), /nada nele é deste app/)
  assert.match(generic('photo', 'import Image from "next/image";'), /nada nele é deste app/)
  assert.equal(generic('sign-out', 'import { signOut } from "../lib/auth-client";'), '')
  assert.equal(generic('button.test', ''), '')
  assert.match(generic('send', 'import { useTranslations } from "@/i18n";'), /nada nele é deste app/)

  const card = '<div className="rounded shadow"><Button /></div>'
  const onKey = '<div className={cn("rounded-md", { "bg-muted": on })}><Button /></div>'
  assert.match(
    check(`${UI}notice.tsx`, `// shadcn: button\n${button}export const Notice = () => ${onKey};`).join(),
    /caixa feita à mão/
  )
  const usePath = 'import { usePathname } from "next/navigation";\n'
  const nav = {
    [`${COMPONENTS}nav-item.tsx`]: `${button}${usePath}export const NavItem = () => <Button>{usePathname()}</Button>;`,
    [`${COMPONENTS}nav.tsx`]: `${usePath}import { NavItem } from "./nav-item";\nexport const Nav = () => <nav aria-label={usePathname()}><NavItem /></nav>;`
  }
  assert.deepEqual(checkComponents({ ...base, ...nav }), [], 'base indireta')
  const single = checkComponents({
    ...base,
    'src/components/sign-out.tsx': `${button}import { signOut } from "../lib/auth-client";\nexport const SignOut = () => <Button onClick={signOut} />;`
  })
  assert.deepEqual(single, [], 'projeto sem monorepo')
  const handMade = check(`${UI}steps.tsx`, `export const Steps = () => <div className="rounded-lg bg-muted" />;`, {
    noLibrary: { [`${UI}steps.tsx`]: 'ela não tem um passo a passo' }
  })
  assert.match(handMade.join(), /caixa feita à mão/, 'a exceção é da base, não da caixa')
  assert.match(
    check(`${UI}composites/card.tsx`, `export const Card = () => ${card};`).join(),
    /não usa nada/,
    'o nome não basta'
  )
  assert.match(
    check(`${UI}notice.tsx`, `// shadcn: button\n${button}export const Notice = () => ${card};`).join(),
    /caixa feita à mão/
  )
})
