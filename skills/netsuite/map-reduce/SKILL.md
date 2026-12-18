---
name: map-reduce
description: Padrões obrigatórios para Map/Reduce Scripts NetSuite neste projeto (SuiteScript 2.1 + TypeScript, sufixo _mr, entry points tipados, responsabilidade das etapas, propagação de erros e summarize, rastreabilidade, filas de execução, autoencadeamento, deployments de watchdog). Use SEMPRE que for criar, editar ou revisar um Map/Reduce (código .ts ou objetos SDF customscript/customdeploy de MapReduceScript).
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# Map/Reduce Scripts

Aplique estas regras sempre que trabalhar em um Map/Reduce. Elas complementam a skill `custom-development` (estrutura de pastas, arquivo central de IDs, prefixos e log level), que também deve ser seguida.

Os **Map/Reduce** devem ser desenvolvidos em **SuiteScript 2.1 com TypeScript**, utilizando apenas as etapas necessárias: `getInputData`, `map`, `reduce` e `summarize`.

## Nome do script

Todo Map/Reduce deve terminar com o sufixo:

`_mr`

Exemplo:

```text
customscript_sppc_mr
```

No arquivo:

```text
sppc-mr.ts
```

E no cabeçalho:

```ts
/**
 * _sppc_mr
 * @NScriptName Subscription Plan Pricing Copy M/R
 * @NScriptType MapReduceScript
 * @NApiVersion 2.1
 */
```

O nome deve identificar claramente a custom e sua finalidade. Evitar nomes genéricos que possam gerar conflito ou dúvida no futuro.

Antes de criar o objeto SDF, sempre verificar na documentação atual do NetSuite os **limites de tamanho e demais restrições** aplicáveis aos IDs, nomes, parâmetros e deployments que serão criados.

## Entry points

Os entry points devem utilizar os tipos corretos de `EntryPoints.MapReduce` (`import type { EntryPoints } from 'N/types'`):

```ts
export function getInputData(context: EntryPoints.MapReduce.getInputDataContext) {
  // ...
}

export function map(context: EntryPoints.MapReduce.mapContext) {
  // ...
}

export function reduce(context: EntryPoints.MapReduce.reduceContext) {
  // ...
}

export function summarize(context: EntryPoints.MapReduce.summarizeContext) {
  // ...
}
```

Não criar etapas vazias apenas para completar a estrutura. Se o processamento não precisa de `reduce`, por exemplo, essa função não deve existir.

## Responsabilidade de cada etapa

Manter cada etapa com responsabilidade clara:

```text
getInputData → identifica e carrega o trabalho pendente
map          → processa cada item individualmente
reduce       → consolida itens que pertencem ao mesmo agrupamento
summarize    → trata erros, finaliza a execução e controla continuação/fila
```

Sempre que o `reduce` precisar receber vários itens relacionados, utilizar uma **chave determinística de agrupamento** no `context.write()`.

Exemplo:

```ts
context.write({
  key: `${executionId}:${recordId}`,
  value: JSON.stringify(result)
})
```

## Tratamento de erros

Erros em `map` e `reduce` que representam falha real no processamento **não devem ser engolidos**.

O erro deve ser registrado quando necessário e propagado novamente:

```ts
try {
  processItem()
} catch (error) {
  log.error('Custom | Error processing item', error)
  throw error
}
```

Isso permite que o próprio Map/Reduce utilize seus mecanismos de retry e registre a falha em:

```text
context.mapSummary.errors
context.reduceSummary.errors
```

No `summarize`, esses erros devem ser percorridos e registrados:

```ts
context.mapSummary.errors.iterator().each((key, error) => {
  log.error('Custom | Map processing error', { key, error })
  return true
})

context.reduceSummary.errors.iterator().each((key, error) => {
  log.error('Custom | Reduce processing error', { key, error })
  return true
})
```

Diferente de um User Event, normalmente não existe um usuário aguardando uma mensagem na tela. Por isso, no M/R o foco deve ser **preservar corretamente a falha técnica, permitir retry e manter rastreabilidade da execução**. Aqui, ao contrário do User Event, `throw error` é o comportamento esperado.

## Governança e rastreabilidade

Processamentos relevantes devem possuir logs suficientes para identificar:

- execução atual;
- registro/item processado;
- quantidade de itens;
- etapa em execução;
- `remainingUsage`;
- falhas encontradas.

Exemplo:

```ts
log.debug('Custom | Map completed', {
  executionId,
  recordId,
  remainingUsage: runtime.getCurrentScript().getRemainingUsage()
})
```

Evitar logs sem contexto como:

```ts
log.debug('Processando')
```

Prefira mensagens que permitam descobrir rapidamente **onde e em qual execução** ocorreu o problema.

Assim como nos demais scripts, os deployments do M/R usam log level **ERROR**. Não use `log.audit` para acompanhar o andamento: o histórico das execuções já fica na página Map/Reduce Script Status. Use `log.debug` para o rastreio, que aparece quando o deployment é colocado temporariamente em DEBUG, e `log.error` para as falhas.

