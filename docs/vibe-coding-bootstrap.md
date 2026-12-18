# Setup de desenvolvimento assistido por IA

Use este documento como instrução de configuração, não como simples referência. Prepare o ambiente e o projeto, crie as skills locais e prove que o workflow funciona. Adapte-se ao produto, à stack, ao agente e ao risco real.

**Links relativos** deste kit apontam para a pasta de origem do documento lido, nunca para o projeto em configuração. Se este arquivo foi lido de `https://raw.githubusercontent.com/RaulSCoelho/RaulSCoelho/main/docs/vibe-coding-bootstrap.md`, `README.md` significa `https://raw.githubusercontent.com/RaulSCoelho/RaulSCoelho/main/docs/README.md` (ou a mesma pasta na revisão fixada).

Antes de começar, leia o [README](README.md) do kit: mapa de documentos, precedência, convenções e caminhos padrão dos artefatos. Os [princípios permanentes do workflow](vibe-coding-workflow.md#1-princípios-permanentes) valem durante todo o setup.

## Invariantes do setup

- Não implemente funcionalidades do produto como efeito colateral do setup.
- Nada é instalado, atualizado ou executado antes da admissão em [Supply Chain Security](supply-chain-security.md), inclusive as ferramentas, skills e prompts remotos citados aqui.
- Reutilize o que já estiver comprovadamente configurado. Não reinstale por rotina, não sobrescreva personalizações nem crie documentos concorrentes.
- Setup não autoriza publicação, push, deploy, cobrança, proxies, recursos externos ou envio de código privado a terceiros.
- Não declare pronto o que não foi executado: registre como não validado, com alternativa manual.
- Solicite intervenção apenas para autenticação, permissões, custos ou impedimentos reais.

Execute as etapas na ordem. Registre em `docs/setup.md` decisões, fontes e revisões, versões, escopos, comandos executados, evidências, limitações e como atualizar e restaurar.

## 1. Conhecer o responsável

Descubra o nível técnico pela conversa e pelo contexto já disponível. Se não estiver claro, pergunte de forma breve, sem questionário. Adapte a comunicação:

- Sem experiência técnica: linguagem simples, explicação suficiente para decidir e exemplos concretos; explique termos inevitáveis.
- Conhecimento básico: introduza termos técnicos com contexto e exemplos quando úteis.
- Experiente: terminologia precisa, foco em decisões, riscos, trade-offs e evidências.

Em todos os casos, seja objetivo e não esconda riscos. Registre apenas a preferência de comunicação e o nível informado ou inferido (ajustável) no contexto persistente do agente, sem expor dados pessoais no repositório. Reutilize nas próximas sessões e confirme novamente só quando necessário.

## 2. Fixar fontes e proteger a cadeia de suprimentos

1. Resolva a revisão exata (commit SHA ou tag resolvida) de cada fonte remota que o setup usará — Vibe Coding Toolkit, este repositório, skills e plugins — e use a mesma revisão durante toda a sessão. Os links deste documento apontam para `main` apenas para descoberta.
2. Execute a [seção 2 de Supply Chain Security](supply-chain-security.md#2-preparação-e-configuração-inicial): inventário, raiz de confiança, proteção de dependências e, quando houver uso de skills, scanner e skill de inspeção.
3. Admita cada ferramenta, skill, plugin, MCP server e prompt remoto deste documento conforme as seções 3–5 de Supply Chain Security antes de instalá-lo ou segui-lo. Reutilize admissões válidas.

## 3. Preparar a máquina

Leia e siga integralmente o [guia de ambiente do Vibe Coding Toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit/blob/main/docs/03-environment-setup.md), incluindo o bloco **Prompt** de [10-development-environment-setup.md](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/10-development-environment-setup.md) e suas referências, na revisão fixada. Confirme o ambiente-alvo (host, WSL, container ou remoto), inventarie, faça backups, configure, atualize e valide os componentes exigidos pelo guia. Preserve projetos, sessões e dados. Salve manifesto, relatório e backups fora dos projetos. Teste as integrações em nova sessão quando necessário.

## 4. Preparar o projeto

Inspecione a raiz, Git, arquivos existentes, stack, instruções e estado do produto antes de classificar.

- **Novo projeto:** leia e execute o bloco **Prompt** de [11-next-project-bootstrap.md](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/11-next-project-bootstrap.md), informando nome, problema, público, fluxos e restrições. Next.js é o padrão desse guia para novos projetos web compatíveis, não requisito universal. Se outra stack for adequada ou já decidida, adapte a fundação preservando os objetivos de qualidade e registre a justificativa; aprove mudanças relevantes antes de executar.
- **Projeto existente:** leia e execute o bloco **Prompt** integral de [12-existing-project-setup.md](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/12-existing-project-setup.md), começando pelo brainstorming. Preserve produto, stack, dados e contratos; não regenere a aplicação. Aprove o plano de adoção conforme o guia.

Leia as referências exigidas pelo toolkit e cubra seu [catálogo de ferramentas](https://github.com/soumatheusgomes/vibe-coding-toolkit/tree/main/docs/tools). Configure documentação responsável, comandos reproduzíveis, testes, lint, tipos quando aplicáveis, build, revisão, contexto sob demanda e avaliação do harness. Não migre stack nem introduza ORM, banco ou serviço só para cumprir um template. Graphify deve excluir segredos, dependências e arquivos gerados; mantenha o grafo local e atualize sob demanda, sem hooks automáticos. RTK não pode ocultar falhas: consulte a saída integral quando necessário.

Avalie e estabeleça os padrões de [architecture-standards.md](architecture-standards.md) e [ui-standards.md](ui-standards.md) pelo [procedimento de adoção](architecture-standards.md#adoção-e-verificação), conforme as decisões, necessidades e restrições reais do projeto. Registre o resultado em `docs/architecture.md`.

## 5. Estabelecer a base de segurança

Aplique proporcionalmente as seções [2](software-security.md#2-segurança-desde-o-planejamento) e [6.1](software-security.md#61-verificações-automatizadas) de Software Security: ativos, atores, fronteiras de confiança, ameaças, controles e verificações automatizadas reutilizando ferramentas existentes. Registre em `docs/security.md` a lista local de superfícies sensíveis (base: seção 1 de Software Security), ameaças, controles e pendências. Não dispare auditoria integral no setup.

## 6. Configurar Impeccable e identidade visual

Para projetos com interface, instale ou reutilize a versão compatível de [Impeccable](https://github.com/pbakaus/impeccable), leia sua skill e execute o carregador `impeccable context` conforme o cliente, na raiz apropriada, uma vez por sessão de design. Resolva as fontes de verdade de produto e design antes de criar arquivos. Em projetos sem UI, registre não aplicável.

1. Use `impeccable init` (ou o alias `teach`, se suportado) para completar o `PRODUCT.md` existente, reconciliando-o com este setup. Confirme público, finalidade, plataforma, registro visual/voz e restrições; não reabra fatos confirmados nem gere documento concorrente.
2. Inspecione interfaces reais, temas, componentes, tokens, imagens, ilustrações, ícones, fontes, espaçamentos, responsividade, estados e acessibilidade. Se houver identidade estabelecida, use `impeccable document` para registrar ou atualizar `DESIGN.md` e os artefatos exigidos pela versão, sem sobrescrever decisões aprovadas. Separe evidências do que ainda é proposta.
3. Se não houver identidade, proponha uma direção visual coerente com o produto, com referências, paleta, tipografia, iconografia e exemplos. Use `shape` para descoberta de UX e o fluxo de criação de novas superfícies da versão instalada (new-work/world quando aplicável). Aprove a direção antes de aplicá-la e documente o resultado quando houver identidade definida. Não invente tokens como se já existissem.
4. Reconcilie a identidade visual com a biblioteca de componentes, os tokens, temas e a arquitetura de UI de [ui-standards.md](ui-standards.md). Defina quais [fundamentos visuais](ui-standards.md#fundamentos-visuais) são adotados e registre-os em `DESIGN.md`. Uma nova direção visual não autoriza substituir componentes existentes ou reconstruir o design system.
5. Valide a descoberta do contexto, a compatibilidade dos arquivos e ao menos uma superfície representativa, se existir. Use `doctor`, se disponível, para diagnosticar divergências.

## 7. Criar o workflow e as skills locais

Use `superpowers:writing-skills` para criar as skills abaixo. Respeite o formato e os caminhos de descoberta nativos dos clientes utilizados (Claude Code, Codex ou equivalentes) e mantenha uma fonte canônica, sem cópias divergentes. Cada skill contém nome e description com gatilhos específicos, fases, referência às seções de origem na revisão fixada (ver [consumo por outros projetos](README.md#consumo-por-outros-projetos)), decisões e exceções do projeto, formas de verificar e resultado. Skills referenciam as regras de origem; nunca as reescrevem.

| Skill | Fonte |
|---|---|
| `project-workflow` | [vibe-coding-workflow.md](vibe-coding-workflow.md), com comandos, caminhos e decisões do projeto |
| `project-security` | [Software Security](software-security.md), com a lista local de superfícies sensíveis |
| `project-performance` | [product-quality-standards.md §1](product-quality-standards.md#1-project-performance--experiência-e-infraestrutura) |
| `project-observability` | [product-quality-standards.md §2](product-quality-standards.md#2-project-observability--diagnóstico-e-experiência-real) |
| `project-conversion` | [product-quality-standards.md §3](product-quality-standards.md#3-project-conversion--cro-e-funil) |
| `project-privacy` | [product-quality-standards.md §4](product-quality-standards.md#4-project-privacy--lgpd-e-privacidade) |
| `project-commercial-compliance` | [product-quality-standards.md §5](product-quality-standards.md#5-project-commercial-compliance--jurídico-e-oferta-comercial) |

Em `AGENTS.md`, `CLAUDE.md` ou instruções equivalentes carregadas automaticamente, adicione uma regra explícita: **todo pedido deve passar primeiro por `project-workflow`, inclusive perguntas, auditorias e tarefas pequenas**. Só o arquivo de skill não garante sua ativação. Preserve regras existentes, resolva conflitos com o usuário e documente a precedência do [README](README.md#precedência).

Crie em `docs/setup.md` a matriz local de skills com nome efetivamente descoberto, gatilho, fase e referência. Inclua as aplicáveis do catálogo do toolkit, as da [seção 5 do workflow](vibe-coding-workflow.md#5-skills-e-referências-por-área) e as da stack real. Use `superpowers` para disciplina de processo, não para criar um segundo plano ou um segundo ciclo de revisão concorrente.

## 8. Validar o harness

Use o [prompt 15](https://raw.githubusercontent.com/soumatheusgomes/vibe-coding-toolkit/main/docs/prompts/15-harness-improvement.md) e o [guia Harness2](https://github.com/soumatheusgomes/vibe-coding-toolkit/blob/main/docs/tools/23-harness2.md) do toolkit para a avaliação inicial e a melhoria baseada em evidência, com o cliente, modelo e autenticação atuais. O CLI oficial do Harness2 é um laboratório opcional e isolado, não parte do setup comum.

Antes de encerrar, teste o roteamento em contexto limpo com casos representativos: pergunta, typo, funcionalidade aberta, bug, alteração sensível, UI, tarefa aprovada e revisão isolada. Inclua casos dos padrões adotados: componente já disponível na biblioteca, reutilização de UI compartilhada, alteração de contrato entre apps, listagem paginada, seleção de serviço externo, instalação de dependência ou skill nova e, em projetos com UI, uma superfície que exercite os fundamentos visuais adotados (ex.: card com mídia e botão concêntricos ou CTA com sombras). Verifique se o agente consulta as fontes corretas, respeita as decisões existentes e evita duplicações ou adoções desnecessárias.

Compare o comportamento sem e com as skills, refine as falhas e registre quais testes realmente executaram. Teste também a descoberta em nova sessão, o comando `check` equivalente, o contexto do Impeccable e as integrações aplicáveis. Se a plataforma não permitir algum teste, registre como não validado, com alternativa manual.

## 9. Manutenção e fontes canônicas

Use estas fontes no setup e em atualizações pertinentes. Leia o conteúdo da revisão fixada, o frontmatter e as referências necessárias; confirme nomes, comandos, compatibilidade e licenças. Não atualize dependências, skills ou revisões fixadas silenciosamente durante tarefas comuns. Ao atualizar uma revisão, refaça a admissão em Supply Chain Security, registre a nova revisão e teste o harness novamente quando suas regras mudarem.

- [Vibe Coding Toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit) · [catálogo Vercel do toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit/blob/main/docs/tools/16-vercel-skills.md)
- [Superpowers](https://github.com/obra/superpowers/tree/main/skills) · [Ponytail](https://github.com/DietrichGebert/ponytail) · [Caveman](https://github.com/JuliusBrussee/caveman)
- [Context7](https://github.com/upstash/context7) · [Graphify](https://github.com/Graphify-Labs/graphify) · [Impeccable](https://github.com/pbakaus/impeccable)
- [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills) · [Skills CLI/find-skills](https://github.com/vercel-labs/skills) · [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
- [Supabase Postgres Skills](https://github.com/supabase/agent-skills) · [Cloudflare Security Audit](https://github.com/cloudflare/security-audit-skill) · [Codex plugin para Claude Code](https://github.com/openai/codex-plugin-cc)

Para padrões e serviços, use as referências oficiais dos documentos de padrões (`*-standards.md`) e as fontes da stack adotada; consulte termos, limites e preços vigentes antes de decisões de infraestrutura ou serviços externos. Mantenha decisões arquiteturais, catálogo de componentes, contratos compartilhados e convenções atualizados nas respectivas fontes de verdade. Alterações nesses padrões consideram todos os consumidores e incluem verificação proporcional do workflow local.

## 10. Relatório final

Ao terminar, informe: ambiente e projeto efetivamente preparados; fontes de verdade e revisões fixadas; admissões da cadeia de suprimentos; padrões adotados, preservados, adaptados ou não aplicáveis; base de segurança registrada; skills locais e externas com descoberta e execução comprovadas; comandos de verificação; resultados do harness; itens não aplicáveis ou bloqueados; decisões tomadas e próximos passos. Não encerre só com recomendações quando houver capacidade e autorização para executar.
