---
name: restlet
description: Padrões obrigatórios para RESTlets NetSuite neste projeto (SuiteScript 2.1 + TypeScript, sufixo _rl, RESTlet como camada HTTP, entrada como unknown, resposta padronizada, JSON.stringify em GET/DELETE e objeto em POST/PUT, export de delete, HttpError). Use SEMPRE que for criar, editar ou revisar um RESTlet (código .ts ou objetos SDF customscript/customdeploy de RESTlet).
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# RESTlets

Aplique estas regras sempre que trabalhar em um RESTlet. Elas complementam a skill `custom-development` (estrutura de pastas, arquivo central de IDs, prefixos e log level), que também deve ser seguida.

Os **RESTlets** devem ser desenvolvidos em **SuiteScript 2.1 com TypeScript**, utilizando somente os métodos HTTP realmente suportados pelo endpoint: `get`, `post`, `put` e/ou `delete`.

## Nome do script

Todo RESTlet deve terminar com o sufixo:

`_rl`

Exemplo:

```text
customscript_rcsyn_rl
```

No arquivo:

```text
rcsyn-rl.ts
```

E no cabeçalho:

```ts
/**
 * _rcsyn_rl
 * @NScriptName Record Sync RESTlet
 * @NScriptType RESTlet
 * @NApiVersion 2.1
 */
```

O nome deve identificar claramente a custom e a responsabilidade do endpoint, evitando nomes genéricos.

Antes de criar o objeto SDF, sempre verificar na documentação atual do NetSuite os **limites e restrições de IDs, nomes, parâmetros e deployments** antes de definir a nomenclatura.

## Responsabilidade do RESTlet

O arquivo principal deve funcionar como a **camada HTTP da custom**, responsável por:

- receber parâmetros ou body;
- encaminhar para a função responsável pelo processamento;
- padronizar a resposta;
- tratar erros da requisição.

A regra de negócio deve permanecer em utils ou módulos próprios da custom.

Exemplo:

```text
GET    → submitGet()
POST   → submitPost()
PUT    → submitPut()
DELETE → submitDelete()
```

## Tipagem da entrada

Dados recebidos externamente devem inicialmente ser tratados como `unknown`.

```ts
export function post(body: unknown) {
  // ...
}
```

A conversão para tipos específicos deve acontecer somente depois que os dados forem validados.

## Resposta padronizada

Resposta com dados:

```ts
{
  success: true,
  data: result
}
```

Resposta apenas com mensagem:

```ts
{
  success: true,
  message: 'Registro removido com sucesso.'
}
```

Resposta de erro:

```ts
{
  success: false,
  status: 400,
  message: 'Parâmetro obrigatório não informado.',
  error: ...
}
```

Quando existirem tipos globais para essas respostas, eles devem ser reutilizados:

```ts
HttpDataResponse<T>
HttpMessageResponse
HttpErrorResponse
```

## Serialização por método HTTP

Nos RESTlets, **GET e DELETE devem sempre retornar a resposta serializada com `JSON.stringify()`**.

Exemplo de GET:

```ts
export function get(params: unknown) {
  try {
    return JSON.stringify({
      success: true,
      data: submitGet(params)
    } satisfies HttpDataResponse<unknown>)
  } catch (error) {
    const isHttpError = error instanceof HttpError

    return JSON.stringify({
      success: false,
      status: isHttpError ? error.statusCode : 400,
      message: error.message,
      error: isHttpError ? error.data : error
    } satisfies HttpErrorResponse)
  }
}
```

POST e PUT podem retornar o objeto diretamente:

```ts
export function post(body: unknown) {
  try {
    return {
      success: true,
      data: submitPost(body)
    } satisfies HttpDataResponse<unknown>
  } catch (error) {
    const isHttpError = error instanceof HttpError

    return {
      success: false,
      status: isHttpError ? error.statusCode : 400,
      message: error.message,
      error: isHttpError ? error.data : error
    } satisfies HttpErrorResponse
  }
}
```

Regra:

```text
GET    → JSON.stringify(...)
DELETE → JSON.stringify(...)

POST   → objeto
PUT    → objeto
```

Isso deve ser mantido tanto nas respostas de sucesso quanto nas respostas de erro.

## DELETE

Como `delete` é uma palavra reservada do JavaScript, implementar a função internamente com outro nome e exportá-la como `delete`.

```ts
function _delete(params: unknown) {
  try {
    const result = submitDelete(params)

    if (typeof result === 'object') {
      return JSON.stringify({
        success: true,
        data: result
      } satisfies HttpDataResponse<unknown>)
    }

    return JSON.stringify({
      success: true,
      message: result
    } satisfies HttpMessageResponse)
  } catch (error) {
    const isHttpError = error instanceof HttpError

    return JSON.stringify({
      success: false,
      status: isHttpError ? error.statusCode : 400,
      message: error.message,
      error: isHttpError ? error.data : error
    } satisfies HttpErrorResponse)
  }
}

export { _delete as delete }
```

## Tratamento de erros HTTP

Erros controlados da API devem utilizar preferencialmente a classe global `HttpError`, permitindo informar status HTTP e informações adicionais.

No RESTlet:

```ts
const isHttpError = error instanceof HttpError

const response = {
  success: false,
  status: isHttpError ? error.statusCode : 400,
  message: error.message,
  error: isHttpError ? error.data : error
}
```

