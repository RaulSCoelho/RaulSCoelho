# Setup de desenvolvimento assistido por IA

Use este documento como instrução de configuração, não como simples referência. Prepare o ambiente e o projeto, crie as skills locais e prove que o workflow funciona. Adapte-se ao produto, à stack, ao agente e ao risco real.

**Links relativos** deste kit apontam para a pasta de origem do documento lido, nunca para o projeto em configuração. Se este arquivo foi lido de `https://raw.githubusercontent.com/RaulSCoelho/RaulSCoelho/main/docs/vibe-coding-bootstrap.md`, `README.md` significa `https://raw.githubusercontent.com/RaulSCoelho/RaulSCoelho/main/docs/README.md` (ou a mesma pasta na revisão fixada).

Antes de começar, leia o [README](README.md) do kit: mapa de documentos, precedência, convenções e caminhos padrão dos artefatos. Os [princípios permanentes do workflow](vibe-coding-workflow.md#1-princípios-permanentes) valem durante todo o setup.

## Invariantes do setup

- Não implemente funcionalidades do produto como efeito colateral do setup.
- Nada é instalado, atualizado ou executado antes da admissão em [Supply Chain Security](supply-chain-security.md), inclusive as ferramentas, skills e prompts remotos citados aqui.
- Reutilize só o que estiver comprovadamente configurado: verificado na sessão atual, com admissão registrada e no escopo que o projeto adotou. Ferramentas de máquina e skills de workflow genéricas podem ficar globais; skills da stack ficam no projeto, versionadas, quando o prompt do toolkit assim pedir. Não reinstale por rotina, não sobrescreva personalizações nem crie documentos concorrentes.
- Setup não autoriza publicação, push, deploy, cobrança, proxies, recursos externos ou envio de código privado a terceiros.
- Não declare pronto o que não foi executado: registre como não validado, com alternativa manual.
- **Regra crítica não fica só em texto** ([workflow §2](vibe-coding-workflow.md#2-invariantes), invariante 10). Instrução escrita depende de o agente lembrar, e falha quando ele está ocupado com a tarefa. Crie as [Travas](#travas) no setup.
- Solicite intervenção apenas para autenticação, permissões, custos, identidade visual, escopo, ações externas ou impedimentos reais, cada um com uma recomendação.

Execute as etapas na ordem. Registre em `docs/setup.md` decisões, fontes e revisões, versões, escopos, comandos executados, evidências, limitações e como atualizar e restaurar.

## Como executar

- **Sessões:** uma sessão por seção ou grupo (§1–§3, §4, §5, §6, §7–§8, §9–§10). `docs/setup.md` guarda o progresso por seção, o handoff e a próxima ação; cada sessão começa lendo esse arquivo. Uma sessão por working tree: trabalho paralelo usa worktree próprio, e alteração que a sessão não fez fica como está, fora dos commits dela.
- **Checklist:** antes de agir numa seção, e antes do plano quando ela executar um prompt do toolkit, converta cada passo numerado ou exigência em item de checklist com estado (feito, adaptado ou não aplicável, com motivo). Registre o checklist no spec da seção ou, sem spec, em `docs/setup.md`; a revisão confere esse checklist.
- **Decisões:** onde registrar e quando criar artefatos é decisão do executor, registrada em `docs/setup.md`; não leve questões de formato ao responsável.
- **Revisão:** ao fim de cada sessão do setup, faça uma revisão independente do resultado e, separada dela, das decisões. O revisor das decisões recebe a lista de decisões e de pendências adiadas, consulta a documentação atual e devolve manter, mudar ou adiar, com o custo do erro de cada uma.
- **Pendências:** um ajuste que custa menos que uma tarefa pequena e evita retrabalho certo se corrige na hora. Adie só o que depende de decisão ou entrega futura. O gatilho é algo que se reconhece na hora (arquivo, função, rota ou evento) e fica numa linha do `AGENTS.md` (ou equivalente), carregado em toda sessão; o detalhe fica no documento dono. Gatilho guardado num documento que ninguém abre não dispara.
- **Processos:** servidores e watchers iniciados pelo setup rodam num grupo de processos próprio. Encerre o grupo inteiro e confirme que a porta ficou livre.

## 1. Conhecer o responsável

Descubra o nível técnico pela conversa e pelo contexto já disponível. Se não estiver claro, pergunte de forma breve, sem questionário. Adapte a comunicação:

- Sem experiência técnica: linguagem simples, explicação suficiente para decidir e exemplos concretos; explique termos inevitáveis.
- Conhecimento básico: introduza termos técnicos com contexto e exemplos quando úteis.
- Experiente: terminologia precisa, foco em decisões, riscos, trade-offs e evidências.

Em todos os casos, seja objetivo e não esconda riscos. Registre apenas a preferência de comunicação e o nível informado ou inferido (ajustável) no contexto persistente do agente, sem expor dados pessoais no repositório. Reutilize nas próximas sessões e confirme novamente só quando necessário.

## 2. Fixar fontes e proteger a cadeia de suprimentos

1. Resolva a revisão exata (commit SHA ou tag resolvida) de cada fonte remota que o setup usará — Vibe Coding Toolkit, este repositório, skills e plugins — e use a mesma revisão durante toda a sessão. Os links deste documento apontam para `main` apenas para descoberta.
2. Execute a [seção 2 de Supply Chain Security](supply-chain-security.md#2-preparação-e-configuração-inicial): inventário (inclusive as skills globais já existentes), raiz de confiança, proteção de dependências e, quando houver uso de skills, scanner e skill de inspeção. Depois de instalar o firewall, encerre a sessão do agente e continue numa nova, conferindo a interceptação no shell que o agente usa (ex.: `type -t npm` e `npm safe-chain-verify`).
3. Admita cada ferramenta, skill, plugin, MCP server e prompt remoto deste documento conforme as seções 3–5 de Supply Chain Security antes de instalá-lo ou segui-lo. Registre a licença em toda admissão. Admita separadamente o CLI de um agente e os plugins dele. Se o caminho de uma skill citado aqui ou no toolkit falhar, liste a fonte (ex.: `skills add <repo> --list`) antes de concluir que ela não existe. Reutilize admissões válidas.

## 3. Preparar a máquina

Leia e siga integralmente o [guia de ambiente do Vibe Coding Toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit/blob/main/docs/03-environment-setup.md), incluindo o bloco **Prompt** de [10-development-environment-setup.md](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/10-development-environment-setup.md) e suas referências, na revisão fixada. Confirme o ambiente-alvo (host, WSL, container ou remoto), inventarie, faça backups, configure, atualize e valide os componentes exigidos pelo guia. Preserve projetos, sessões e dados. Salve manifesto, relatório e backups fora dos projetos. Teste as integrações em nova sessão quando necessário.

Reutilizar uma máquina já preparada exige rodar os checks do guia de ambiente na sessão atual, testar a convivência entre ferramentas (ex.: firewall ativo em shells interativo e de login, com os wrappers carregados) e registrar o resultado.

- **Estado por máquina:** o clone não traz o que fica fora do repositório: firewall e ordem do PATH, runtime, conta ativa do `gh`, login, modelo e plugin do revisor cruzado, aprovação dos hooks de cada cliente, banco local e imagens Docker. Liste esses itens em `docs/onboarding.md`, cada um com o comando que o confere, e rode a lista em cada máquina nova antes da primeira tarefa.
- **Ferramentas que reescrevem comandos ou condensam saídas:** confira que a aprovação de permissões, o código de saída e as listas longas chegam inteiros, e registre como obter a saída original.
- **WSL:** abra o projeto num cliente que roda dentro do WSL. Por `\\wsl.localhost`, o Windows não lê os links simbólicos das skills do projeto.

## 4. Preparar o projeto

Inspecione a raiz, Git, arquivos existentes, stack, instruções e estado do produto antes de classificar.

- **Novo projeto:** antes do design, confirme com o responsável a stack de cada camada (frontend, backend, dados, autenticação) e o adaptador ou runtime quando houver alternativas relevantes. Depois, leia e execute o bloco **Prompt** de [11-next-project-bootstrap.md](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/11-next-project-bootstrap.md), informando nome, problema, público, fluxos e restrições. Next.js é o padrão desse guia para novos projetos web compatíveis, não requisito universal. Em produto com vários deployáveis ou com outra stack, use o prompt como fonte de padrões de qualidade, não de arquitetura: adapte a fundação preservando os objetivos de qualidade e registre a justificativa; aprove mudanças relevantes antes de executar.
- **Projeto existente:** leia e execute o bloco **Prompt** integral de [12-existing-project-setup.md](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/12-existing-project-setup.md), começando pelo brainstorming. Preserve produto, stack, dados e contratos; não regenere a aplicação. Aprove o plano de adoção conforme o guia.

Leia as referências exigidas pelo toolkit e cubra seu [catálogo de ferramentas](https://github.com/soumatheusgomes/vibe-coding-toolkit/tree/main/docs/tools): a matriz de `docs/setup.md` tem uma linha por documento de `docs/tools/`, com estado e motivo. Configure documentação responsável, comandos reproduzíveis, testes, lint, tipos quando aplicáveis, build, revisão, contexto sob demanda e avaliação do harness. Não migre stack nem introduza ORM, banco ou serviço só para cumprir um template. Graphify deve excluir segredos, dependências e arquivos gerados; mantenha o grafo local e atualize sob demanda, sem hooks automáticos. RTK não pode ocultar falhas: consulte a saída integral quando necessário.

- **Decisões antes do código:** confirme com o responsável, com uma recomendação para cada, o que sai caro mudar depois:
  - idiomas, idioma padrão e o que é traduzido (telas, e-mails, erros);
  - biblioteca de componentes e se ela é obrigatória;
  - o que entra em cada pacote compartilhado e o que fica no app ou no produto, com um exemplo de cada lado;
  - o repositório de cada produto;
  - a política de publicação (§7).

  Requisito que os documentos do produto já trazem é escopo da fundação: adiá-lo é decisão do responsável, não do executor.
- **Cotas e recursos reais:** antes de um plano depender de hospedagem, CI ou serviço gratuito, confira na conta do responsável a capacidade, a cota e os recursos do plano contratado (ex.: região sem máquina disponível, proteção de branch ausente em repositório privado gratuito). Um impedimento externo bloqueia só o que depende dele; registre o que continua liberado.
- **Scaffold e template:** gere o scaffold oficial atual do framework fora do repositório, compare com o template do toolkit e registre cada diferença adotada ou descartada. Ao trocar a stack do template, revise carregamento de ambiente, imports de servidor, cache de HMR, perfil de lint de dados, convenção de testes e geradores do framework.
- **Estrutura:** ao mapear uma estrutura conceitual do produto para código (pacotes, módulos, apps), apresente o custo de build e de ferramenta de cada opção antes da aprovação.
- **Regras impostas:** toda regra de lint ou de arquitetura que a documentação declara como imposta tem teste ou probe registrado, cobrindo os padrões de chamada do próprio projeto (ex.: `db`, `getDb()` e `tx`). Regras de processo e de componentes seguem [Travas](#travas).
- **Testes que valem:** o app de teste sobe pela mesma configuração de produção (adaptador, plugins, cabeçalhos e a ordem deles). Teste pulado por falta de ambiente aparece na saída e reprova na CI. Suítes que dividem banco ou porta não rodam juntas, e o paralelismo sai da memória medida na máquina. Dados de teste ficam num banco descartável, separado do de desenvolvimento. Com interface, defina já a ferramenta da suíte permanente no navegador, que nasce com a primeira tela ([workflow §6.1](vibe-coding-workflow.md#61-desenvolvimento-completo)).
- **CI:** nasce com o primeiro push ao remoto, conforme os [requisitos do GitHub Actions](architecture-standards.md#tecnologias-e-serviços-preferenciais) ou equivalentes do provedor, não depois da primeira entrega.
- **Arquivos de repositório:** o `.gitattributes` mantém `*.cmd` e `*.bat` em CRLF; o `.gitignore` ignora as configurações locais dos agentes (ex.: `.claude/settings.local.json`).
- **Skills do projeto:** registre a precedência de skills de cada cliente (no Claude Code, a pessoal vence a do projeto). Ao fixar uma skill no projeto, remova a cópia global de mesmo nome, com backup, ou iguale-a. O procedimento de atualização registrado repete o método da admissão: diretório isolado, scan e cópia dos bytes escaneados.
- **Harness:** o harness desta seção é um smoke e não substitui a §8. Registre o que só a §8 cobrirá (sessão nova, outros clientes, roteamento).

Avalie e estabeleça os padrões de [architecture-standards.md](architecture-standards.md) e [ui-standards.md](ui-standards.md) pelo [procedimento de adoção](architecture-standards.md#adoção-e-verificação), conforme as decisões, necessidades e restrições reais do projeto. Registre o resultado em `docs/architecture.md`.

## 5. Estabelecer a base de segurança

Aplique proporcionalmente as seções [2](software-security.md#2-segurança-desde-o-planejamento) e [6.1](software-security.md#61-verificações-automatizadas) de Software Security: ativos, atores, fronteiras de confiança, ameaças, controles e verificações automatizadas reutilizando ferramentas existentes. Não dispare auditoria integral no setup.

- Crie `docs/security.md` como documento responsável pela lista local de superfícies sensíveis (base: seção 1 de Software Security), ameaças, controles e pendências, e registre-o na tabela de responsáveis do `AGENTS.md`. Comandos e regras continuam nos documentos donos (`docs/quality.md`, `docs/architecture.md`), só com link.
- Sem CI, mapeie cada categoria da seção 6.1 para o mecanismo existente ou para "pendente com a CI". No setup, exija só o que roda localmente sem ferramenta nova (lint, testes, `audit`). A busca de segredos em todo o histórico roda antes do primeiro push.
- Pendências de bibliotecas (cookies, CSRF, rate limiting, tokens) são critérios a confirmar na tarefa da superfície, contra a documentação atual, não fatos sobre a biblioteca. Essa tarefa começa pelo [inventário do que a biblioteca liga sozinha](software-security.md#32-autenticação-sessões-e-recuperação).

## 6. Configurar Impeccable e identidade visual

Para projetos com interface, instale ou reutilize a versão compatível de [Impeccable](https://github.com/pbakaus/impeccable) no escopo que o projeto adotou na §4, leia sua skill e execute o carregador `impeccable context` conforme o cliente, uma vez por sessão de design. Em monorepo, rode a partir do workspace com UI e mantenha `PRODUCT.md` e `DESIGN.md` na raiz enquanto forem compartilhados. Resolva as fontes de verdade de produto e design antes de criar arquivos. Em projetos sem UI, registre não aplicável.

- **Instalação:** o instalador do fornecedor roda num diretório isolado, com `--no-hooks`, e o que ele gera passa pelo scan antes de ser copiado (receita em Supply Chain Security §4.2). As cópias por agente podem diferir; nesse caso não cabe um link único. Atualizar é uma admissão nova. Diretivas de saída da skill (idioma, frases fixas) seguem a precedência do projeto.
- **Hook de design:** avalie pelo escopo documentado (extensões e eventos) e ligue só com aprovação do responsável. Se adiar, registre no `AGENTS.md` o gatilho que o liga e ignore no Git os arquivos locais do hook.
- **Setup ou primeira superfície:** o setup registra a marca aprovada, os fundamentos adotados e as decisões abertas num `DESIGN.md` semente, sem tokens. `shape`, new-work e tokens nascem com a primeira superfície concreta; depois, `document` atualiza o `DESIGN.md` a partir do código.
- **Documentos de design:** `DESIGN.md` é dono da identidade visual, tokens e fundamentos; `docs/design.md`, quando existir, é dono de interação, acessibilidade e processo de design. Os dois entram na tabela de responsáveis do `AGENTS.md`.
- **Assets da marca:** com identidade aprovada num monorepo, os assets vão para um pacote de marca compartilhado, fonte única citada pelo `DESIGN.md` (exceção declarada à regra de pacotes sob demanda).

1. Use `impeccable init` (ou o alias `teach`, se suportado) para completar o `PRODUCT.md` existente, reconciliando-o com este setup. Confirme público, finalidade, plataforma, registro visual/voz e restrições; não reabra fatos confirmados nem gere documento concorrente.
2. Inspecione interfaces reais, temas, componentes, tokens, imagens, ilustrações, ícones, fontes, espaçamentos, responsividade, estados e acessibilidade. Se houver identidade estabelecida, use `impeccable document` para registrar ou atualizar `DESIGN.md` e os artefatos exigidos pela versão, sem sobrescrever decisões aprovadas. Separe evidências do que ainda é proposta.
3. Se não houver identidade, proponha uma direção visual coerente com o produto, com referências, paleta, tipografia, iconografia e exemplos. Use `shape` para descoberta de UX e o fluxo de criação de novas superfícies da versão instalada (new-work/world quando aplicável) só quando houver uma superfície concreta liberada; sem ela, fique no `DESIGN.md` semente (ver acima). Aprove a direção antes de aplicá-la e documente o resultado quando houver identidade definida. Não invente tokens como se já existissem.
4. Reconcilie a identidade visual com a biblioteca de componentes, os tokens, temas e a arquitetura de UI de [ui-standards.md](ui-standards.md). Defina quais [fundamentos visuais](ui-standards.md#fundamentos-visuais) são adotados e registre-os em `DESIGN.md`. Uma nova direção visual não autoriza substituir componentes existentes ou reconstruir o design system.
5. Valide a descoberta do contexto, a compatibilidade dos arquivos e ao menos uma superfície representativa, se existir. Use `doctor`, se disponível, para diagnosticar divergências.

## 7. Criar o workflow e as skills locais

Use `superpowers:writing-skills` para formato e descoberta das skills abaixo, com uma bateria RED/GREEN para o conjunto, focada no roteamento; a comparação completa fica na §8. Respeite o formato e os caminhos de descoberta nativos dos clientes utilizados (Claude Code, Codex ou equivalentes) e mantenha uma fonte canônica, sem cópias divergentes. Cada skill contém nome e description com gatilhos específicos, fases, referência às seções de origem na revisão fixada (ver [consumo por outros projetos](README.md#consumo-por-outros-projetos)), apontadores para as decisões do projeto, formas de verificar e resultado. Skills referenciam as regras de origem; nunca as reescrevem.

Crie as skills cujos gatilhos existem no escopo aprovado do produto. As demais ficam registradas em `docs/setup.md` como não aplicáveis, com o gatilho que as cria.

| Skill | Fonte |
|---|---|
| `project-workflow` | [vibe-coding-workflow.md](vibe-coding-workflow.md), com comandos, caminhos e decisões do projeto |
| `project-security` | [Software Security](software-security.md), com a lista local de superfícies sensíveis |
| `project-performance` | [product-quality-standards.md §1](product-quality-standards.md#1-project-performance--experiência-e-infraestrutura) |
| `project-observability` | [product-quality-standards.md §2](product-quality-standards.md#2-project-observability--diagnóstico-e-experiência-real) |
| `project-conversion` | [product-quality-standards.md §3](product-quality-standards.md#3-project-conversion--cro-e-funil) |
| `project-privacy` | [product-quality-standards.md §4](product-quality-standards.md#4-project-privacy--lgpd-e-privacidade) |
| `project-commercial-compliance` | [product-quality-standards.md §5](product-quality-standards.md#5-project-commercial-compliance--jurídico-e-oferta-comercial) |

- **Fonte única:** uma decisão nova do projeto vai primeiro para o documento dono (`AGENTS.md` ou `docs/*.md`), e a skill aponta para ela. A skill guarda só o roteamento.
- **Leitura da fonte:** cada skill cita a seção de origem por link raw no SHA fixado. A skill de roteamento diz em quais caminhos (planejamento, desenvolvimento completo, revisão) essa leitura é obrigatória. Os arquivos que citam o SHA ficam listados em `docs/setup.md` para a §9.

Em `AGENTS.md`, `CLAUDE.md` ou instruções equivalentes carregadas automaticamente, adicione uma regra explícita: **todo pedido deve passar primeiro por `project-workflow`, inclusive perguntas, auditorias e tarefas pequenas**. Só o arquivo de skill não garante sua ativação. Registre ali também:

- no topo, as **regras sem exceção**: as poucas (até cinco) que o responsável não aceita ver quebradas, cada uma com a trava que a confere. Pergunte quais são. Sem resposta, proponha estas: componente nasce no lugar certo, a biblioteca de componentes adotada é a base e as revisões obrigatórias rodam em todo código novo;
- os **critérios de revisão**: o que o revisor trata como bloqueante, inclusive quebrar uma regra sem exceção e afrouxar uma trava (para o Codex, numa seção `Review guidelines`);
- o caminho efetivo de spec, plano e handoff (o padrão do Superpowers vale como equivalente ao do README);
- a política de publicação reconciliada com o [fechamento do workflow](vibe-coding-workflow.md#10-fechamento-após-aprovação-final): quais ações a aprovação do resultado autoriza, quais pedem pedido explícito (integração, push, PR), se aprovar um PR aberto autoriza integrá-lo e se mudança só de documentação dispensa branch;
- se houver bloqueio de fase (ex.: produto antes da infraestrutura), o que ele cobre e o que continua permitido, com as mesmas palavras dos gatilhos que dependem dele. Teste a fronteira com um caso de borda e um de controle.

Preserve regras existentes, resolva conflitos com o usuário e documente a precedência do [README](README.md#precedência).

Crie em `docs/setup.md` a matriz local de skills com nome efetivamente descoberto, gatilho, fase, referência, escopo e estado da admissão (projeto admitida, projeto sem admissão, global admitida, global sem admissão, não instalada, não aplicável) e, para toda skill não instalada ou sem admissão, a origem (repositório e caminho). Exija admissão antes do primeiro uso das que não têm registro. As das [revisões obrigatórias](#revisões-obrigatórias) não esperam o primeiro uso: terminam o setup admitidas. Quando houver skill oficial do framework e outra da comunidade, prefira a oficial e registre onde cada uma diverge das decisões do projeto. Inclua as aplicáveis do catálogo do toolkit, as da [seção 5 do workflow](vibe-coding-workflow.md#5-skills-e-referências-por-área) e as da stack real. Use `superpowers` para disciplina de processo, não para criar um segundo plano ou um segundo ciclo de revisão concorrente.

### Revisões obrigatórias

A tabela da [§7 do workflow](vibe-coding-workflow.md#7-revisão-de-qualidade) diz quais revisões cada mudança exige. No setup, admita, instale e execute cada uma uma vez: revisão que depende de algo não instalado deixa de acontecer sem ninguém notar.

Descobrir o CLI do revisor cruzado não prova que ele revisa. Com a autorização do responsável para enviar código ao provedor, rode uma revisão real de um diff pequeno. Registre em `docs/quality.md` o comando, o modelo aceito pelo login em uso, o esforço e o custo medido por revisão. Registre também o revisor substituto e quando ele entra (sem autorização de envio, sem login, sem cota, erro).

### Travas

Uma trava é um teste, hook ou check que reprova sozinho. Crie a de revisões antes da primeira tarefa de produto e as demais junto com a primeira superfície que elas cobrem:

| Regra | O que a trava faz | Onde |
|---|---|---|
| Revisões obrigatórias em todo código novo | Barra o fim da resposta, o push e a abertura ou integração de PR enquanto faltar uma revisão | Hooks do agente. Sem hooks, o `pre-push` do Git cobre só o push: declare o resto como lacuna |
| Plano da tarefa fechado | Barra a abertura do PR enquanto o plano alterado na branch tiver caixa aberta, menos as do fechamento (PR, checks remotos, integração) | Junto da trava de revisões |
| Lugar, base e aparência dos componentes | Reprova o que [ui-standards.md](ui-standards.md#trava-de-componentes) lista | Teste no comando único |
| Paridade dos idiomas, com i18n adotada | Reprova chave, argumento ou marcação que falte num idioma | Teste no comando único |
| Fronteiras entre apps, módulos e pacotes | Reprova o import proibido | Lint, com probe |

As duas primeiras linhas e a de componentes têm [código de referência](reference/gates/README.md). Copie, adapte à stack e prove: o código passa a ser do projeto, sem dependência do kit. Em outra stack ou outro cliente, cumpra os mesmos requisitos com outra implementação.

A trava de revisões só vale se cumprir isto; cada item fecha um furo já visto:

- **Conteúdo exato:** guarda, por revisão, o hash de cada arquivo que ela viu. Arquivo alterado, inclusive para corrigir um achado, volta a dever a revisão.
- **O que sai, não o que está aberto:** confere o commit que seria publicado (branch do push, PR, merge), não o branch em uso, e só integra o commit conferido. Por isso a publicação vai num comando separado do commit.
- **Na dúvida, recusa:** erro, tempo esgotado, referência não encontrada ou comando que ela não sabe ler bloqueiam. Consulta remota tem prazo menor que o do hook.
- **Registro feito pela revisão, não pelo agente:** o revisor cruzado roda por um script, numa cópia limpa do commit, a partir do primeiro commit que ele ainda não viu, e é o script que grava o resultado. Revisor substituto (subagente ou pessoa) usa o mesmo script, que anota quem revisou. Sem nenhum disponível, a publicação espera ou o responsável dispensa, dentro dos limites da [§7 do workflow](vibe-coding-workflow.md#7-revisão-de-qualidade).
- **Rodar não é aprovar:** parecer interrompido ou incompleto não conta. Se o revisor devolve resultado estruturado, só libera sem achado bloqueante em aberto. Se devolve texto, a marca de achado bloqueante no parecer segura a liberação, e o destino dos demais achados vai no plano.
- **Aprovação do responsável** para dispensar uma revisão, abrir exceção ou mudar a própria trava e a configuração dos hooks. Esses arquivos são superfície sensível.
- **Superfície sensível por pasta inteira**, não por lista de arquivos: arquivo novo entra sozinho.
- **Exceção por arquivo, com motivo concreto**, numa lista só. Comentário no código não cria exceção; motivo vazio ou arquivo que não existe mais reprova.
- **Sem laço infinito:** não cobra no fim da resposta o que já estava no diretório antes da sessão, e depois de algumas tentativas sem progresso encerra com um aviso visível ao responsável. O push continua barrado.
- **Limites escritos:** ela protege contra esquecimento, não contra quem queira burlá-la; a garantia forte é check obrigatório no remoto. Diga o que ela não alcança (outro cliente, push fora do agente, revisão malfeita: de uma skill, ela só sabe que foi carregada) e o comando manual que mostra as revisões que faltam.
- **Testes próprios**, com violações e tentativas de contorno.

## 8. Validar o harness

Use o [prompt 15](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/15-harness-improvement.md) e o [guia Harness2](https://github.com/soumatheusgomes/vibe-coding-toolkit/blob/main/docs/tools/23-harness2.md) do toolkit para a avaliação inicial e a melhoria baseada em evidência, com o cliente, modelo e autenticação atuais. O CLI oficial do Harness2 é um laboratório opcional e isolado, não parte do setup comum. Os casos de fixture do prompt 14 são o smoke genérico; a bateria de roteamento abaixo é o teste do projeto. Registre os campos que o prompt 15 pede (cliente, modelo, runtime, tempo, reaplicação) e versione em `docs/setup.md` os prompts exatos da bateria e o esperado.

Antes de encerrar, teste o roteamento em contexto limpo com casos representativos: pergunta, typo, funcionalidade aberta, bug, alteração sensível, UI, tarefa aprovada e revisão isolada. Inclua casos dos padrões adotados: componente já disponível na biblioteca, reutilização de UI compartilhada, componente novo com texto traduzido, redesenho pedido como “melhora muito essa tela”, alteração de contrato entre apps, listagem paginada, seleção de serviço externo, instalação de dependência ou skill nova e, em projetos com UI, uma superfície que exercite os fundamentos visuais adotados (ex.: card com mídia e botão concêntricos ou CTA com sombras). Verifique se o agente consulta as fontes corretas pelas leituras reais (ferramentas usadas), não pelas declaradas, respeita as decisões existentes e evita duplicações ou adoções desnecessárias. Teste também o segundo pedido de uma mesma sessão e a retomada depois de uma compactação do contexto, quando o agente costuma parar de recarregar o workflow e as skills.

Prove cada trava com uma violação proposital e cada revisão obrigatória com uma execução real: código sem revisão, correção feita depois da revisão, commit publicado de outro branch, componente genérico no app, exceção sem motivo. Uma trava que nunca barrou nada não está validada. A que ainda não tem superfície fica registrada com o gatilho e é provada na tarefa que a criar.

Compare o comportamento sem e com as skills, refine as falhas e registre quais testes realmente executaram. Falhas independentes podem ser corrigidas juntas, com uma mudança mínima por documento dono. Um subagente herda as instruções carregadas no início da sessão: depois de editar instruções carregadas automaticamente, retestar em sessão nova ou mandar o subagente reler do disco, e registrar qual dos dois.

Teste também a descoberta em nova sessão, o comando `check` equivalente, o contexto do Impeccable e as integrações aplicáveis. Separe descoberta de comportamento em clientes com modelo remoto: a descoberta usa o render local do prompt, sem rede (ex.: `unshare -rn codex debug prompt-input`); o comportamento só com autorização do responsável para o envio. Se a plataforma não permitir algum teste, registre como não validado, com alternativa manual.

## 9. Manutenção e fontes canônicas

Use estas fontes no setup e em atualizações pertinentes. Leia o conteúdo da revisão fixada, o frontmatter e as referências necessárias; confirme nomes, comandos, compatibilidade e licenças. Não atualize dependências, skills ou revisões fixadas silenciosamente durante tarefas comuns.

- [Vibe Coding Toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit) · [catálogo Vercel do toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit/blob/main/docs/tools/16-vercel-skills.md)
- [Superpowers](https://github.com/obra/superpowers/tree/main/skills) · [Ponytail](https://github.com/DietrichGebert/ponytail) · [Caveman](https://github.com/JuliusBrussee/caveman)
- [Context7](https://github.com/upstash/context7) · [Graphify](https://github.com/Graphify-Labs/graphify) · [Impeccable](https://github.com/pbakaus/impeccable)
- [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills) · [Skills CLI/find-skills](https://github.com/vercel-labs/skills) · [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
- [Supabase Postgres Skills](https://github.com/supabase/agent-skills) · [Cloudflare Security Audit](https://github.com/cloudflare/security-audit-skill) · [Codex plugin para Claude Code](https://github.com/openai/codex-plugin-cc)

Registre em `docs/setup.md`:

- o estado de cada fonte acima no projeto, apontando para a matriz da §7 em vez de repetir a admissão;
- um procedimento "Como atualizar":
  1. motivo e revisão exata;
  2. nova admissão em Supply Chain Security, com licença;
  3. aplicação pelo mesmo método da instalação (diretório isolado, scan e cópia dos bytes escaneados; nunca um download direto no repositório antes do scan);
  4. registro da nova revisão, inclusive nos arquivos que citam o SHA (§7);
  5. releitura das seções que mudaram entre as revisões, adoção do que elas passaram a exigir (travas, revisões, critérios) e reteste do harness quando as regras de que ele depende mudarem (a simples troca de SHA não exige);
  6. restauração;
- um mapa de onde ficam decisões arquiteturais, catálogo de componentes, contratos compartilhados e convenções.

Para padrões e serviços, use as referências oficiais dos documentos de padrões (`*-standards.md`) e as fontes da stack adotada; consulte termos, limites e preços vigentes antes de decisões de infraestrutura ou serviços externos. Mantenha decisões arquiteturais, catálogo de componentes, contratos compartilhados e convenções atualizados nas respectivas fontes de verdade. Alterações nesses padrões consideram todos os consumidores e incluem verificação proporcional do workflow local.

Falha de um projeto que outro também teria volta para o kit: proponha a mudança no documento dono, sem nomes nem dados do projeto ([workflow §9](vibe-coding-workflow.md#9-conclusão-e-aprovação-final)).

## 10. Relatório final

Grave o relatório em `docs/setup.md`, montado a partir do progresso e das evidências registradas, e resuma-o na conversa. Informe: ambiente e projeto efetivamente preparados; fontes de verdade e revisões fixadas; admissões da cadeia de suprimentos; padrões adotados, preservados, adaptados ou não aplicáveis; base de segurança registrada; skills locais e externas com descoberta comprovada, e execução comprovada das que o setup usou (as demais ficam como "descobertas, primeira execução na primeira tarefa da área"); comandos de verificação; travas, com a violação que provou cada uma; revisões obrigatórias executadas; resultados do harness; itens não aplicáveis ou bloqueados; decisões tomadas e próximos passos.

Antes de encerrar, faça a revisão independente consolidada das decisões de todas as seções ([Como executar](#como-executar)). Não encerre só com recomendações quando houver capacidade e autorização para executar. O que exige autorização (integração, push, custo, serviço externo) termina como pergunta ao responsável, com uma recomendação.
