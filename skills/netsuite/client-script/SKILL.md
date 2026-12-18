---
name: client-script
description: Padrões obrigatórios para Client Scripts NetSuite neste projeto (SuiteScript 2.1 + TypeScript, sufixo _cs, entry points tipados, vínculo com User Event via clientScriptModulePath, servidor como fonte de verdade, dados do servidor em campos custpage, visibilidade de campos/sublistas, hideMachine, DOM/INLINEHTML/CSS, VIEW x EDIT, reentrada de eventos, sourcing, saveRecord, ações por botão). Use SEMPRE que for criar, editar ou revisar um Client Script (código .ts ou objetos SDF customscript/customdeploy de ClientScript).
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# Client Scripts

Aplique estas regras sempre que trabalhar em um Client Script. Elas complementam a skill `custom-development` (estrutura de pastas, arquivo central de IDs, prefixos e log level), que também deve ser seguida. Quando o Client Script for vinculado a um User Event, siga também a skill `user-event`.

Os **Client Scripts** devem ser desenvolvidos em **SuiteScript 2.1 com TypeScript** e utilizados principalmente para comportamento dinâmico da interface: alteração de campos, validações antes do save, manipulação de sublistas, atualização visual da página e ações iniciadas pelo usuário.

## Nome do script

Todo Client Script deve terminar com o sufixo:

`_cs`

Exemplo:

```text
customscript_vndev_vendor_cs
```

No arquivo:

```text
vndev-vendor-cs.ts
```

E no cabeçalho:

```ts
/**
 * _vndev_vendor_cs
 * @NScriptName Vendor Eval Vendor Client Script
 * @NScriptType ClientScript
 * @NApiVersion 2.1
 */
```

O nome deve identificar a custom e, quando necessário, o registro ou responsabilidade específica do script.

Antes de criar o objeto SDF, sempre verificar na documentação atual do NetSuite os **limites e restrições de IDs, nomes e deployments** antes de definir a nomenclatura.

## Script com múltiplas implementações

Um mesmo Client Script pode possuir **mais de um deployment**, inclusive para tipos de registros diferentes.

Nesse caso, o `customscript` representa o **script principal**, enquanto cada `customdeploy` deve identificar claramente onde aquela implementação está sendo utilizada.

Exemplo:

```text
Script:
customscript_vndev_vendor_cs

Deployments:
customdeploy_vndev_vendor_inv_cs
customdeploy_vndev_vendor_so_cs
customdeploy_vndev_vendor_po_cs
```

Nesse exemplo, existe apenas um script (`customscript_vndev_vendor_cs`), mas ele possui deployments diferentes para:

```text
inv → Invoice
so  → Sales Order
po  → Purchase Order
```

Isso deve ser preferido quando **a mesma implementação de código é reaproveitada em mais de um tipo de registro**.

Se existir apenas um deployment e não houver perspectiva razoável de múltiplas implementações, pode ser utilizado:

```text
customdeploy_vndev_vendor_cs
```

Porém, sempre deve ser avaliado se esse nome não ficará ambíguo no futuro. As abreviações dos registros devem ser planejadas desde o início, respeitando os limites de tamanho de ID do NetSuite.

## Entry points

Utilizar somente os entry points realmente necessários e sempre com a tipagem de `EntryPoints.Client` (`import type { EntryPoints } from 'N/types'`).

Exemplo:

```ts
export function pageInit(context: EntryPoints.Client.pageInitContext) {
  // ...
}

export function fieldChanged(context: EntryPoints.Client.fieldChangedContext) {
  // ...
}

export function saveRecord(context: EntryPoints.Client.saveRecordContext): boolean {
  // ...
}
```

Não criar entry points vazios.

O `fieldChanged` deve filtrar imediatamente quais campos interessam, evitando executar lógica para qualquer alteração da página:

```ts
const isCategoryChange = !sublistId && fieldId === FIELDS.CATEGORY
const isAnswerChange = sublistId === SUBLIST_IDS.ANSWERS && fieldId === FIELDS.ANSWER

if (!isCategoryChange && !isAnswerChange) return
```

## Client Script e User Event

Quando o Client Script estiver relacionado diretamente a um formulário manipulado pelo User Event, preferir vinculá-lo pelo `beforeLoad`:

```ts
form.clientScriptModulePath = '../client/custom-cs'
```

Isso também permite que botões criados pelo User Event chamem funções exportadas pelo Client Script:

