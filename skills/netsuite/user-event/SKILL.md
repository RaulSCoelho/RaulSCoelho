---
name: user-event
description: Padrões obrigatórios para User Event Scripts NetSuite neste projeto (SuiteScript 2.1 + TypeScript, sufixo _ue, nomenclatura de script e deployments, limites de IDs do NetSuite, entry points tipados e filtrados por UserEventType, XEDIT parcial, campos derivados, montagem de formulário no beforeLoad, INLINEHTML/CSS, botões e solicitações de ação, tratamento de erros). Use SEMPRE que for criar, editar ou revisar um User Event (código .ts ou objetos SDF customscript/customdeploy de UserEventScript).
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# User Event Scripts

Aplique estas regras sempre que trabalhar em um User Event. Elas complementam a skill `custom-development` (estrutura de pastas, arquivo central de IDs, prefixos e log level), que também deve ser seguida. Quando o User Event vincular um Client Script, siga também a skill `client-script`.

Os **User Events** devem ser desenvolvidos em **SuiteScript 2.1 com TypeScript**, utilizando somente os entry points realmente necessários: `beforeLoad`, `beforeSubmit` e/ou `afterSubmit`.

## Nome do script

Todo User Event deve terminar com o sufixo:

`_ue`

Exemplo:

```text
customscript_vndev_vendor_ue
```

No arquivo:

```text
vndev-vendor-ue.ts
```

E no cabeçalho:

```ts
/**
 * _vndev_vendor_ue
 * @NScriptName Vendor Eval Vendor User Event
 * @NScriptType UserEventScript
 * @NApiVersion 2.1
 */
```

O nome deve deixar claro **a qual custom pertence, qual é sua responsabilidade e que se trata de um User Event**.

## Script com múltiplas implementações

Um mesmo User Event pode possuir **mais de um deployment**, inclusive para tipos de registros diferentes.

Nesse caso, o `customscript` representa o **script principal**, enquanto cada `customdeploy` deve identificar claramente onde aquela implementação está sendo utilizada.

Exemplo:

```text
Script:
customscript_vndev_vendor_ue

Deployments:
customdeploy_vndev_vendor_inv_ue
customdeploy_vndev_vendor_so_ue
customdeploy_vndev_vendor_po_ue
```

Nesse exemplo, existe apenas um script (`customscript_vndev_vendor_ue`), mas ele possui deployments diferentes para:

```text
inv → Invoice
so  → Sales Order
po  → Purchase Order
```

Isso deve ser preferido quando **a mesma implementação de código é reaproveitada em mais de um tipo de registro**.

Se existir apenas um deployment e não houver perspectiva razoável de múltiplas implementações, pode ser utilizado:

```text
customdeploy_vndev_vendor_ue
```

Porém, sempre deve ser avaliado se esse nome não ficará ambíguo no futuro.

## Limites de nomes e IDs

**Antes de criar qualquer objeto SDF**, deve-se pesquisar na documentação atual do NetSuite quais são os limites aplicáveis àquele objeto, principalmente:

- tamanho máximo do Script ID;
- tamanho máximo do Deployment ID;
- tamanho máximo de IDs de campos e records;
- tamanho máximo do nome/label;
- restrições de caracteres;
- prefixos obrigatórios do NetSuite;
- qualquer outra limitação específica daquele tipo de objeto.

O nome e o ID devem ser definidos **somente depois de conhecer esses limites**.

Não criar primeiro um nome extenso para depois descobrir que ele precisa ser cortado de forma arbitrária. A abreviação deve ser planejada desde o início e permanecer compreensível.

Exemplo:

```text
Invoice        → inv
Sales Order    → so
Purchase Order → po
Vendor         → vendor
```

O objetivo é manter IDs **curtos, previsíveis, específicos e dentro dos limites reais do NetSuite**.

Antes de definir qualquer nome, sempre avaliar duas coisas:

1. **O nome está específico o suficiente para não causar confusão ou duplicação futura?**
2. **O nome respeita os limites atuais do NetSuite para aquele tipo de objeto?**

Essas duas validações devem ocorrer **antes da criação do objeto SDF**.

## Entry points

### Tipagem e existência

