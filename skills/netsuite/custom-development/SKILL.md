---
name: custom-development
description: Padrões obrigatórios para desenvolver customs NetSuite neste projeto (SuiteScript 2.1 + TypeScript, estrutura de pastas, arquivo central de IDs, prefixos e nomenclatura de IDs). Use SEMPRE que for criar, editar ou revisar scripts em suitescripts/src/ ou objetos SDF em sdf/src/Objects/ de uma custom, ou ao criar uma nova custom, record, campo, lista, script, parâmetro ou deployment.
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# Desenvolvimento de customs

Aplique estas regras sempre que trabalhar nos scripts ou objetos de uma custom.

## Linguagem

As novas customs devem ser desenvolvidas em **SuiteScript 2.1 com TypeScript**. JavaScript puro só deve ser usado quando houver uma necessidade específica.

## Estrutura de pastas

Os scripts de cada custom devem ficar em:

`/suitescripts/src/<nome-da-custom>/`

Os objetos SDF relacionados à custom devem ficar em:

`/sdf/src/Objects/<nome-da-custom>/`

Exemplo:

```
/suitescripts/src/vendor-evaluation/
/sdf/src/Objects/vendor-evaluation/
```

O nome da custom deve ser **curto, descritivo, em inglês e específico**. Antes de definir qualquer nome, sempre avaliar se ele não ficou generalista demais, pois isso pode gerar ambiguidade, conflito ou duplicação no futuro.

Exemplo: prefira `vendor-evaluation` em vez de `evaluation`.

## IDs e campos

Cada custom deve possuir um **arquivo central responsável pelos IDs utilizados pelo código**, por exemplo `ids.ts` ou `constants.ts`.

Esse arquivo deve concentrar constantes como:

- `RECORD_IDS`
- `LIST_IDS`
- `*_FIELDS`
- `ENTITY_FIELDS`
- `SUBLIST_IDS`
- `PAGE_FIELDS`
- `BUTTON_IDS`
- `DOM_IDS`
- `SCRIPT_IDS`
- `SCRIPT_PARAMS`
- `DEPLOYMENT_IDS`
- outros IDs específicos da custom

**Nunca utilizar IDs do NetSuite escritos diretamente no código.** Scripts devem sempre importar os IDs desse arquivo central.

Evitar:

```ts
record.load({ type: 'customrecord_vndev_questionnaire' })
```

Preferir:

```ts
record.load({ type: RECORD_IDS.QUESTIONNAIRE })
```

Isso centraliza alterações, reduz erros de digitação, facilita manutenção e permite identificar rapidamente todos os objetos utilizados pela custom.

Ao criar ou alterar um objeto SDF (record, campo, lista, script, deployment, parâmetro), mantenha o arquivo central de IDs sincronizado com ele.

## Nomenclatura dos IDs

Os IDs devem ser **curtos, descritivos, em inglês e específicos ao contexto**. Antes de criar qualquer ID ou campo, sempre avaliar se o nome pode ser confundido com outro recurso no futuro.

Prefira:

`custrecord_vndev_aopt_score`

em vez de:

`custrecord_vndev_score`

quando o campo representa especificamente o score de uma **answer option**.

Cada custom deve possuir um **prefixo próprio e consistente**, com até 5 caracteres, utilizado nos seus records, campos, listas, scripts, parâmetros e deployments.

Exemplo para `vendor-evaluation` (prefixo `vndev`):

```
customrecord_vndev_question
custrecord_vndev_qst_weight
customscript_vndev_vendor_ue
customdeploy_vndev_vendor_ue
```

Quando existirem vários tipos de objeto dentro da mesma custom, utilizar também uma abreviação do objeto para evitar IDs genéricos, como `qst` para question, `aopt` para answer option, `vans` para vendor answer e `vcat` para vendor category.

## Custom autocontida

Uma custom **não importa nada de fora da própria pasta** (`/suitescripts/src/<nome-da-custom>/`), nem de `suitescripts/src/utils/` nem de outra custom. Assim ela vai inteira num bundle ou num deploy, sem depender de outro bundle ou de arquivos que outra custom pode mudar.