## Execuções controladas por fila

Quando a custom precisar processar uma **fila de execuções**, o M/R deve seguir o padrão de buscar o próximo trabalho disponível no início da execução:

```ts
const executionId = getExecutionId() ?? getNextQueuedExecution()

if (!executionId) {
  return []
}
```

O parâmetro pode identificar uma execução específica quando informado. Caso contrário, o próprio M/R deve buscar a próxima execução pendente na fila.

A lógica de fila, lock, status e escolha da próxima execução deve ficar em utils próprias da custom, evitando concentrar toda a regra dentro do arquivo do Map/Reduce.

## Autoencadeamento da fila

Quando terminar uma execução e ainda houver itens pendentes na fila, o próximo processamento deve ser iniciado pelo próprio M/R no `summarize`.

**Não deixar Script ID escrito manualmente no código.**

Utilizar sempre o script atual:

```ts
const currentScript = runtime.getCurrentScript()

if (hasQueuedExecution()) {
  try {
    const taskId = task
      .create({
        taskType: task.TaskType.MAP_REDUCE,
        scriptId: currentScript.id,
        deploymentId: currentScript.deploymentId
      })
      .submit()

    log.debug('Custom | Next queued execution submitted', {
      taskId
    })
  } catch (error) {
    log.error('Custom | Failed to submit next queued execution', error)
  }
}
```

O ponto principal é:

```ts
scriptId: currentScript.id
```

Nunca:

```ts
scriptId: 'customscript_sppc_mr'
```

Assim, o código não fica acoplado ao ID da implementação e continua funcionando caso o script seja renomeado ou reutilizado.

## Deployment exclusivo para fila/watchdog

Quando houver necessidade de um deployment periódico para verificar execuções que ficaram pendentes, utilizar um **deployment específico de watchdog**, separado dos deployments normais de processamento.

Exemplo:

```text
customdeploy_sppc_mr_1
customdeploy_sppc_mr_watchdog_1
```

O deployment normal executa trabalhos submetidos pela aplicação.

O watchdog é agendado periodicamente e existe apenas para garantir que uma fila pendente volte a ser processada caso não exista outra execução ativa responsável pelo encadeamento.

Se o watchdog iniciar o processamento, o autoencadeamento pode omitir o `deploymentId`, permitindo que o NetSuite escolha um deployment disponível:

```ts
task.create({
  taskType: task.TaskType.MAP_REDUCE,
  scriptId: currentScript.id,
  ...(isWatchdog ? {} : { deploymentId: currentScript.deploymentId })
})
```

Isso evita prender toda a fila no deployment reservado ao watchdog.

## Parâmetros e IDs

Parâmetros, Script IDs, Deployment IDs, Record IDs e Field IDs devem seguir o padrão geral da custom e ser centralizados no arquivo de IDs/constantes.

Evitar:

```ts
getParameter({
  name: 'custscript_sppc_execution_id'
})
```

Preferir:

```ts
getParameter({
  name: SCRIPT_PARAMS.EXECUTION_ID
})
```

A mesma regra vale para IDs de deployments especiais, como watchdogs.

## Objeto SDF

O objeto deve manter consistência com o código:

```text
Cabeçalho:            _sppc_mr
Script:               customscript_sppc_mr
Deployment normal:    customdeploy_sppc_mr_1
Deployment watchdog:  customdeploy_sppc_mr_watchdog_1
```

Quando existirem vários deployments equivalentes para permitir concorrência:

```text
customdeploy_sppc_mr_1
customdeploy_sppc_mr_2
customdeploy_sppc_mr_3
```

Deployments com uma responsabilidade diferente devem deixar isso explícito no ID:

```text
customdeploy_sppc_mr_watchdog_1
```

A regra geral é que, olhando apenas os IDs, seja possível entender **qual é o script, qual é a finalidade do deployment e se ele possui alguma responsabilidade especial**.

## Objeto SDF completo (exemplo de padrão)

Exemplo de referência de um M/R de fila, com o parâmetro de execução, um deployment normal e um deployment de watchdog. Arquivo: `/sdf/src/Objects/subscription-plan-pricing-copy/customscript_sppc_mr.xml`.

Pontos do padrão:

- `scriptfile` aponta para o `.js` compilado em `/SuiteScripts/<nome-da-custom>/map-reduce/`, espelhando `/suitescripts/src/<nome-da-custom>/map-reduce/<arquivo>.ts`.
- `name` igual ao `@NScriptName` do cabeçalho; o `title` de cada deployment deixa explícita a finalidade e o número (`... M/R 1`, `... Queue Watchdog 1`).
- Parâmetro de execução do tipo `SELECT` apontando para o record de execução da custom (`[scriptid=customrecord_...]`), vazio nos deployments, porque é informado na submissão da task.
- `loglevel` sempre `ERROR` em todos os deployments.
- Deployment normal com `status` `NOTSCHEDULED` e recorrência `single`: só roda quando submetido pela aplicação ou pelo autoencadeamento.
- Deployment de watchdog com `status` `SCHEDULED` e recorrência periódica (`daily` com `repeat`), apenas para retomar filas pendentes.