Os entry points devem receber o `context` corretamente tipado (`import type { EntryPoints } from 'N/types'`).

Não criar entry points vazios. Se o script não utiliza `beforeSubmit`, a função não deve existir apenas para manter estrutura.

### Responsabilidade de cada entry point

```text
beforeLoad
→ montagem e alteração da interface
→ campos e sublistas
→ botões
→ mensagens
→ Client Script
→ dados necessários para o Client

beforeSubmit
→ validações bloqueantes
→ proteção de campos
→ cálculos que devem fazer parte da gravação
→ processamento de ações antes da persistência

afterSubmit
→ efeitos posteriores à gravação
→ atualização/recalculo de outros registros
→ sincronizações
→ efeitos secundários
```

Evitar atualizar outros registros no `beforeSubmit` quando a operação puder corretamente acontecer no `afterSubmit`.

### Filtrar explicitamente os tipos de evento

Cada entry point deve executar somente nos `UserEventType` realmente suportados. A filtragem deve acontecer logo no início. Não assumir que um entry point deve executar em todos os contextos disponíveis.

```ts
export function beforeLoad(context: EntryPoints.UserEvent.beforeLoadContext) {
  const { form, newRecord, type, UserEventType } = context

  if (![UserEventType.VIEW, UserEventType.EDIT, UserEventType.CREATE, UserEventType.COPY].includes(type)) {
    return
  }

  // ...
}

export function beforeSubmit(context: EntryPoints.UserEvent.beforeSubmitContext) {
  const { newRecord, oldRecord, type, UserEventType } = context

  if (![UserEventType.CREATE, UserEventType.EDIT, UserEventType.XEDIT].includes(type)) {
    return
  }

  // ...
}
```

### User Event como orquestrador

Evitar User Events gigantes com toda a implementação dentro do entry point. O entry point deve mostrar o fluxo; a implementação fica em utils.

```ts
export function beforeLoad(context: EntryPoints.UserEvent.beforeLoadContext) {
  // valida contexto
  // obtém estado
  // chama utils responsáveis pela montagem do formulário
}

export function beforeSubmit(context: EntryPoints.UserEvent.beforeSubmitContext) {
  const data = readData(context)

  validateData(data)

  const state = calculateState(data)

  applyValues(context.newRecord, state)
}
```

Manter preferencialmente em utils:

- consultas;
- cálculos;
- montagem complexa do formulário;
- HTML/CSS;
- regras de estado;
- validações extensas;
- manipulação de sublistas;
- definição de botões.

Exemplo real de organização do `beforeLoad`:

```ts
addCategoryDescription(...)
orderEvaluationFields(...)
hideFields(...)
hideVendorAnswerSublistControls(...)
lockInactiveField(...)
addVendorActionButtons(...)
```

O `beforeLoad` deve mostrar o fluxo da montagem da página, não conter centenas de linhas de HTML/CSS e regras de interface.

## Leitura do registro

### XEDIT é um registro parcial

```text
CREATE / EDIT → newRecord completo
XEDIT         → newRecord parcial
```

Sempre que o User Event suportar `XEDIT`, o `newRecord` contém somente os campos efetivamente enviados. Não assumir que `newRecord.getValue({ fieldId })` retornará corretamente qualquer campo do registro.

Criar ou reutilizar um helper que busque no `oldRecord` quando o campo não veio no XEDIT:

```ts
function createValueReader({ newRecord, oldRecord, type, UserEventType }: UserEventContext) {
  const submittedFields = type === UserEventType.XEDIT ? newRecord.getFields() : null

  return function getValue(fieldId: string) {
    return submittedFields && !submittedFields.includes(fieldId)
      ? oldRecord?.getValue({ fieldId })
      : newRecord.getValue({ fieldId })
  }
}
```

Se o script suporta XEDIT, nenhuma regra de negócio deve presumir que o `newRecord` contém todos os campos.

### Sublistas em XEDIT

Quando uma regra depende de sublistas, diferenciar registro completo de XEDIT. Em `CREATE`/`EDIT` podem ser utilizadas as sublistas do `newRecord`; em `XEDIT`, buscar os dados persistidos quando a regra realmente precisar deles.

