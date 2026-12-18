---
name: unit-testing
description: Padrões obrigatórios para testes de SuiteScripts neste projeto (Jest + stubs N/* de @oracle/suitecloud-unit-testing, testes em suitescripts/tests/<custom>/*.test.ts, jest.mock de módulos N/*, import * as, jest.mocked, propriedades de N/runtime, contexto falso de entry point, o que testar). Use SEMPRE que for criar, editar ou revisar testes de SuiteScript, ou ao implementar lógica não trivial numa custom (regra, parser, serviço, entry point) que precisa de teste.
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# Testes de SuiteScript

Os testes rodam com **Jest** e os stubs de `N/*` do [`@oracle/suitecloud-unit-testing`](https://github.com/oracle/netsuite-suitecloud-sdk/tree/master/packages/unit-testing), fora da conta NetSuite. A configuração fica em `suitescripts/jest.config.mjs`.

## Comandos

- `pnpm test`: todos os testes. Faz parte do `pnpm verify`.
- `pnpm --filter @acme/suitescripts exec jest tests/<custom>`: só uma custom.
- `pnpm --filter @acme/suitescripts exec jest -t "<nome do teste>"`: só um teste.

## Onde ficam

- `suitescripts/tests/<nome-da-custom>/<arquivo>.test.ts`, fora de `src/`. O Rollup publica tudo o que está em `src/`, e um teste dentro dele iria para a conta.
- Um arquivo de teste por módulo testado, com o mesmo nome: `services/catalog-sync.ts` → `catalog-sync.test.ts`.
- Os tipos vêm de `suitescripts/tests/tsconfig.json` (`jest` e `node`). O `pnpm typecheck` confere os testes.

## O que testar

Teste o que tem decisão: regras, validação de entrada, parsers, cálculos, montagem de resposta, fallback em falha, permissões e recusas. Não teste o que só repassa uma chamada para o NetSuite.

Para cada entry point ou serviço testado, cubra:

- o caminho feliz;
- cada recusa (`INVALID_INPUT`, `FORBIDDEN`, `NOT_FOUND`), com a entrada que a provoca;
- a falha inesperada: a resposta não pode vazar `error.message` ou detalhes internos;
- os casos de borda do desenho (conta de sandbox, lista vazia, registro ausente, JSON inválido).

## Código puro

Funções sem `N/*` são testadas direto, sem mock:

```ts
import { baseAccountId } from '../../src/<custom>/core/rules'

it('tira o sufixo de sandbox', () => {
  expect(baseAccountId('1234567_sb1')).toBe('1234567')
})
```

## Código com `N/*`

1. Declare `jest.mock('N/<módulo>')` para cada módulo que o código usa, inclusive `N/log`. O stub da Oracle vira mock automático: todos os métodos são `jest.fn()` e devolvem `undefined`.
2. Importe o módulo **como o código importa**, com `import * as record from 'N/record'`, e nunca com import default. A config usa `importInterop: 'none'` para imitar o AMD do NetSuite, porque os stubs definem os métodos no protótipo.
3. Use `jest.mocked(modulo)` para ter tipos de mock e arme os retornos de cada teste. Os mocks são zerados entre os testes (`resetMocks`), então arme no `beforeEach` ou no próprio teste.
4. Objetos devolvidos pelo NetSuite (`Record`, `ResultSet`, `ClientResponse`) são falsos mínimos, só com o que o código usa, convertidos com `as unknown as ReturnType<typeof modulo.metodo>`.

```ts
import * as query from 'N/query'
import * as record from 'N/record'

import { readLocalCatalog } from '../../src/<custom>/services/local-catalog'

jest.mock('N/query')
jest.mock('N/record')
jest.mock('N/log')

const mockQuery = jest.mocked(query)
const mockRecord = jest.mocked(record)

it('JSON inválido devolve null', () => {
  mockQuery.runSuiteQL.mockReturnValue({ asMappedResults: () => [{ id: 7 }] } as unknown as ReturnType<
    typeof query.runSuiteQL
  >)
  mockRecord.load.mockReturnValue({ getValue: () => '{' } as unknown as ReturnType<typeof record.load>)
  expect(readLocalCatalog()).toBeNull()
})
```

### Propriedades de `N/runtime`

`runtime.accountId`, `runtime.envType` e `runtime.EnvType` são propriedades, não funções. Defina com `Object.assign` no próprio módulo, que é o mesmo objeto que o código lê:

```ts
import * as runtime from 'N/runtime'

jest.mock('N/runtime')

beforeEach(() => {
  Object.assign(runtime, { accountId: '1234567_SB1', envType: 'SANDBOX', EnvType: { SANDBOX: 'SANDBOX' } })
  jest.mocked(runtime).getCurrentScript.mockReturnValue({
    getParameter: () => 'valor'
  } as unknown as ReturnType<typeof runtime.getCurrentScript>)
})
```

### Entry points

Chame a função exportada (`onRequest`, `get`, `beforeSubmit`, `execute`...) com um contexto falso, só com o que o script usa, e confira o efeito: a resposta escrita, o registro salvo ou o erro.

```ts
function call(parameters: Record<string, string>, method = 'GET') {
  const write = jest.fn()
  const context = { request: { method, parameters }, response: { setHeader: jest.fn(), write } }
  onRequest(context as unknown as EntryPoints.Suitelet.onRequestContext)
  return JSON.parse(String(write.mock.calls[0]?.[0]))
}
```

## Regras

- Nunca fale com a conta NetSuite nem com a rede num teste. Tudo o que sai do processo é mock.
- Não teste o mock: confira o comportamento do código, como o retorno, o que foi gravado (`toHaveBeenCalledWith`) ou o que não foi (`not.toHaveBeenCalled`).
- Nomes de `describe` e `it` em português, dizendo o comportamento esperado ("com timeout, mantém a cópia anterior").
- IDs vêm do arquivo central da custom (por exemplo, `ids.ts`), também nos testes.
- Um teste que precisa de um módulo sem stub da Oracle usa `jest.mock('<módulo>', () => ({ ... }))` com fábrica.
- Teste quebrado se corrige no código ou no teste, com motivo. Nunca use `it.skip` nem apague o teste para o `pnpm verify` passar.

## Checklist

- [ ] Teste em `suitescripts/tests/<custom>/`, nunca em `src/`.
- [ ] `jest.mock` para todo módulo `N/*` usado, inclusive `N/log`.
- [ ] Módulos `N/*` importados com `import * as`.
- [ ] Caminho feliz, recusas, falha inesperada sem vazar detalhe e casos de borda cobertos.
- [ ] `pnpm test` e `pnpm typecheck` passam.
