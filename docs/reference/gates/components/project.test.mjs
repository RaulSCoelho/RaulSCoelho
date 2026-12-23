// A trava: confere os componentes do projeto. Os testes dela mesma estão em check.test.mjs.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { checkComponents } from './check.mjs'
import { files, UI } from './config.mjs'

// A raiz do projeto, a partir de tools/gates/components/.
const root = fileURLToPath(new URL('../../../', import.meta.url))
const exceptions = JSON.parse(readFileSync(new URL('exceptions.json', import.meta.url), 'utf8'))

test('todo componente está no lugar certo e parte da biblioteca adotada', () => {
  const paths = globSync(files, { cwd: root })
  // Caminho errado em config.mjs conferiria nada e passaria.
  assert.ok(
    paths.some(path => path.startsWith(UI)),
    `nenhum componente em ${UI}`
  )
  assert.ok(
    paths.some(path => !path.startsWith(UI)),
    'nenhum arquivo de app encontrado'
  )
  assert.deepEqual(
    checkComponents(Object.fromEntries(paths.map(path => [path, readFileSync(root + path, 'utf8')])), exceptions),
    []
  )
})