```ts
const isFullRecord = type !== UserEventType.XEDIT

const values = isFullRecord
  ? getSublistValues(newRecord)
  : getStoredValues(newRecord.id ?? 0)
```

### Comparar oldRecord e newRecord antes de processar

Sempre que possível, identificar se o dado relevante realmente mudou, evitando buscas, cálculos ou atualizações desnecessárias.

```ts
const categoryChanged =
  !!oldRecord &&
  !isSameValue(
    oldRecord.getValue({ fieldId: ENTITY_FIELDS.CATEGORY }),
    categoryId
  )
```

Quando um vínculo mudar de um registro para outro, considerar tanto o valor anterior quanto o novo como potencialmente afetados.

## Servidor como fonte de verdade

### Campos derivados

Campos calculados ou controlados pela custom não devem confiar nos valores recebidos no `newRecord`. Isso vale para scores, status, flags calculadas, totais, datas calculadas, usuário responsável, informações de aprovação e outros campos derivados da regra de negócio.

```ts
const DERIVED_FIELDS = [
  ENTITY_FIELDS.PRE_SCORE,
  ENTITY_FIELDS.EVALUATION_ENABLED,
  ENTITY_FIELDS.SCORE,
  ENTITY_FIELDS.EVALUATION_STATUS,
  ENTITY_FIELDS.EVALUATION_DETAILS,
  ENTITY_FIELDS.EVALUATED_BY,
  ENTITY_FIELDS.APPROVED_BY,
  ENTITY_FIELDS.APPROVAL_REASON
]
```

Antes de recalcular, restaurar ou sobrescrever os valores enviados:

```ts
function restoreDerivedFields(newRecord: VendorRecord, oldRecord: VendorRecord | null) {
  DERIVED_FIELDS.forEach(fieldId => {
    const value = oldRecord
      ? oldRecord.getValue({ fieldId })
      : fieldId === ENTITY_FIELDS.EVALUATION_ENABLED
        ? false
        : ''

    newRecord.setValue({ fieldId, value })
  })
}
```

O objetivo é impedir alteração indevida por Client Script, CSV, REST, integração, Mass Update, inline edit ou qualquer outra origem. Se o campo é calculado pela custom, **o servidor é a fonte de verdade**.

### Ações por botões

Não adicionar botões indiscriminadamente. Primeiro determinar quais ações estão disponíveis e só então montar o formulário:

```ts
const availableActions = {
  manualApproval: canManualApprove(),
  inactivate: canInactivate(),
  reactivate: canReactivate()
}

if (availableActions[action]) {
  form.addButton({
    id,
    label,
    functionName
  })
}
```

```text
botão escondido/visível → UX
validação server-side   → segurança
```

Quando um botão Client precisar executar uma regra server-side, pode ser utilizado um campo técnico contendo uma solicitação serializada:

```ts
{
  action: 'manual_approval',
  reason: '...'
}
```

No User Event, ler, limpar e processar a solicitação:

```ts
const request = parseVendorActionRequest(
  getValue(ENTITY_FIELDS.ACTION_REQUEST)
)

newRecord.setValue({
  fieldId: ENTITY_FIELDS.ACTION_REQUEST,
  value: ''
})

if (request) {
  applyActionRequest(newRecord, request)
}
```

```text
Client Script
→ solicita

User Event
→ valida
→ verifica permissão
→ verifica estado atual
→ executa
```

Nunca confiar na ação somente porque ela veio de um botão que estava visível. Toda permissão e regra deve ser validada novamente quando a ação for efetivamente processada.

## Montagem do formulário (beforeLoad)

### Prioridade

```text
1. API oficial serverWidget
2. User Event para estado conhecido no carregamento
3. Client Script para comportamento dinâmico
4. INLINEHTML/CSS apenas quando as APIs normais não forem suficientes
5. Manipulação de estrutura interna do NetSuite como exceção isolada e documentada
```

Workarounds de HTML/CSS e detalhes internos do DOM do NetSuite não são API oficial e não devem ser tratados como tal.

### VIEW x EDIT

```text
VIEW
→ User Event monta a interface final

CREATE / EDIT / COPY
→ User Event prepara a interface
→ Client Script pode controlar mudanças dinâmicas
```