```ts
form.addButton({
  id: 'custpage_custom_action',
  label: 'Executar ação',
  functionName: 'requestAction'
})
```

No Client Script:

```ts
export function requestAction() {
  // ...
}
```

Essa estratégia é especialmente útil porque os entry points normais do Client Script, como `pageInit`, **não executam no modo VIEW**, mas uma função exportada pelo módulo continua podendo ser chamada por um botão carregado pelo User Event.

## Servidor como fonte de verdade

O Client Script deve cuidar da **experiência do usuário**, mas nunca ser a única proteção de uma regra de negócio.

Validações importantes, permissões, cálculos e alterações de estado devem ser validados novamente pelo User Event ou outra camada server-side.

O Client pode, por exemplo:

- esconder ou mostrar campos;
- impedir temporariamente um save;
- coletar confirmação ou motivo;
- calcular uma prévia;
- montar uma solicitação de ação.

Mas o servidor deve validar novamente antes de persistir a alteração.

## Dados do servidor para o Client Script

Quando o Client precisar de dados calculados ou consultados pelo servidor, o User Event pode adicionar campos técnicos `custpage_*` ocultos e serializar os dados em JSON:

```ts
const field = form.addField({
  id: PAGE_FIELDS.CLIENT_DATA,
  type: ui.serverWidget.FieldType.LONGTEXT,
  label: PAGE_FIELDS.CLIENT_DATA
})

field.updateDisplayType({
  displayType: ui.serverWidget.FieldDisplayType.HIDDEN
})

field.defaultValue = JSON.stringify(data)
```

No Client Script:

```ts
function getPageData<T>(currentRecord: ClientCurrentRecord, fieldId: string): T | null {
  const raw = currentRecord.getValue({ fieldId }) as string

  return raw ? (JSON.parse(raw) as T) : null
}
```

Isso deve ser preferido a refazer no browser consultas que o servidor já possui condições de executar.

Os IDs desses campos devem continuar centralizados no arquivo de IDs da custom:

```ts
PAGE_FIELDS.CLIENT_DATA
```

## Exibir e esconder campos dinamicamente

Para campos de corpo, utilizar o próprio `currentRecord`:

```ts
const field = currentRecord.getField({
  fieldId: ENTITY_FIELDS.STATUS
})

if (field) {
  field.isDisplay = shouldDisplay
}
```

Esse deve ser o padrão para campos quando a visibilidade precisar mudar dinamicamente sem recarregar a página.

## Exibir e esconder sublistas/subabas dinamicamente

O NetSuite não disponibiliza uma API Client oficial equivalente ao `field.isDisplay` para alterar dinamicamente a visibilidade de uma sublista. `Sublist.isDisplay` é somente leitura.

Quando houver necessidade real de mostrar ou esconder uma sublista durante a edição, pode ser utilizado o mecanismo interno `window.hideMachine`.

Criar uma tipagem explícita:

```ts
interface NetSuiteWindow {
  hideMachine?: (machineName: string, hide: boolean) => void
}
```

E centralizar a manipulação em uma função:

```ts
const sublistVisibility: Record<string, boolean> = {}

function setSublistVisible(sublistId: string, visible: boolean) {
  if (sublistVisibility[sublistId] === visible) return

  sublistVisibility[sublistId] = visible

  const netsuiteWindow = window as unknown as NetSuiteWindow

  if (typeof netsuiteWindow.hideMachine === 'function') {
    netsuiteWindow.hideMachine(sublistId, !visible)
    return
  }

  const tab = document.getElementById(`${sublistId}lnk`) as HTMLElement | null
  const layer = document.getElementById(`${sublistId}_layer`) as HTMLElement | null

  if (tab) {
    tab.style.display = visible ? '' : 'none'
  }

  if (!visible && layer) {
    layer.style.display = 'none'
  }
}
```

**Importante:** `hideMachine` e os IDs internos do DOM do NetSuite não são API pública estável. Portanto:

- usar somente quando a API oficial não atender;
- manter a manipulação isolada em uma função;
- verificar se a função existe antes de chamar;
- possuir fallback quando possível;
- evitar espalhar seletores internos do NetSuite pelo código;
- comentar claramente que se trata de comportamento interno;
- testar após atualizações relevantes do NetSuite.

Também é importante guardar o estado atual da visibilidade:

```ts
const sublistVisibility: Record<string, boolean> = {}
```

