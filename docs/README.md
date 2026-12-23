# Documentação

Índice de `docs/`. A maior parte destes documentos forma o **kit de desenvolvimento assistido por IA** (vibe coding): instruções que agentes seguem para configurar e desenvolver projetos em outros repositórios. [packages.md](packages.md) é exclusivo deste repositório.

## Kit de desenvolvimento assistido por IA

Este README é o ponto de entrada e o contrato comum do kit. Leia-o primeiro e carregue os demais documentos somente quando seus gatilhos ocorrerem; dentro de cada documento, carregue apenas as seções pertinentes à tarefa.

### Mapa de carregamento

| Documento | Quando carregar | Função |
|---|---|---|
| [vibe-coding-bootstrap.md](vibe-coding-bootstrap.md) | Setup inicial ou atualização de setup de máquina/projeto | Procedimento de setup: prepara ambiente e projeto, cria skills locais e valida o harness |
| [vibe-coding-workflow.md](vibe-coding-workflow.md) | Todo pedido, por meio da skill `project-workflow` | Princípios, roteamento, planejamento, desenvolvimento, revisão e fechamento |
| [architecture-standards.md](architecture-standards.md) | Contratos, APIs, listagens, internacionalização, escolha de serviços, estrutura de packages | Padrões arquiteturais preferenciais |
| [ui-standards.md](ui-standards.md) | Componentes, telas, design system e identidade visual | Reutilização de componentes, organização de UI, acessibilidade e fundamentos visuais |
| [product-quality-standards.md](product-quality-standards.md) | Performance, observabilidade, conversão, privacidade e conformidade comercial | Fonte das skills `project-performance`, `project-observability`, `project-conversion`, `project-privacy` e `project-commercial-compliance` |
| [software-security.md](software-security.md) | Superfícies sensíveis, revisões de segurança, lançamentos e incidentes | Política de segurança de software; fonte da skill `project-security` |
| [video-production.md](video-production.md) | Criar, editar, refazer ou revisar vídeo, motion graphic, Reel ou vídeo de lançamento | Papel e combinação das skills de vídeo, protocolo de produção, gates de qualidade e comandos |
| [supply-chain-security.md](supply-chain-security.md) | Instalar, atualizar ou executar pela primeira vez dependências, ferramentas, skills, plugins, MCP servers ou instruções remotas | Admissão e proteção da cadeia de suprimentos |
| [reference/gates/](reference/gates/README.md) | Criar ou mudar as travas de revisões ou de componentes | Código de referência das travas, para copiar e adaptar |

Os documentos de segurança são autossuficientes: podem ser usados diretamente por qualquer projeto, sem este índice.

### Precedência

1. Instruções superiores: sistema, harness e pedidos explícitos do usuário na sessão.
2. Autorizações explícitas de escopo, custo, publicação e produção.
3. Política do projeto: decisões aprovadas e registradas, e os bloqueios dos documentos de segurança. Exceções seguem o processo formal do documento correspondente.
4. Critérios aprovados da tarefa.
5. Padrões preferenciais destes documentos, quando o projeto não tiver decisão equivalente.
6. Skills específicas, como orientação de implementação.

Em conflito real entre níveis, preserve o superior, registre o conflito e consulte o responsável.

### Convenções comuns

- **Estrutura dos documentos:** invariantes (inegociáveis sem exceção aprovada), padrões preferenciais (valem quando o projeto não decidiu outra coisa) e procedimentos.
- **Escopo implícito:** cada regra vale quando sua superfície existe no escopo da tarefa. Não instale, crie ou adote nada apenas para cumprir um documento.
- **Resultado de verificação:** **verificado / falhou / não aplicável (motivo) / não verificado (limitação)**. Não invente evidência nem declare executado o que não foi.
- **Autorização:** push, publicação, deploy, alterações de produção, cobrança, novos custos, proxies, ampliação de permissões e envio de código privado a terceiros nunca são implícitos.
- **Links relativos:** apontam para a pasta de origem do documento lido (a URL ou revisão de onde veio), nunca para arquivos homônimos do projeto em configuração.
- **Fonte única:** cada regra tem um único documento dono. Referencie a seção; não copie nem reescreva regras em skills, instruções ou documentos locais.