Não depender de `pageInit` para comportamento necessário no `VIEW`. Quando algo já pode ser definido durante o carregamento do formulário, preferir o User Event em vez de esconder visualmente depois pelo Client Script.

```ts
const isView = type === UserEventType.VIEW

if (isView && !questionnairesEnabled) {
  hideFields(form, EVALUATION_DISPLAY_FIELDS)
}
```

### Client Script vinculado pelo User Event

Quando o formulário precisar de comportamento Client específico, vincular o Client Script no `beforeLoad`:

```ts
form.clientScriptModulePath = '../client/vndev-vendor-cs'
```

Isso permite que botões criados no User Event chamem funções exportadas pelo Client Script, inclusive no `VIEW`, sem depender do `pageInit`:

```ts
form.addButton({
  id: BUTTON_IDS.MANUAL_APPROVAL,
  label: 'Aprovar manualmente',
  functionName: 'requestManualApproval'
})
```

A função informada em `functionName` deve existir e estar exportada pelo Client Script correspondente.

Se houver necessidade de comportamento dinâmico no navegador, ele deve ficar em funções TypeScript no Client Script. Não colocar `<script>` diretamente em `INLINEHTML` apenas por conveniência:

```text
User Event / INLINEHTML
→ estrutura inicial e CSS necessário

Client Script
→ comportamento dinâmico e eventos
```

JavaScript inline em `INLINEHTML` deve ser exceção, somente quando houver uma necessidade real que não seja atendida corretamente pelo Client Script.

### Dados do servidor para o Client (campos custpage_*)

Quando o Client Script precisar de dados que já podem ser consultados ou calculados pelo servidor, passar esses dados no formulário em campos técnicos ocultos, em vez de duplicar consultas e regras no navegador:

```ts
const hiddenFields = {
  [PAGE_FIELDS.MISSING_QUESTIONS]: missingQuestions,
  [PAGE_FIELDS.PRE_SCORING_DATA]: getPreQuestionnaireScoringData(),
  [PAGE_FIELDS.VENDOR_CATEGORIES]: getVendorCategories()
}

Object.entries(hiddenFields).forEach(([id, value]) => {
  const field = form.addField({
    id,
    type: ui.serverWidget.FieldType.LONGTEXT,
    label: id
  })

  field.updateDisplayType({
    displayType: ui.serverWidget.FieldDisplayType.HIDDEN
  })

  field.defaultValue = JSON.stringify(value)
})
```

No Client Script, o valor é recuperado e convertido com `JSON.parse`.

### Display de campos

Quando a alteração deve acontecer já no carregamento do formulário, utilizar `updateDisplayType`. Não utilizar Client Script para simular algo que pode ser definido corretamente no `beforeLoad`.

Esconder:

```ts
form.getField({ id })?.updateDisplayType({
  displayType: ui.serverWidget.FieldDisplayType.HIDDEN
})
```

Bloquear edição mantendo o valor visível:

```ts
form.getField({ id: 'isinactive' })?.updateDisplayType({
  displayType: ui.serverWidget.FieldDisplayType.INLINE
})
```

Escolher conscientemente entre `HIDDEN`, `INLINE`, `DISABLED` e `NORMAL` de acordo com o objetivo da interface.

### Visibilidade de sublistas

```text
visibilidade conhecida no load         → User Event
visibilidade muda enquanto usuário edita → Client Script
```

Quando a visibilidade já é conhecida no `beforeLoad`, utilizar a API server-side:

```ts
if (!preQuestionnaireVisible) {
  preQuestionnaireSublist.displayType = ui.serverWidget.SublistDisplayType.HIDDEN
}

if (!evaluationVisible) {
  evaluationSublist.displayType = ui.serverWidget.SublistDisplayType.HIDDEN
}
```

### Ordem e layout

Não depender da ordem natural do NetSuite quando a disposição visual fizer parte da experiência da custom. Essas manipulações devem ficar preferencialmente em uma util de formulário, e qualquer escolha com efeito não óbvio deve ser comentada no código.

Reordenar e renomear sublistas:

```ts
const preQuestionnaireSublist = form.getSublist({
  id: PRE_QUESTIONNAIRE_SUBLIST_ID
})

form.insertSublist({
  sublist: preQuestionnaireSublist,
  nextsublist: EVALUATION_SUBLIST_ID
})

preQuestionnaireSublist.label = 'Pré-questionário'
evaluationSublist.label = 'Avaliação do fornecedor'
```

Reordenar campos relacionados com `form.insertField`:

```ts
let nextFieldId = fieldIds.pop()

fieldIds.reverse().forEach(id => {
  if (nextFieldId) {
    form.insertField({
      field: form.getField({ id }),
      nextfield: nextFieldId
    })
  }

  nextFieldId = id
})
```

Controlar colunas com `FieldBreakType`, evitando que o balanceamento automático do NetSuite distribua campos de maneira inadequada (documentar o motivo quando `STARTCOL`, `STARTROW` ou outro break tiver efeito não óbvio):

```ts
const columnStartFieldIds = evaluationFieldsHidden
  ? [ENTITY_FIELDS.CATEGORY, ENTITY_FIELDS.EVALUATION_STATUS]
  : [ENTITY_FIELDS.EVALUATION_STATUS]

columnStartFieldIds.forEach(id => {
  form.getField({ id })?.updateBreakType({
    breakType: ui.serverWidget.FieldBreakType.STARTCOL
  })
})
```

### INLINEHTML para composição da interface

`INLINEHTML` pode ser utilizado no `beforeLoad` quando a API normal de `serverWidget` não for suficiente para determinada composição visual. Exemplo: descrição auxiliar abaixo de um campo.

```ts
const field = form.addField({
  id: PAGE_FIELDS.CATEGORY_DESCRIPTION,
  type: ui.serverWidget.FieldType.INLINEHTML,
  label: ' '
})

field.defaultValue = `
  <div
    id="${DOM_IDS.CATEGORY_DESCRIPTION}"
    style="
      margin: 2px 0 8px;
      max-width: 480px;
      font-size: 11px;
      line-height: 1.4;
      color: #6b6b6b;
      white-space: pre-line;
    "
  >
    ${escapeXml(description ?? '')}
  </div>
`
```

Conteúdo dinâmico vindo de registro, parâmetro ou usuário **deve ser escapado** antes de entrar no HTML (`escapeXml(description ?? '')` no exemplo). Nunca concatenar texto externo diretamente dentro de HTML.

### CSS para limitações da UI do NetSuite

Quando a API oficial não oferecer controle suficiente sobre componentes internos da interface — filtros da sublista, barras de controle, botões do cabeçalho, determinadas colunas, controle de remoção de linha — pode ser utilizado `INLINEHTML` contendo CSS.

```ts
// O serverWidget não permite esconder filtros, barra de controle e remoção de linha
// desta sublista. Os seletores dependem da estrutura HTML interna do NetSuite.
function hideVendorAnswerSublistControls(form: ui.serverWidget.Form, sublistId: string) {
  const field = form.addField({
    id: PAGE_FIELDS.ANSWER_SUBLIST_STYLE,
    type: ui.serverWidget.FieldType.INLINEHTML,
    label: ' '
  })

  field.defaultValue = `
    <style>
      [data-nsps-layer="${sublistId}"] .uir-list-filters,
      [data-nsps-layer="${sublistId}"] .uir-list-control-bar[data-above="true"],
      [data-nsps-layer="${sublistId}"] form[name="${sublistId}_form"] > .uir-listheader-button-table {
        display: none !important;
      }

      [data-nsps-layer="${sublistId}"] .uir-list-table thead tr > td:first-child,
      [data-nsps-layer="${sublistId}"] .uir-list-table tbody tr > td:first-child {
        display: none !important;
      }

      [data-nsps-layer="${sublistId}"] td[data-nsps-id="columnheader_${sublistId}_REMOVE_raw"],
      [data-nsps-layer="${sublistId}"] .uir-list-table tbody td:has(a[onclick^="${sublistId}_remove_record("]) {
        display: none !important;
      }
    </style>
  `
}
```

Regras para CSS/HTML que dependem da estrutura interna do NetSuite:

1. usar somente quando não houver API oficial adequada;
2. limitar o seletor ao componente específico;
3. nunca utilizar CSS global se puder afetar outras áreas;
4. concentrar esse código em uma função/util (como `hideVendorAnswerSublistControls(form, options)`), sem espalhar seletores `.uir-*` pelo User Event;
5. adicionar comentário explicando por que a manipulação é necessária;
6. considerar que classes/estrutura HTML internas podem mudar em atualizações do NetSuite.

### IDs de elementos de interface

Além de Record IDs, Field IDs, Script IDs etc., os IDs de interface também ficam no arquivo central de IDs da custom: campos `custpage_*` em `PAGE_FIELDS`, botões em `BUTTON_IDS` e elementos HTML usados pelo Client Script em `DOM_IDS`.

```ts
export const PAGE_FIELDS = {
  MISSING_QUESTIONS: 'custpage_vndev_missing_questions',
  PRE_SCORING_DATA: 'custpage_vndev_pre_scoring_data',
  VENDOR_CATEGORIES: 'custpage_vndev_vendor_categories',
  CATEGORY_DESCRIPTION: 'custpage_vndev_category_description',
  ANSWER_SUBLIST_STYLE: 'custpage_vndev_answer_sublist_style'
} as const

export const BUTTON_IDS = {
  MANUAL_APPROVAL: 'custpage_vndev_manual_approval'
} as const

export const DOM_IDS = {
  CATEGORY_DESCRIPTION: 'vndev-category-description'
} as const
```

Evitar IDs de `custpage_*`, botões, elementos HTML ou componentes visuais escritos diretamente no código.

## Tratamento de erros e mensagens

```text
operação não pode continuar                   → throw 'mensagem'
usuário precisa ser avisado, mas pode seguir → form.addPageInitMessage
efeito secundário falhou no afterSubmit       → log.error, sem desfazer a gravação principal
```

### Erros bloqueantes

Sempre que um erro precisar ser apresentado ao usuário, o `throw` deve conter uma **string pura, curta e fácil de entender**. Em um `try/catch`, registrar o erro técnico utilizando preferencialmente o util global de log:

```ts
try {
  // processamento
} catch (error) {
  log.error('Error processing vendor evaluation', error)

  throw 'Não foi possível concluir a avaliação do fornecedor.'
}
```

Para uma validação conhecida:

```ts
if (!hasRequiredAnswers) {
  const message = 'Existem perguntas obrigatórias sem resposta.'

  log.error('Vendor evaluation validation', message)

  throw message
}
```

Evitar `throw error` ou objetos de erro:

```ts
throw {
  name: 'INVALID_VENDOR',
  message: 'Existem perguntas obrigatórias sem resposta.'
}
```

```text
log.error(title, error) → informação técnica para o desenvolvedor
throw 'mensagem'        → informação simples para o usuário
```

### Mensagens não bloqueantes

Quando o usuário precisa conhecer uma situação que não deve bloquear a abertura ou edição:

```ts
form.addPageInitMessage({
  type: ui.message.Type.WARNING,
  title: 'Avaliação de fornecedores',
  message: error
})
```

### Falhas de efeitos secundários

No `afterSubmit`, quando o registro principal já foi salvo e uma operação secundária falhar, e fizer sentido manter a gravação principal válida:

```ts
try {
  updateRelatedRecord()
} catch (error) {
  log.error('Error updating related record', error)
}
```

Não usar `try/catch` simplesmente para esconder erro.

## Objeto SDF

A nomenclatura deve permanecer consistente entre código e SDF.

Com um único deployment:

```text
Arquivo:     vndev-vendor-ue.ts
Cabeçalho:   _vndev_vendor_ue
Script:      customscript_vndev_vendor_ue
Deployment:  customdeploy_vndev_vendor_ue
```

Com o mesmo script implementado em vários registros:

```text
Script:
customscript_vndev_vendor_ue

Deployments:
customdeploy_vndev_vendor_inv_ue
customdeploy_vndev_vendor_so_ue
customdeploy_vndev_vendor_po_ue
```

### Objeto SDF completo (exemplo de padrão)

Exemplo de referência de um User Event com um parâmetro e um único deployment. Arquivo: `/sdf/src/Objects/vendor-evaluation/customscript_vndev_vendor_ue.xml`.