e só chamar a manipulação quando o estado realmente mudar. Funções internas de UI do NetSuite nem sempre se comportam como setters idempotentes.

## Selecionar uma subaba pelo Client Script

Quando uma validação falhar dentro de determinada sublista, é preferível levar o usuário diretamente até ela.

Não existe uma API Client específica para isso, portanto pode ser utilizada uma manipulação DOM isolada:

```ts
function selectSublistTab(sublistId: string) {
  const tab = document.getElementById(`${sublistId}txt`) as HTMLAnchorElement | null

  if (!tab) return
  if (tab.getAttribute('aria-selected') === 'true') return

  tab.click()
}
```

Exemplo no `saveRecord`:

```ts
if (!isValid) {
  selectSublistTab(SUBLIST_IDS.ANSWERS)
  alert('Todas as perguntas devem ser respondidas.')

  return false
}
```

Assim como `hideMachine`, essa manipulação deve ficar centralizada, pois depende da estrutura HTML interna do NetSuite.

## Manipulação de INLINEHTML

Quando o User Event criar um `INLINEHTML` que precise mudar dinamicamente, criar um elemento interno com ID próprio da custom:

```html
<div id="vndev-category-description"></div>
```

O ID do DOM deve ficar centralizado junto aos demais IDs:

```ts
export const DOM_IDS = {
  CATEGORY_DESCRIPTION: 'vndev-category-description'
} as const
```

No Client Script:

```ts
const element = document.getElementById(DOM_IDS.CATEGORY_DESCRIPTION)

if (element) {
  element.textContent = description
  element.style.display = description ? '' : 'none'
}
```

Preferir `textContent` ao inserir texto recebido de dados do sistema, evitando montar HTML desnecessariamente.

## CSS para elementos que o NetSuite não permite controlar por API

Quando for necessário esconder controles internos de uma sublista — filtros, botões, coluna de remoção ou outros componentes não expostos pela API — pode ser utilizado um `INLINEHTML` criado pelo User Event contendo CSS específico.

Exemplo conceitual:

```css
[data-nsps-layer="sublist_id"] .uir-list-filters {
  display: none !important;
}
```

Esse recurso deve ser tratado como **customização de último nível**, porque depende da estrutura HTML/CSS interna do NetSuite.

O CSS deve:

- ficar concentrado em uma função ou util de formulário;
- usar seletores o mais específicos possível;
- afetar somente a sublista da custom;
- nunca aplicar regras globais desnecessárias;
- possuir comentário explicando o motivo da manipulação.

## VIEW x EDIT

O comportamento da interface deve ser dividido corretamente:

```text
VIEW
→ User Event monta a interface final.
→ Client Script não deve depender de pageInit.
→ Funções exportadas ainda podem ser usadas por botões.

CREATE / EDIT / COPY
→ User Event prepara a estrutura e os dados iniciais.
→ Client Script controla alterações dinâmicas.
```

Se algo precisa estar oculto já no carregamento do `VIEW`, fazer no `beforeLoad`:

```ts
sublist.displayType = ui.serverWidget.SublistDisplayType.HIDDEN
```

Não depender de manipulação Client para corrigir a tela depois.

## Evitar loops e reentrada de eventos

Alterações feitas pelo próprio Client Script podem disparar novamente `fieldChanged`, sourcing ou outros eventos.

Quando existir esse risco, utilizar uma flag explícita:

```ts
let isUpdating = false
```

Exemplo:

```ts
if (isUpdating) return

isUpdating = true

try {
  // alterações que podem disparar outros eventos
} finally {
  isUpdating = false
}
```

O `finally` é importante para garantir que a flag seja restaurada mesmo quando ocorrer erro.

Quando a alteração não deve disparar novamente `fieldChanged`, utilizar:

```ts
currentRecord.setValue({
  fieldId: FIELDS.STATUS,
  value,
  ignoreFieldChange: true
})
```

## Sourcing de campos em sublistas

Ao inserir linhas dinamicamente e depender de sourcing, utilizar `forceSyncSourcing: true` quando for necessário garantir que os campos dependentes tenham sido carregados antes da próxima instrução:

```ts
currentRecord.selectNewLine({ sublistId })

currentRecord.setCurrentSublistValue({
  sublistId,
  fieldId: FIELDS.ITEM,
  value: itemId,
  forceSyncSourcing: true
})

currentRecord.commitLine({ sublistId })
```