### Mapa de artefatos do projeto

Use os caminhos equivalentes já existentes no projeto. Sem equivalente, use os caminhos abaixo e crie cada artefato somente quando houver conteúdo real.

| Artefato | Caminho padrão | Conteúdo |
|---|---|---|
| Instruções carregadas automaticamente | `AGENTS.md`, `CLAUDE.md` ou equivalente do cliente | Regras sem exceção, critérios de revisão, regra de roteamento por `project-workflow`, precedência, política de publicação, gatilhos pendentes e comandos principais |
| Produto | `PRODUCT.md` | Público, finalidade, plataforma, registro visual/voz e restrições |
| Design | `DESIGN.md` | Identidade visual, tokens, fundamentos visuais adotados e exceções |
| Interação | `docs/design.md` | Interação, acessibilidade e processo de design; sem repetir o `DESIGN.md` |
| Setup do projeto | `docs/setup.md` | Fontes e revisões fixadas, versões, comandos, evidências, limitações, restauração, matriz local de skills, resultados do harness, progresso e handoff do setup, procedimento de atualização e relatório final |
| Preparação | `docs/onboarding.md` | Preparo de cada máquina nova, com o comando que confere cada item: runtime, firewall, contas, revisor cruzado, hooks, banco local |
| Qualidade | `docs/quality.md` | Comandos e o que cada um prova, estratégia de testes, revisões obrigatórias, travas com seus limites, CI e cota |
| Arquitetura | `docs/architecture.md` | Padrões adotados, equivalentes, pendentes e não aplicáveis; exceções; serviços adotados; contratos |
| Segurança | `docs/security.md` | Lista local de superfícies sensíveis, modelo de ameaças, controles, riscos residuais e exceções |
| Privacidade | `docs/privacy.md` | Mapa de dados, finalidades, bases legais, retenção, operadores e transferências |
| Comercial | `docs/commercial.md` | Planos, preços, condições comerciais e decisões de monetização |
| Plano de tarefa | `docs/plans/AAAA-MM-DD-<slug>.md` ou o padrão do Superpowers (`docs/superpowers/plans/`, specs em `docs/superpowers/specs/`); o caminho efetivo fica no `AGENTS.md` | Especificação, decisões, tarefas com **Pronto quando**, notas, evidências, aprovação, PR e hash integrado |
| Manifesto de ambiente | Fora dos projetos, no local definido pelo guia de ambiente | Inventário da máquina, versões, backups e admissões da cadeia de suprimentos |
| Relatórios de auditoria | Fora do repositório, privados | Relatórios completos; o repositório recebe somente resumo sanitizado |
| Preferência de comunicação | Contexto persistente do agente, fora do repositório | Nível técnico e preferência de comunicação do responsável |

### Consumo por outros projetos

Projetos em outros repositórios consomem o kit de três formas:

- **Referência fixada:** URL com commit SHA, por exemplo `https://raw.githubusercontent.com/RaulSCoelho/RaulSCoelho/<sha>/docs/vibe-coding-workflow.md`. Nunca use `main` em referência permanente.
- **Cópia literal:** arquivo copiado sem alterações, com URL de origem e SHA registrados em `docs/setup.md`. Nunca edite a cópia; decisões do projeto vão para os artefatos do projeto.
- **Código de referência** (`reference/`): ponto de partida copiado e adaptado. Depois da cópia, o código é do projeto. Registre em `docs/setup.md` a URL e o SHA de onde partiu; uma versão nova do kit não obriga a atualizar.

Skills locais contêm gatilhos, referência às seções de origem e apontadores para as decisões do projeto, registradas nos documentos donos. Atualize a revisão fixada deliberadamente, conforme a seção de manutenção do [bootstrap](vibe-coding-bootstrap.md#9-manutenção-e-fontes-canônicas), e teste o harness novamente quando as regras de que ele depende mudarem.

## Este repositório

- [packages.md](packages.md) — desenvolvimento, versionamento e publicação dos packages `@raulscoelho` deste monorepo.
