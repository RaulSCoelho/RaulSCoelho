# Padrões de arquitetura de software

Fundação preferencial quando o projeto ainda não possuir decisões equivalentes. Adapte à stack, arquitetura, plataforma e necessidades reais, sem perder os objetivos. Padrões de interface estão em [ui-standards.md](ui-standards.md); controles de segurança, em [Software Security](software-security.md).

## Invariantes

- Preserve padrões existentes comprovados e decisões arquiteturais aprovadas. Substituí-los exige evidência de problema concreto, impacto, proposta e aprovação.
- Toda nova consulta de coleção dinâmica pagina na origem.
- Contratos compartilhados têm fonte única de verdade. Compartilhar tipos não substitui validação, autenticação e autorização no servidor.
- Não introduza dependências, serviços, packages, monorepos ou funcionalidades apenas para cumprir estes padrões.
- Não habilite cobrança, crie recursos externos, publique serviços ou realize migrações sem autorização.

## Adoção e verificação

- Quando não houver definição, adote os padrões aplicáveis deste documento e de [ui-standards.md](ui-standards.md) como primeira opção.
- Diferencie um padrão arquitetural estabelecido de uma implementação isolada, duplicada ou inconsistente encontrada no código.

Para cada padrão aplicável:

1. Identifique a decisão atual do projeto, sua fonte de verdade e as evidências no código.
2. Classifique como adotado, equivalente existente, pendente de definição, inconsistente ou não aplicável.
3. Resolva lacunas conforme os padrões preferenciais, respeitando aprovações e escopo.
4. Registre decisão, responsabilidades, convenções, exceções e forma de verificar em `docs/architecture.md`.
5. Faça a `project-workflow` referenciar as regras pertinentes no planejamento, na implementação e na revisão.
6. Inclua verificações proporcionais em testes, lint, análise de dependências, revisão de código e CI quando tecnicamente viável e útil.

## Contratos centralizados

Mantenha uma fonte única de verdade para os contratos compartilhados entre aplicações, serviços e packages. Em monorepos, use preferencialmente um package dedicado, como `packages/contracts`, ou a estrutura equivalente já adotada. Em projetos com um único app, centralize os contratos na camada apropriada da própria aplicação.

Centralize, quando aplicável:

- Schemas de validação.
- Tipos e DTOs de entrada e saída.
- Contratos de APIs, eventos, filas e integrações internas.
- Enums, discriminadores e constantes pertencentes ao contrato.
- Estruturas padronizadas de erros. Sem contrato existente, prefira [Problem Details (RFC 9457)](https://www.rfc-editor.org/rfc/rfc9457), com `type`, `title`, `status`, `detail` e um código estável (`code`) para tratamento e tradução; não exponha detalhes internos.
- Contratos de paginação, filtros e ordenação.

Quando a stack permitir, derive tipos estáticos dos schemas de validação ou gere os artefatos de consumo a partir de uma especificação canônica, evitando definições independentes que possam divergir. Em stacks heterogêneas, use OpenAPI, JSON Schema, Protocol Buffers ou equivalente adequado ao protocolo.

Não exponha modelos internos de persistência, campos sensíveis, segredos, dependências exclusivas do servidor ou detalhes de implementação nos contratos públicos. Separe contratos de transporte, modelos de domínio e persistência quando suas responsabilidades forem diferentes.

Alterações de contratos consideram todos os consumidores, compatibilidade, implantação, migração e testes de contrato. Não duplique definições manualmente entre apps.

## Internacionalização e localização

Avalie durante a definição do produto se internacionalização (i18n) e localização (l10n) fazem sentido para o público, mercados, funcionalidades e expansão prevista. Quando aplicáveis, estabeleça a estratégia desde a fundação, evitando substituir textos e convenções espalhados posteriormente. Confirme com o responsável, antes da primeira tela, os idiomas, o idioma padrão e o que é traduzido: telas, e-mails, erros e metadados.

Em monorepos, centralize a infraestrutura compartilhada em um package dedicado, preferencialmente `packages/i18n`, ou estrutura equivalente. Compartilhe:

- Idiomas e locales suportados.
- Idioma padrão, fallback e resolução de locale.
- Convenções de chaves, namespaces e organização de mensagens.
- Traduções e terminologia que dois ou mais apps já usam. Com um só consumidor, o texto fica com ele.
- Pluralização, interpolação e formatação de datas, números e moedas.
- Tipagem, validação e detecção de traduções ausentes, quando suportadas.

Cada domínio ou app mantém as mensagens específicas sob sua responsabilidade, integradas à estratégia central, sem configurações concorrentes ou traduções duplicadas. O package central é infraestrutura, não depósito de textos.

Com i18n adotada, evite textos de interface diretamente nos componentes. Identificadores técnicos (código, rotas, tabelas, variáveis) ficam num idioma só, em inglês por padrão. Não confunda idioma com país, moeda ou fuso horário; mantenha essas decisões independentes quando necessário. Contratos e regras de negócio não dependem de mensagens traduzidas: use códigos e identificadores estáveis para erros e estados, traduzindo a apresentação na camada responsável.

Valide fallback, pluralização, interpolação, textos longos, formatação regional e comportamento em todos os idiomas suportados, com um teste que reprova chave, argumento ou marcação ausente em algum deles. Não introduza idiomas, bibliotecas ou infraestrutura de tradução sem necessidade real.

## Paginação obrigatória no servidor

Toda nova consulta de coleção ou listagem de registros provenientes de servidor, banco de dados ou integração externa usa paginação efetiva na origem, independentemente do volume atual. Baixo volume inicial não justifica coleções ilimitadas. A regra inclui tabelas, grids, buscas, catálogos, históricos, logs, seletores dinâmicos, autocompletes, feeds e demais coleções que possam crescer.

**Requisitos:**

- Pagine no banco de dados ou na fonte responsável, não apenas na interface ou após carregar a coleção em memória.
- Defina tamanho de página padrão e limite máximo imposto pelo servidor, adequados ao caso de uso.
- Valide parâmetros de paginação, filtros e ordenação no servidor.
- Aplique autorização, isolamento entre tenants e filtros antes da paginação e da contagem.
- Use ordenação determinística, com critério único de desempate quando necessário.
- Retorne apenas os campos necessários; evite N+1, carregamentos excessivos e operações redundantes.
- Avalie índices, planos de execução e custo das consultas de dados e de contagem conforme volume e padrão de acesso.
- Faça a interface consumir a paginação real do servidor (páginas, carregamento incremental, infinite scroll ou equivalente).
- Trate carregamento, ausência de resultados, erros, alterações de filtros, páginas inválidas e mudanças na coleção durante a navegação.
- Não use limites arbitrariamente altos, loops automáticos ou opções de retornar todos os registros para contornar a paginação.

Coleções estáticas ou limitadas por uma invariante do domínio, como enums e conjuntos fixos de configuração, podem dispensar paginação mediante justificativa.

Exportações, processamento em lote, sincronizações e operações que percorrem toda a coleção usam paginação interna, cursores, streaming, batches ou equivalente com consumo controlado de recursos.

Em projetos existentes, preserve contratos já publicados. Identifique listagens não paginadas como risco técnico e proponha adequação, sem introduzir incompatibilidades ou refatorações não aprovadas.

### Contrato de paginação padronizado

Centralize o contrato de paginação junto aos demais contratos compartilhados. Nenhum endpoint ou app inventa sua própria estrutura. Sem contrato existente, adote paginação baseada em páginas:

**Requisição:**

- `page`: página solicitada, iniciando em 1.
- `pageSize`: quantidade máxima de registros solicitada por página.
- Busca, filtros e ordenação conforme o contrato específico do recurso.

**Resposta:**

- `data`: registros da página atual.
- `pagination`:
  - `page`: página solicitada.
  - `pageSize`: tamanho efetivo da página.
  - `count`: total de registros que atendem aos filtros e à autorização aplicados, independentemente da página.
  - `totalPages`: total de páginas para o tamanho utilizado.
  - `nextPage`: próxima página disponível ou `null`.
  - `previousPage`: página anterior disponível ou `null`.
  - `hasNextPage`: existência de próxima página.
  - `hasPreviousPage`: existência de página anterior.

A quantidade de registros da página atual é o tamanho de `data`, não `count`.

Defina centralmente o significado de cada campo, valores padrão, limites, validações, semântica de erros e comportamento para coleções vazias e páginas fora do intervalo. `totalPages` é o arredondamento para cima de `count / pageSize`, e zero quando não houver registros. Em coleção vazia, a primeira página retorna `data` vazio, `count` e `totalPages` iguais a zero, páginas adjacentes nulas e indicadores de navegação falsos. Não altere silenciosamente a página solicitada.

Derive os metadados de uma implementação canônica. Centralize schemas, tipos e funções compartilháveis; mantenha a execução das consultas na camada responsável pelos dados.

Para coleções muito grandes, feeds de alta frequência, navegação sequencial ou fontes que fornecem cursores, considere paginação por cursor/keyset quando tecnicamente superior, com contrato alternativo centralizado e explicitamente distinguível do baseado em páginas. Não invente `count`, `totalPages` ou números de página quando a fonte ou a estratégia não os fornecer; justifique metadados alternativos e aprove mudanças materiais de contrato.

Teste o contrato e sua aplicação nos endpoints: primeira e última página, coleção vazia, filtros, limites, ordenação, autorização, registros com valores de ordenação iguais e páginas inexistentes.

## Robustez do servidor

- **Uma requisição não derruba o processo.** Teste a aplicação montada como em produção com cabeçalho, método e corpo inválidos e com o banco fora do ar: a resposta é um erro sem detalhes internos, e o processo continua vivo. Inclua as rotas que uma biblioteca atende fora do tratamento de erros do framework.
- **Conexão com o banco:** pool limitado, prazo de conexão e de consulta, tratamento de erro de conexão ociosa e encerramento no desligamento, desde a primeira tarefa que usa o banco.
- **Verificação de saúde** do processo não depende do banco; a de prontidão, quando existir, é outra.
- **Cabeçalhos, limites e proxies** se testam na resposta da aplicação real. O harness de teste do framework pode registrar plugins em outra ordem e esconder a falta deles.

## Tecnologias e serviços preferenciais

Quando houver necessidade real e o projeto não possuir solução definida, considere como primeira opção:

| Necessidade | Solução preferencial | Aplicação |
|---|---|---|
| Componentes de interface web | [shadcn/ui](https://ui.shadcn.com/) | Ver [ui-standards.md](ui-standards.md). |
| Object storage | [Cloudflare R2](https://developers.cloudflare.com/r2/) | Arquivos, imagens, documentos, anexos, uploads e demais objetos persistentes. |
| Proteção contra bots e abuso automatizado | [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) | Formulários, autenticação, recuperação, cadastros e demais superfícies conforme risco. |
| Conectividade segura com serviços de origem | [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/) | Disponibilizar serviços locais ou privados por túneis gerenciados, com controle de acesso. |
| Hospedagem web pessoal e não comercial | [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Projetos elegíveis e compatíveis com as condições e limites vigentes. |
| Hospedagem web, APIs e workloads compatíveis quando Vercel Hobby não for adequado | [Cloudflare Workers](https://developers.cloudflare.com/workers/) | Conforme runtime, framework, integrações, requisitos e economia operacional. |
| CI/CD e automações de repositório GitHub | [GitHub Actions](https://docs.github.com/en/actions) | Checks, testes, lint, tipos, build, automações e deploy autorizado. |
| Autenticação | [Better Auth](https://better-auth.com/) | Identidade, sessões, autenticação, recuperação e mecanismos adicionais. |
| E-mails transacionais | [Resend](https://resend.com/docs) | Verificação, recuperação de acesso, notificações e demais e-mails transacionais. |
| Templates de e-mail | [React Email](https://react.email/) | Templates reutilizáveis e compatíveis com clientes de e-mail, integrados ao Resend ou provedor adotado. |

São preferências de seleção, não dependências obrigatórias. Não instale ou configure serviços preventivamente; adote cada um quando houver necessidade aprovada. Quando houver escolha diferente comprovadamente superior ou já estabelecida, preserve-a ou proponha-a com justificativa baseada em evidências.

Antes da adoção, consulte a documentação oficial vigente e avalie compatibilidade com a stack, requisitos funcionais, segurança, privacidade, limites, termos de uso, custos atuais e projetados, portabilidade e complexidade operacional. Não presuma que um plano gratuito seja adequado a produção, uso comercial, requisitos de disponibilidade ou crescimento.

Requisitos específicos (complementam a [seção 5 de Software Security](software-security.md#5-infraestrutura-e-cicd)):

- **Cloudflare R2:** armazenamento privado por padrão para objetos sensíveis. Valide autorização, isolamento, tamanho, conteúdo, acesso, URLs assinadas, expiração e retenção. Não exponha buckets, credenciais ou objetos privados implicitamente.
- **Cloudflare Turnstile:** valide os tokens no servidor conforme a documentação oficial. CAPTCHA não substitui rate limiting, autenticação, autorização ou demais controles contra abuso.
- **Cloudflare Tunnel:** somente com necessidade arquitetural real. Restrinja serviços expostos, proteja origens e interfaces administrativas e aplique autenticação e autorização. Não use túneis para contornar limitações de segurança ou permissões.
- **Vercel e Cloudflare Workers:** confirme elegibilidade comercial e técnica antes de recomendar ou configurar. Vercel Hobby destina-se a uso pessoal e não comercial, conforme termos vigentes. Para projetos inelegíveis ou incompatíveis, avalie Cloudflare Workers primeiro, sem presumir equivalência de runtimes, frameworks, APIs, processamento, conexões, armazenamento ou limites. Se nenhuma opção atender, proponha a mais apropriada.
- **GitHub Actions:** permissões mínimas, segredos protegidos, código não confiável tratado como tal, checks obrigatórios conforme a política do repositório e sem execuções redundantes. Separe validação de publicação; configure deploy somente quando autorizado. Fixe actions de terceiros conforme [Supply Chain Security](supply-chain-security.md).
  - **O que roda:** o comando único, a busca de segredos em todo o histórico (o checkout padrão traz só o último commit; peça o histórico completo), a auditoria de dependências e os testes no navegador.
  - **Antes de desenhar o workflow:** confira a cota de minutos do plano e se ele aplica proteção de branch. Se não aplicar, registre que a CI avisa e não impede. Estime o consumo mensal, com a premissa declarada, e corrija com o tempo medido da primeira execução e de cada mudança de configuração.
  - **Economia sem perder cobertura:** com cota curta, rode um navegador na CI e os demais num comando local, obrigatório ao mudar telas. Em mudança só de documentação, rode só a busca de segredos. Não repita no merge o que o PR já aprovou com os mesmos arquivos. Com check obrigatório, dispense etapas dentro do job em vez de filtrar o workflow por caminho, porque um check filtrado fica pendente e trava o merge. Cancele a execução antiga do PR e limite o tempo de cada job.
- **Better Auth:** use os mecanismos oficiais compatíveis com os requisitos, sem reimplementar autenticação, sessões, recuperação de acesso ou MFA sem necessidade comprovada. Configure e valide os controles da [seção 3.2 de Software Security](software-security.md#32-autenticação-sessões-e-recuperação); adotar a biblioteca não comprova segurança.
- **Resend e React Email:** centralize templates e convenções de envio quando houver múltiplos consumidores. Separe renderização de templates do serviço de envio; valide conteúdo, destinatários, entregabilidade, autenticação de domínio, falhas, retries e idempotência. Segredos e envio ficam exclusivamente nas fronteiras confiáveis.