Não utilizar `forceSyncSourcing` indiscriminadamente. Ele deve existir quando o processamento seguinte realmente depende do sourcing já concluído.

## Leitura da linha atual da sublista

Ao percorrer uma sublista editável, lembrar que a linha atualmente selecionada pode possuir um valor ainda não commitado.

Quando necessário, verificar se a linha consultada é a linha atual:

```ts
function getLineValue(currentRecord: ClientCurrentRecord, sublistId: string, fieldId: string, line: number) {
  const currentLine = currentRecord.getCurrentSublistIndex({ sublistId })

  if (currentLine === line) {
    return currentRecord.getCurrentSublistValue({
      sublistId,
      fieldId
    })
  }

  return currentRecord.getSublistValue({
    sublistId,
    fieldId,
    line
  })
}
```

Isso evita calcular ou validar utilizando o valor antigo de uma linha que o usuário ainda está editando.

## Validação no saveRecord

Para validações Client que devem impedir o save:

```ts
export function saveRecord({ currentRecord }: EntryPoints.Client.saveRecordContext): boolean {
  if (!isValid(currentRecord)) {
    alert('Preencha todos os campos obrigatórios da avaliação.')
    return false
  }

  return true
}
```

Sempre fornecer uma mensagem simples ao usuário e, quando possível, direcioná-lo para o campo ou sublista que possui o problema.

Mesmo que o Client bloqueie o save, regras críticas devem ser validadas novamente no servidor.

## Ações por botões

Para ações adicionadas pelo User Event, o Client Script pode cuidar de confirmação e coleta de dados:

```ts
export function requestInactivation() {
  if (!confirm('Deseja realmente inativar este registro?')) return

  submitActionRequest({
    action: Action.Inactivate
  })
}
```

Quando precisar de texto, utilizar preferencialmente a util global de prompt existente no projeto.

A função Client apenas **solicita** a ação. A permissão e a validade da operação devem ser verificadas novamente pelo servidor.

## Ações no EDIT e no VIEW

Quando uma mesma ação precisar funcionar nos dois modos, verificar se o registro atual é somente leitura:

```ts
const current = currentRecord.get()

if (!current.isReadOnly) {
  current.setValue({
    fieldId: FIELDS.ACTION_REQUEST,
    value: JSON.stringify(request)
  })

  return
}
```

No `EDIT`, a solicitação pode ficar em um campo técnico e ser processada pelo User Event durante o save.

No `VIEW`, como o registro está somente leitura, pode ser necessário persistir a solicitação diretamente:

```ts
record.submitFields({
  type: current.type,
  id: current.id ?? '',
  values: {
    [FIELDS.ACTION_REQUEST]: JSON.stringify(request)
  },
  options: {
    enableSourcing: false,
    ignoreMandatoryFields: true
  }
})

window.location.reload()
```

O User Event deve posteriormente interpretar, validar, processar e limpar esse campo técnico.

Isso permite que o mesmo botão funcione tanto em `EDIT` quanto em `VIEW` sem duplicar a regra de negócio no Client Script.

## Logs e mensagens

Erros exclusivamente de interface podem ser registrados com:

```ts
console.error('[CUSTOM CS] Erro ao atualizar interface', error)
```

A mensagem exibida para o usuário deve continuar simples:

```ts
alert('Não foi possível atualizar os dados. Tente novamente.')
```

Não exibir objetos de erro técnicos diretamente ao usuário quando não forem mensagens previamente controladas.

## Objeto SDF

A nomenclatura deve permanecer consistente entre código e SDF:

```text
Arquivo:     vndev-vendor-cs.ts
Cabeçalho:   _vndev_vendor_cs
Script:      customscript_vndev_vendor_cs
Deployment:  customdeploy_vndev_vendor_cs
```

Com o mesmo script implementado em vários registros:

```text
Script:
customscript_vndev_vendor_cs

Deployments:
customdeploy_vndev_vendor_inv_cs
customdeploy_vndev_vendor_so_cs
customdeploy_vndev_vendor_po_cs
```

## Objeto SDF completo (exemplo de padrão)

Exemplo de referência de um Client Script com um único deployment. Arquivo: `/sdf/src/Objects/vendor-evaluation/customscript_vndev_vendor_cs.xml`.

Pontos do padrão:

- `scriptfile` aponta para o `.js` compilado em `/SuiteScripts/<nome-da-custom>/client/`, espelhando `/suitescripts/src/<nome-da-custom>/client/<arquivo>.ts`.
- `name` igual ao `@NScriptName` do cabeçalho.
- `loglevel` sempre `ERROR`.
- `recordtype` define o registro onde o deployment roda.