Pontos do padrão:

- `scriptfile` aponta para o `.js` compilado em `/SuiteScripts/<nome-da-custom>/user-event/`, espelhando `/suitescripts/src/<nome-da-custom>/user-event/<arquivo>.ts`.
- `name` igual ao `@NScriptName` do cabeçalho.
- Parâmetros (`scriptcustomfield`) com prefixo da custom, `label` claro e `help` explicando para o usuário como preencher, onde encontrar os valores e quais são as regras.
- O valor do parâmetro é definido também no deployment (`<custscript_...>`).
- `loglevel` sempre `ERROR`.
- `recordtype` define o registro onde o deployment roda; em vários deployments, cada um usa o sufixo correspondente (`_inv_ue`, `_so_ue`, ...).

```xml
<usereventscript scriptid="customscript_vndev_vendor_ue">
  <description></description>
  <isinactive>F</isinactive>
  <name>Vendor Eval Vendor User Event</name>
  <notifyadmins>F</notifyadmins>
  <notifyemails></notifyemails>
  <notifyowner>T</notifyowner>
  <notifyuser>F</notifyuser>
  <scriptfile>[/SuiteScripts/vendor-evaluation/user-event/vndev-vendor-ue.js]</scriptfile>
  <scriptcustomfields>
    <scriptcustomfield scriptid="custscript_vndev_action_roles">
      <accesslevel>2</accesslevel>
      <aidescription></aidescription>
      <applyformatting>F</applyformatting>
      <checkspelling>F</checkspelling>
      <defaultchecked>F</defaultchecked>
      <defaultselection></defaultselection>
      <defaultvalue>administrator, customrole_vndev_approver</defaultvalue>
      <description></description>
      <displayheight></displayheight>
      <displaytype>NORMAL</displaytype>
      <displaywidth></displaywidth>
      <dynamicdefault></dynamicdefault>
      <fieldtype>TEXT</fieldtype>
      <help>Define quais funções (roles) podem usar os botões &quot;Aprovar manualmente&quot;, &quot;Inativar fornecedor&quot; e &quot;Reativar fornecedor&quot; da avaliação de fornecedores.

COMO PREENCHER: informe o ID de cada função, separados por vírgula.
Exemplo: administrator, customrole_vndev_approver

ONDE ENCONTRAR O ID: Configuração &amp;gt; Usuários/Funções &amp;gt; Gerenciar funções, coluna &quot;ID&quot; (ex.: customrole_vndev_approver). A função Administrador usa o ID &quot;administrator&quot;.

REGRAS:
- Vale a função com que o usuário está logado no momento.
- Letras maiúsculas/minúsculas e espaços extras são ignorados.
- Se o campo ficar vazio, somente a função Administrador poderá executar essas ações.</help>
      <isformula>F</isformula>
      <ismandatory>F</ismandatory>
      <label>Funções com acesso às ações da avaliação</label>
      <linktext></linktext>
      <maxlength></maxlength>
      <maxvalue></maxvalue>
      <minvalue></minvalue>
      <onparentdelete></onparentdelete>
      <searchlevel>2</searchlevel>
      <selectrecordtype></selectrecordtype>
      <setting></setting>
      <storevalue>T</storevalue>
    </scriptcustomfield>
  </scriptcustomfields>
  <scriptdeployments>
    <scriptdeployment scriptid="customdeploy_vndev_vendor_ue">
      <allemployees>F</allemployees>
      <alllocalizationcontexts>T</alllocalizationcontexts>
      <allpartners>F</allpartners>
      <allroles>T</allroles>
      <audslctrole></audslctrole>
      <custscript_vndev_action_roles>administrator, customrole_vndev_approver</custscript_vndev_action_roles>
      <eventtype></eventtype>
      <executioncontext>ACTION|ADVANCEDREVREC|BANKCONNECTIVITY|BANKSTATEMENTPARSER|BUNDLEINSTALLATION|CLIENT|CONSOLRATEADJUSTOR|CSVIMPORT|CUSTOMGLLINES|CUSTOMMASSUPDATE|CUSTOMTOOL|DATASETBUILDER|DEBUGGER|EMAILCAPTURE|FICONNECTIVITY|FIPARSER|MAPREDUCE|OCRPLUGIN|OTHER|PAYMENTGATEWAY|PAYMENTPOSTBACK|PLATFORMEXTENSION|PORTLET|PROMOTIONS|RECORDACTION|RESTLET|RESTWEBSERVICES|SCHEDULED|SDFINSTALLATION|SHIPPINGPARTNERS|SUITELET|TAXCALCULATION|USEREVENT|USERINTERFACE|WEBAPPLICATION|WEBSERVICES|WORKBOOKBUILDER|WORKFLOW</executioncontext>
      <isdeployed>T</isdeployed>
      <loglevel>ERROR</loglevel>
      <recordtype>VENDOR</recordtype>
      <runasrole>ADMINISTRATOR</runasrole>
      <status>RELEASED</status>
    </scriptdeployment>
  </scriptdeployments>
</usereventscript>
```

