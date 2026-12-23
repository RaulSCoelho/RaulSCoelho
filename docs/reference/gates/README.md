# Travas: código de referência

Implementação das travas de revisões e de componentes que o [bootstrap](../../vibe-coding-bootstrap.md#travas) exige. É um ponto de partida, não um pacote: copie para o projeto, adapte e prove. Depois da cópia o código é do projeto, sem ligação com o kit, e pode mudar como qualquer outro.

Os requisitos estão no bootstrap e em [ui-standards.md](../../ui-standards.md#trava-de-componentes). Em outra stack ou outro cliente, cumpra os mesmos requisitos com outra implementação.

## Arquivos

| Arquivo | Função |
|---|---|
| [reviews/config.mjs](reviews/config.mjs) | **Adapte:** branch principal, pastas de interface, superfícies sensíveis, revisões e revisor |
| [reviews/gate.mjs](reviews/gate.mjs) | Registro por conteúdo, hooks e os comandos `status`, `review` e `skip` |
| [reviews/publications.mjs](reviews/publications.mjs) | Lê um comando de shell e diz o que ele publicaria |
| [reviews/gate.test.mjs](reviews/gate.test.mjs) | Violações e tentativas de contorno |
| [components/config.mjs](components/config.mjs) | **Adapte:** pasta e import do package de UI, biblioteca adotada, o que prende um componente ao app |
| [components/check.mjs](components/check.mjs) | Lugar, base e aparência dos componentes em React com Tailwind |
| [components/project.test.mjs](components/project.test.mjs) | A trava: confere os componentes do projeto |
| [components/check.test.mjs](components/check.test.mjs) | Testes da verificação |
| [components/exceptions.json](components/exceptions.json) | Exceções, cada uma com motivo |
| [claude-settings.json](claude-settings.json) | Hooks do Claude Code |

A de revisões só precisa de Node 24 ou mais novo (testada na 26) e Git, e do `gh` para conferir PRs. A de componentes usa também o `typescript` do projeto.

## Adotar

1. Copie `reviews/` para `tools/gates/reviews/`, na revisão fixada do kit. Copie `components/` para `tools/gates/components/` junto com a primeira interface. Outro lugar serve: ajuste `guarded` e `sensitive` em `reviews/config.mjs`, a raiz em `project.test.mjs` e o caminho nos hooks.
2. Adapte os dois `config.mjs` e os caminhos no começo dos testes. Em `rawElements`, deixe só os elementos que o package já tem como componente, e `style`, que fica sempre. Sem uma das skills de `reviews`, ponha no lugar a que o projeto usa para a mesma revisão. Passe o código para o estilo do projeto, se o lint pedir.
3. Junte os hooks de `claude-settings.json` ao `.claude/settings.json` do projeto. O `onFailure`, que barra o comando se a trava nem iniciar, pede Claude Code 2.1.295 ou mais novo.
4. Ponha `node --test "tools/gates/**/*.test.mjs"` no comando único.
5. Faça o commit. Depois rode `node tools/gates/reviews/gate.mjs status` e confira a cobertura. Zero arquivos onde deveria haver algum é caminho errado, e a trava não cobraria nada.
6. Abra uma sessão nova e [prove cada trava](../../vibe-coding-bootstrap.md#8-validar-o-harness) com uma violação proposital: código sem revisão no fim da resposta, push sem revisão, componente genérico no app.
7. Registre em `docs/quality.md` o que cada trava cobre, os limites abaixo e as mudanças em relação à referência.

## Usar

| Comando | Quando |
|---|---|
| `node tools/gates/reviews/gate.mjs status` | Ver o que falta revisar, a cobertura e de onde parte a próxima revisão |
| `node tools/gates/reviews/gate.mjs review` | Depois do commit: roda o revisor cruzado e grava o resultado |
| `node tools/gates/reviews/gate.mjs review --by <quem> --report <arquivo>` | Revisor substituto, com o parecer dele num arquivo. A última linha do parecer é `Revisão concluída: <base>..<commit>`, com os hashes que o `status` mostra. Pede a aprovação do responsável |
| `node tools/gates/reviews/gate.mjs skip <revisão> <motivo>` | Dispensar uma revisão do código atual. Pede a aprovação do responsável |

Não crie atalhos para `skip` e `review --by` no `package.json`: o hook reconhece esses comandos pelo nome do arquivo.

O plano da tarefa põe o que só acontece depois de abrir o PR numa seção “Fechamento”. Caixa aberta fora dela barra o PR.

## Limites

- Protege contra esquecimento, não contra quem queira burlar. A garantia forte é um check obrigatório no remoto.
- Só alcança o Claude Code. Com outro cliente, ou num push feito fora do agente, rode `status` antes.
- Não vê publicação por outro caminho: API do GitHub, integrações, merge automático ligado antes.
- De uma skill, só sabe que foi carregada depois da última mudança. Da revisão independente, sabe que terminou e que não trouxe `[P0]` nem `[P1]`. O destino dos outros achados vai no plano.
- O revisor lê uma cópia limpa do commit, sem as dependências instaladas. Ele não roda os testes do projeto: quem prova isso é o comando único. Se ele terminar sem erro, mas escrever que não conseguiu ler tudo, a trava não percebe: leia o parecer.
- O registro fica em `.git/gate-record/`, em cada clone. Outra máquina não o conhece, e revê o que ainda não estiver na branch principal remota.
- Arquivo que volta a ficar igual à branch principal, ou que nasceu e foi apagado na branch, não deve revisão. Se isso quebrar quem dependia dele, quem mostra é o comando único.
- Instrução de agente e documento não contam como código. Se um deles mudar uma regra de segurança, a revisão continua sendo sua.
- A de componentes não segue reexports (`index.ts`): importe de cada arquivo. Também trata como classe um texto solto que pareça uma, como `const id = 'text-result'`: troque o nome.
- Ela não confere um componente auxiliar escrito dentro de um arquivo de rota, nem segue classe que chega por desestruturação.
- Ela não vê um componente da biblioteca importado só pelo tipo.
- Ela não vê a parte genérica dentro de um componente ligado à API, nem se havia opção melhor na biblioteca. Isso é critério da revisão.