```xml
<clientscript scriptid="customscript_vndev_vendor_cs">
  <description></description>
  <isinactive>F</isinactive>
  <name>Vendor Eval Vendor Client Script</name>
  <notifyadmins>F</notifyadmins>
  <notifyemails></notifyemails>
  <notifyowner>T</notifyowner>
  <notifyuser>F</notifyuser>
  <scriptfile>[/SuiteScripts/vendor-evaluation/client/vndev-vendor-cs.js]</scriptfile>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_vndev_vendor_cs">
      <allemployees>F</allemployees>
      <alllocalizationcontexts>T</alllocalizationcontexts>
      <allpartners>F</allpartners>
      <allroles>T</allroles>
      <audslctrole></audslctrole>
      <eventtype></eventtype>
      <executioncontext>ACTION|ADVANCEDREVREC|BANKCONNECTIVITY|BANKSTATEMENTPARSER|BUNDLEINSTALLATION|CLIENT|CONSOLRATEADJUSTOR|CSVIMPORT|CUSTOMGLLINES|CUSTOMMASSUPDATE|CUSTOMTOOL|DATASETBUILDER|DEBUGGER|EMAILCAPTURE|EVENTSUBSCRIBER|FICONNECTIVITY|FIPARSER|MAPREDUCE|OCRPLUGIN|OTHER|PAYMENTGATEWAY|PAYMENTPOSTBACK|PLATFORMEXTENSION|PORTLET|PROMOTIONS|RECORDACTION|RESTLET|RESTWEBSERVICES|SCHEDULED|SDFINSTALLATION|SHIPPINGPARTNERS|SUBSCRIBERSCRIPT|SUITELET|TAXCALCULATION|USEREVENT|USERINTERFACE|WEBAPPLICATION|WEBSERVICES|WORKBOOKBUILDER|WORKFLOW</executioncontext>
      <isdeployed>T</isdeployed>
      <loglevel>ERROR</loglevel>
      <recordtype>VENDOR</recordtype>
      <status>RELEASED</status>
    </scriptdeployment>
  </scriptdeployments>
</clientscript>
```

## Regra geral

A prioridade para manipulação de interface deve ser:

```text
1. API oficial do NetSuite
2. User Event / serverWidget quando a alteração puder ser feita no carregamento
3. currentRecord para comportamento dinâmico suportado
4. INLINEHTML/CSS ou DOM somente quando não existir API adequada
5. Funções internas como hideMachine apenas de forma isolada, documentada e com fallback
```

O Client Script deve permanecer responsável pela **interação e experiência da página**, enquanto o servidor continua sendo a **fonte de verdade das regras e dados persistidos**.

## Checklist

Antes de concluir qualquer alteração em um Client Script, verifique:

- [ ] TypeScript, SuiteScript 2.1, cabeçalho com `@NScriptType ClientScript` e `@NApiVersion 2.1`.
- [ ] Sufixo `_cs` consistente em arquivo, cabeçalho, `customscript` e `customdeploy`.
- [ ] Deployments identificam o registro onde são usados (`_inv_cs`, `_so_cs`, ...) quando houver mais de um.
- [ ] Limites do NetSuite pesquisados e respeitados antes de criar os objetos SDF.
- [ ] Somente os entry points necessários, tipados com `EntryPoints.Client`; nenhum entry point vazio.
- [ ] `fieldChanged` filtra os campos de interesse logo no início.
- [ ] Regras críticas revalidadas no servidor; o Client só cuida da experiência.
- [ ] Dados do servidor via campos `custpage_*` ocultos em JSON, com IDs em `PAGE_FIELDS`.
- [ ] Interface do VIEW montada no `beforeLoad`, sem depender de `pageInit`.
- [ ] Manipulações de DOM, CSS e `hideMachine` isoladas, comentadas, com verificação de existência e fallback; IDs em `DOM_IDS`.
- [ ] Reentrada evitada com flag + `finally` ou `ignoreFieldChange`; `forceSyncSourcing` só quando necessário.
- [ ] Leitura da linha atual da sublista considera o valor não commitado.
- [ ] Mensagens simples ao usuário (`alert`); detalhes técnicos só no `console.error`.
- [ ] Script e deployments registrados no arquivo central de IDs.