- `suitescripts/src/utils/` é **só referência**. Quando a custom precisa de um util, crie em `/suitescripts/src/<nome-da-custom>/utils/` a versão que ela usa: só o necessário, adaptada a ela e melhorada (corrija bugs, tire o que não serve, otimize).
- Lógica não trivial do util novo ganha teste Jest em `suitescripts/tests/<nome-da-custom>/*.test.ts`, seguindo a skill `unit-testing`.
- Ao criar a custom, acrescente-a ao bloco `import/no-restricted-paths` do `suitescripts/eslint.config.mjs`, que recusa no lint qualquer import de fora da pasta.
- Customs antigas que importam `utils/` não são refatoradas fora do escopo pedido.
- **Produtos de uma suíte** (por exemplo, a suíte fictícia AcmeApps) ficam em `suitescripts/src/acme-apps/<produto>/`, ao lado do base (`suitescripts/src/acme-apps/base/`), com testes em `suitescripts/tests/acme-apps/<produto>/` e objetos em `sdf/src/Objects/acme-apps/<produto>/`. Cada um é uma custom autocontida com bundle próprio: não importa do base nem de outro produto, usa a cópia do kit em `acme-apps-kit/` e ganha uma zona própria no `import/no-restricted-paths`.

## Log level e logs de debug

O padrão de todos os deployments de scripts é o log level **ERROR** (`<loglevel>ERROR</loglevel>` no objeto SDF do deployment). Assim, em produção, só os erros ficam registrados.

Nos pontos em que fizer sentido para investigar um problema (entradas e saídas relevantes, decisões de fluxo, valores calculados, resultados de buscas), adicione `log.debug(title, details)`. Esses logs ficam silenciosos com o nível ERROR e passam a aparecer quando o deployment é alterado temporariamente para DEBUG.

- Use `log.debug` para o rastreio do fluxo e `log.error` para as falhas.
- Não espalhe logs sem valor diagnóstico, como logs em cada linha ou dentro de loops grandes sem necessidade.
- Use títulos descritivos, para que seja fácil filtrar os logs na execução.

## SuiteQL com mais de 1000 linhas

`query.runSuiteQLPaged` (usado por `suiteQL({ unlimited: true })` e `suiteQL({ pagination })`) busca cada página executando a query de novo. Se a ordenação não for única e estável, as páginas se sobrepõem: linhas repetidas e linhas faltando, **sem erro**. A Oracle exige uma ordenação única e sem ambiguidade.

Comportamento observado em sandbox, numa base com alguns milhares de fornecedores lidos em páginas de 1000:

- Sem `ORDER BY`: a última página veio cheia (1000 linhas) em vez de trazer só o restante, repetindo o começo. O export saiu com mais linhas que o total real, com IDs repetidos e outros faltando.
- `ORDER BY v.companyname, v.id`: o mesmo erro, mesmo sendo uma ordenação única.
- `ORDER BY v.id`: páginas corretas.

Regras para código novo ou alterado:

- Query que pode passar de 1000 linhas e usa `runSuiteQLPaged`: `ORDER BY` **só pelo id** (`ORDER BY t.id`). A ordenação para exibição (nome, data) é feita depois, no script.
- Alternativa determinística: lotes por id, com `WHERE t.id > ? ORDER BY t.id` dentro de `SELECT * FROM (...) WHERE ROWNUM <= 1000`, continuando a partir do último id lido. Comece abaixo de qualquer id (`Number.MIN_SAFE_INTEGER`), porque existem registros de sistema com id negativo. Exemplo: uma função `findAllVendors` nos utils da custom, que lê todos os fornecedores nesses lotes.
- Teste com dados reais conferindo o total: linhas lidas = `SELECT COUNT(*)` da mesma query e nenhum id repetido. Conferir só a primeira página não revela o problema.

Código já em uso que pagina sem `ORDER BY` pelo id, como chamadores antigos de `unlimited: true`, pode estar perdendo linhas. Se aparecerem registros faltando ou duplicados nessas customs, comece por esta causa.

## Checklist

Antes de concluir qualquer alteração em uma custom, verifique:

- [ ] Código em TypeScript (SuiteScript 2.1), salvo necessidade específica justificada.
- [ ] Scripts em `/suitescripts/src/<nome-da-custom>/` e objetos em `/sdf/src/Objects/<nome-da-custom>/`.
- [ ] Nome da custom curto, em inglês e específico (não genérico).
- [ ] Nenhum import de fora da pasta da custom; utils próprios em `<nome-da-custom>/utils/`, e a custom no bloco `import/no-restricted-paths` do ESLint.
- [ ] Nenhum ID do NetSuite hardcoded nos scripts — tudo importado do arquivo central de IDs.
- [ ] Arquivo central de IDs atualizado com todos os objetos novos ou alterados.
- [ ] Todos os IDs usam o prefixo da custom (até 5 caracteres) e, quando aplicável, a abreviação do objeto.
- [ ] Deployments com log level `ERROR` e `log.debug` nos pontos úteis para debug.
- [ ] SuiteQL paginada (`unlimited`/`pagination`) com `ORDER BY` só pelo id, ou em lotes por id, e total conferido contra o `COUNT(*)`.