```xml
<mapreducescript scriptid="customscript_sppc_mr">
  <description></description>
  <isinactive>F</isinactive>
  <name>Subscription Plan Pricing Copy M/R</name>
  <notifyadmins>F</notifyadmins>
  <notifyemails></notifyemails>
  <notifyowner>T</notifyowner>
  <scriptfile>[/SuiteScripts/subscription-plan-pricing-copy/map-reduce/sppc-mr.js]</scriptfile>
  <scriptcustomfields>
    <scriptcustomfield scriptid="custscript_sppc_execution_id">
      <accesslevel>2</accesslevel>
      <aidescription></aidescription>
      <applyformatting>F</applyformatting>
      <checkspelling>F</checkspelling>
      <defaultchecked>F</defaultchecked>
      <defaultselection></defaultselection>
      <defaultvalue></defaultvalue>
      <description></description>
      <displayheight></displayheight>
      <displaytype>NORMAL</displaytype>
      <displaywidth></displaywidth>
      <dynamicdefault></dynamicdefault>
      <fieldtype>SELECT</fieldtype>
      <help></help>
      <isformula>F</isformula>
      <ismandatory>F</ismandatory>
      <label>ID da execução</label>
      <linktext></linktext>
      <maxlength></maxlength>
      <maxvalue></maxvalue>
      <minvalue></minvalue>
      <onparentdelete>NO_ACTION</onparentdelete>
      <searchlevel>2</searchlevel>
      <selectrecordtype>[scriptid=customrecord_sppc_execution]</selectrecordtype>
      <setting></setting>
      <storevalue>T</storevalue>
    </scriptcustomfield>
  </scriptcustomfields>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_sppc_mr_1">
      <buffersize>1</buffersize>
      <concurrencylimit></concurrencylimit>
      <custscript_sppc_execution_id></custscript_sppc_execution_id>
      <isdeployed>T</isdeployed>
      <loglevel>ERROR</loglevel>
      <queueallstagesatonce>T</queueallstagesatonce>
      <runasrole>ADMINISTRATOR</runasrole>
      <status>NOTSCHEDULED</status>
      <title>Subscription Plan Pricing Copy M/R 1</title>
      <yieldaftermins>60</yieldaftermins>
      <recurrence>
        <single>
          <repeat></repeat>
          <startdate>2026-01-01</startdate>
          <starttime>21:00:00Z</starttime>
        </single>
      </recurrence>
    </scriptdeployment>
    <scriptdeployment scriptid="customdeploy_sppc_mr_watchdog_1">
      <buffersize>1</buffersize>
      <concurrencylimit></concurrencylimit>
      <custscript_sppc_execution_id></custscript_sppc_execution_id>
      <isdeployed>T</isdeployed>
      <loglevel>ERROR</loglevel>
      <queueallstagesatonce>T</queueallstagesatonce>
      <runasrole>ADMINISTRATOR</runasrole>
      <status>SCHEDULED</status>
      <title>Subscription Plan Pricing Copy Queue Watchdog 1</title>
      <yieldaftermins>60</yieldaftermins>
      <recurrence>
        <daily>
          <everyxdays>1</everyxdays>
          <repeat>PT15M</repeat>
          <startdate>2026-01-01</startdate>
          <starttime>03:00:00Z</starttime>
        </daily>
      </recurrence>
    </scriptdeployment>
  </scriptdeployments>
</mapreducescript>
```

## Checklist

Antes de concluir qualquer alteração em um Map/Reduce, verifique:

- [ ] TypeScript, SuiteScript 2.1, cabeçalho com `@NScriptType MapReduceScript` e `@NApiVersion 2.1`.
- [ ] Sufixo `_mr` consistente em arquivo, cabeçalho, `customscript` e `customdeploy`.
- [ ] Limites do NetSuite pesquisados e respeitados antes de criar os objetos SDF.
- [ ] Somente as etapas necessárias, com `context` tipado; nenhuma etapa vazia.
- [ ] Chave determinística no `context.write()` quando o `reduce` agrupa itens.
- [ ] Erros reais de `map`/`reduce` registrados e propagados (`throw error`); `summarize` percorre `mapSummary.errors` e `reduceSummary.errors`.
- [ ] Logs com contexto (execução, item, etapa, `remainingUsage`).
- [ ] Lógica de fila/lock/status em utils da custom, não no arquivo do M/R.
- [ ] Autoencadeamento com `runtime.getCurrentScript().id`, nunca com Script ID literal.
- [ ] Watchdog em deployment próprio (`_watchdog_N`), sem prender a fila nele.
- [ ] Parâmetros, scripts e deployments (incluindo watchdog) no arquivo central de IDs.