## Checklist

Antes de concluir qualquer alteração em um User Event, verifique:

**Nomenclatura e SDF**

- [ ] TypeScript, SuiteScript 2.1, cabeçalho com `@NScriptType UserEventScript` e `@NApiVersion 2.1`.
- [ ] Sufixo `_ue` consistente em arquivo, cabeçalho, `customscript` e `customdeploy`.
- [ ] Deployments identificam o registro onde são usados (`_inv_ue`, `_so_ue`, ...) quando houver mais de um.
- [ ] Limites do NetSuite pesquisados e respeitados antes de criar os objetos SDF.
- [ ] Script, deployments, parâmetros, `PAGE_FIELDS`, `BUTTON_IDS` e `DOM_IDS` no arquivo central de IDs.

**Entry points e leitura do registro**

- [ ] Somente os entry points necessários, com `context` tipado; nenhum entry point vazio.
- [ ] Cada entry point filtra explicitamente os `UserEventType` suportados logo no início.
- [ ] `beforeLoad`, `beforeSubmit` e `afterSubmit` respeitam suas responsabilidades; outros registros atualizados no `afterSubmit` quando possível.
- [ ] O User Event permanece legível como orquestrador; consultas, cálculos, HTML/CSS e manipulações complexas ficam em utils.
- [ ] Se houver XEDIT, nenhuma leitura presume que `newRecord` está completo, inclusive para sublistas.
- [ ] `oldRecord` e `newRecord` são comparados antes de processamento desnecessário, quando aplicável.

**Servidor como fonte de verdade**

- [ ] Campos derivados são restaurados/recalculados pelo servidor, independentemente da origem da alteração.
- [ ] Botões só aparecem quando a ação é aplicável, e a mesma permissão/regra é revalidada no servidor.
- [ ] Solicitações de ação vindas do Client são lidas, limpas, validadas e só então executadas pelo User Event.

**Formulário**

- [ ] Comportamento necessário no VIEW é montado no `beforeLoad`, sem depender do `pageInit`.
- [ ] `clientScriptModulePath` é utilizado quando o formulário depende de funções Client, e as funções de `functionName` estão exportadas.
- [ ] Dados server-side necessários no Client são enviados por campos `custpage_*` ocultos em JSON.
- [ ] Display de campos e visibilidade de sublistas conhecidos no load são definidos server-side (`updateDisplayType`, `SublistDisplayType`).
- [ ] Reordenação de campos/sublistas e `FieldBreakType` estão em utils e comentados quando não óbvios.
- [ ] INLINEHTML é usado somente quando o `serverWidget` normal não atende, e todo conteúdo dinâmico inserido em HTML é escapado.
- [ ] CSS baseado na estrutura interna do NetSuite está isolado em função/util, com seletores específicos e comentário explicando o motivo.
- [ ] Comportamento JavaScript dinâmico fica no Client Script, não em `<script>` inline.

**Erros**

- [ ] `throw 'mensagem'` (string pura) para falhas bloqueantes; `log.error(title, error)` para o detalhe técnico.
- [ ] Avisos não bloqueantes usam `form.addPageInitMessage`.
- [ ] Falhas secundárias no `afterSubmit` são tratadas conscientemente, sem esconder erros.