Quando houver informação técnica relevante para diagnóstico, utilizar também o util global de log:

```ts
log.error('Record Sync | Error processing POST', error)
```

A resposta da API deve permanecer simples e previsível; informações técnicas mais detalhadas devem ficar nos logs.

## Utils globais inexistentes

Antes de usar `HttpError`, `HttpDataResponse<T>`, `HttpMessageResponse`, `HttpErrorResponse`, `buildErrorResponse` ou o util de log, verifique se já existe um util global equivalente no projeto. Se existir, reutilize-o.

Se **não existir nenhum util global**, crie a implementação dentro dos utils da própria custom (por exemplo, `/suitescripts/src/<nome-da-custom>/utils/`), seguindo os mesmos nomes e contratos descritos nesta skill. Assim ela poderá ser promovida a util global no futuro sem alterar o RESTlet.

## Estrutura esperada

A estrutura geral deve seguir este padrão:

```ts
export function get(params: unknown) {
  try {
    return JSON.stringify({
      success: true,
      data: submitGet(params)
    })
  } catch (error) {
    return JSON.stringify(buildErrorResponse(error))
  }
}

export function post(body: unknown) {
  try {
    return {
      success: true,
      data: submitPost(body)
    }
  } catch (error) {
    return buildErrorResponse(error)
  }
}
```

Mesmo que funções auxiliares sejam utilizadas para reduzir duplicação, a regra de serialização deve continuar obrigatória:

```text
GET / DELETE → string JSON
POST / PUT   → objeto
```

## Objeto SDF

A nomenclatura deve permanecer consistente entre código e SDF:

```text
Arquivo:     rcsyn-rl.ts
Cabeçalho:   _rcsyn_rl
Script:      customscript_rcsyn_rl
Deployment:  customdeploy_rcsyn_rl
```

Se houver mais de um deployment com finalidades diferentes, isso deve aparecer no ID.

Antes de criar qualquer objeto, sempre verificar os limites reais daquele campo no NetSuite e avaliar se o nome está **específico o suficiente para evitar ambiguidade ou duplicação futura**.

## Objeto SDF completo (exemplo de padrão)

Exemplo de referência de um RESTlet com um único deployment. Arquivo: `/sdf/src/Objects/record-sync/customscript_rcsyn_rl.xml`.

Pontos do padrão:

- `scriptfile` aponta para o `.js` compilado em `/SuiteScripts/<nome-da-custom>/restlet/`, espelhando `/suitescripts/src/<nome-da-custom>/restlet/<arquivo>.ts`.
- `name` igual ao `@NScriptName` do cabeçalho e `title` do deployment descrevendo sua finalidade.
- `description` explicando a responsabilidade do endpoint e os métodos HTTP suportados.
- `loglevel` sempre `ERROR`.

```xml
<restlet scriptid="customscript_rcsyn_rl">
  <description>RESTlet responsável pela sincronização e manipulação genérica de registros no NetSuite, permitindo operações de consulta (GET), criação/atualização (POST) e exclusão (DELETE).</description>
  <isinactive>F</isinactive>
  <name>Record Sync RESTlet</name>
  <notifyadmins>F</notifyadmins>
  <notifyemails></notifyemails>
  <notifyowner>T</notifyowner>
  <notifyuser>F</notifyuser>
  <scriptfile>[/SuiteScripts/record-sync/restlet/rcsyn-rl.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_rcsyn_rl">
      <allemployees>F</allemployees>
      <allpartners>F</allpartners>
      <allroles>T</allroles>
      <audslctrole></audslctrole>
      <isdeployed>T</isdeployed>
      <loglevel>ERROR</loglevel>
      <status>RELEASED</status>
      <title>Record Sync RESTlet</title>
    </scriptdeployment>
  </scriptdeployments>
</restlet>
```

A regra principal é: **RESTlet trata HTTP e padroniza a resposta; utils tratam a regra de negócio. GET e DELETE sempre serializam a resposta com `JSON.stringify()`.**

## Checklist

Antes de concluir qualquer alteração em um RESTlet, verifique:

- [ ] TypeScript, SuiteScript 2.1, cabeçalho com `@NScriptType RESTlet` e `@NApiVersion 2.1`.
- [ ] Sufixo `_rl` consistente em arquivo, cabeçalho, `customscript` e `customdeploy`.
- [ ] Limites do NetSuite pesquisados e respeitados antes de criar os objetos SDF.
- [ ] Somente os métodos HTTP suportados pelo endpoint; nenhum método vazio.
- [ ] RESTlet só trata HTTP; regra de negócio em utils/módulos da custom (`submitGet`, `submitPost`, ...).
- [ ] Entrada tipada como `unknown` e validada antes de ser convertida.
- [ ] Respostas no formato padrão (`success`, `data`/`message`, `status`/`error`), reutilizando os tipos globais quando existirem.
- [ ] GET e DELETE retornam `JSON.stringify(...)`; POST e PUT retornam objeto, no sucesso e no erro.
- [ ] `delete` implementado como `_delete` e exportado com `export { _delete as delete }`.
- [ ] Erros controlados com `HttpError`; detalhe técnico em `log.error`.
- [ ] Utils globais reutilizados quando existirem; caso contrário, criados nos utils da custom.
- [ ] Script e deployments registrados no arquivo central de IDs.
