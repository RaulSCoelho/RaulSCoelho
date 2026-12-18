# Padrões de qualidade de produto

Fonte das skills locais `project-performance`, `project-observability`, `project-conversion`, `project-privacy` e `project-commercial-compliance`. Segurança está em [Software Security](software-security.md), fonte da `project-security`.

Cada skill local é uma instrução acionável, carregada pelos seus gatilhos, não um checklist global carregado a cada pedido. Ela contém gatilhos, fases, referência à seção correspondente deste documento, decisões e exceções do projeto, formas de verificar e resultado no formato **verificado / falhou / não aplicável (motivo) / não verificado (limitação)**. Não invente evidência e não duplique skills upstream: referencie-as.

Os números são padrões do projeto, não garantias universais nem prescrições legais. Ajuste as regras ao risco e à stack, documentando exceções materiais justificadas e aprovadas.

## 1. `project-performance` — experiência e infraestrutura

**Gatilhos:** integrações, IA, interações, tráfego, arquivos estáticos, deploy/escala, lentidão, consultas, listagens e processamento de coleções. **Fases:** planejamento, desenvolvimento e validação. Defina objetivos mensuráveis quando possível.

- Timeouts explícitos e adequados para chamadas externas; cancelamento, retries limitados com backoff quando seguros e idempotência onde necessária.
- Streaming progressivo de IA quando melhora a experiência e o contrato permite; trate cancelamento, erros parciais, segurança do conteúdo e backpressure.
- Optimistic UI apenas em operações reversíveis e compatíveis, com reconciliação, rollback e erros claros; não finja sucesso em pagamento, autorização ou operação irreversível.
- CDN para estáticos e Brotli/Gzip quando não geridos pela plataforma; verifique cache, conteúdo sensível, headers e compressão real. Balanceamento quando a escala justificar múltiplas instâncias, com saúde, sessões/estado e limites coerentes.
- Paginação conforme [architecture-standards.md](architecture-standards.md#paginação-obrigatória-no-servidor). Não carregue coleções dinâmicas ilimitadas em memória para paginar depois. Avalie consultas, contagens, índices, payloads, ordenação determinística e comportamento com volumes representativos de crescimento.
- Consultas e processamento: evite N+1, relações e campos desnecessários, processamento redundante e consumo ilimitado de recursos. Use batches, cursores ou streaming quando adequados.
- Infraestrutura: avalie limites de runtime, memória, CPU, concorrência, duração de execução, conexões, armazenamento, requisições e custos dos serviços adotados. Não presuma que a plataforma escala automaticamente todos os componentes.

Meça antes de adicionar infraestrutura, cache ou abstração. Confirme a responsabilidade da plataforma para não duplicar serviços. Verifique latência, payloads, falhas, carga ou métricas representativas conforme o impacto. Ausência de lentidão em desenvolvimento não comprova comportamento adequado com crescimento de dados: aplique desde o início os mecanismos preventivos de baixo custo definidos na arquitetura, sem infraestrutura especulativa.

## 2. `project-observability` — diagnóstico e experiência real

**Gatilhos:** backend, integrações, performance, deploy, incidentes e fluxos críticos. **Fases:** desenho, implementação e verificação.

- Rastreie requisições lentas com OpenTelemetry ou instrumentação compatível já adotada, propagando correlação entre serviços; monitore erros, latência e dependências com amostragem adequada.
- RUM em interfaces pertinentes, com indicadores da experiência real (ex.: Web Vitals) e sem coletar dados pessoais desnecessários. Use `project-privacy` antes de habilitar analytics ou telemetria externa.
- Teste interfaces em condições representativas de dispositivos de baixo desempenho e redes lentas; diferencie emulação de medição real. Valide falhas, recuperação e degradação.

Prove que os sinais são gerados e recebidos, redija dados sensíveis e registre cobertura e limitações. Não introduza fornecedor pago ou duplicado sem aprovação.

## 3. `project-conversion` — CRO e funil

**Gatilhos:** páginas comerciais, aquisição, onboarding, cadastro, checkout, preços e retenção. **Fases:** planejamento, implementação, revisão e avaliação pós-lançamento quando houver dados.

- Defina objetivos e eventos e meça abandono por etapa; use dados reais antes de atribuir causas. Corrija gargalos comprovados antes de ampliar gasto de aquisição.
- Explique imediatamente o benefício ao visitante. Priorize as ações comerciais essenciais e reduza carga decisória e fricção; mostre preço, características e condições de devolução antes de conteúdos secundários quando pertinentes.
- Permita checkout como visitante quando o produto e a legislação permitirem; ofereça criação de conta após a compra quando possível. Explique exceções (segurança, acesso recorrente, obrigação legal).

Valide fluxos e eventos sem duplicação, acessibilidade, clareza, resultados e hipóteses. Não use padrões manipulativos; acione privacidade e conformidade comercial. Sem dados reais, descreva hipótese e plano de medição, não ganho de conversão inventado.

## 4. `project-privacy` — LGPD e privacidade

**Gatilhos:** dados pessoais, formulários, cookies, analytics, RUM, rastreadores, integrações, exclusão, cadastro e lançamento. **Fases:** planejamento, implementação, revisão e gate de lançamento.

- Mapeie dados, finalidades, bases legais, retenção, compartilhamentos, operadores e transferências em `docs/privacy.md`; minimize coleta e acesso. Use a LGPD quando aplicável e a legislação dos demais mercados pertinentes.
- Política de Privacidade fiel às operações reais. Formulários com informação adequada, campos mínimos e consentimento específico somente quando for a base pertinente. Consentimento não é a única base legal.
- Inventarie cookies, Google Analytics, scripts de rastreamento, SDKs, RUM e integrações com terceiros. Implemente gestão de escolhas e consentimento conforme finalidade e lei; onde exigido, bloqueie ativação não essencial até decisão válida e permita revogação. Valide o tráfego de rede antes e depois das escolhas; não presuma que o Consent Mode garante conformidade.
- Mecanismos para solicitações de direitos, inclusive exclusão quando devida; trate autenticação, prazos, retenções obrigatórias, propagação a terceiros e backups conforme a política aprovada.

Consulte a [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) e a [ANPD](https://www.gov.br/anpd/pt-br), ou fontes oficiais da jurisdição. Verifique funcionamento técnico e coerência documental; submeta decisões jurídicas relevantes ao responsável competente. Não declare conformidade legal integral apenas por ter páginas, banner ou testes.

## 5. `project-commercial-compliance` — jurídico e oferta comercial

**Gatilhos:** lançamento, venda, checkout, marketing, planos, preços, reembolsos, depoimentos, imagens e contratos. **Fases:** planejamento, conteúdo, implementação e revisão pré-publicação.

- Termos de Uso, Política de Reembolso quando aplicável, informações e identificação empresarial exigidas; alinhe termos, oferta, cobrança, cancelamento e comportamento real do sistema.
- Depoimentos autênticos e autorizados; promessas comerciais sustentadas por evidências; preços, limites e condições claros; direitos de uso de imagens, fontes e outros assets comprovados.
- Verifique legislação de consumo, comércio eletrônico, contratos, publicidade e regras específicas do produto e mercado; no Brasil, consulte fontes oficiais como o [CDC](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm) e o [Decreto 7.962/2013](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/decreto/d7962.htm). Não invente dados empresariais, políticas, garantias ou evidências. Acione `project-privacy` para dados e `pricing-strategy` para monetização.
- Verifique a elegibilidade comercial dos planos e serviços utilizados, incluindo hospedagem e infraestrutura, antes de lançamento ou monetização. Gratuidade, disponibilidade técnica ou ausência de bloqueio não implicam autorização de uso comercial.

Valide conteúdo e fluxos, registre lacunas e obtenha aprovação do responsável antes da publicação comercial quando exigida. Não substitua revisão jurídica especializada.

### Pricing strategy

Use a skill [`pricing-strategy`](https://github.com/emotixco/claude-skills-founder/blob/main/plugin/skills/pricing-strategy/SKILL.md) e suas convenções, admitida conforme [Supply Chain Security](supply-chain-security.md), em decisões de monetização: modelos de cobrança, tiers e limites, concorrentes com preço, fonte e data, custos, margem, ponto de equilíbrio, lançamento, reajustes e clientes antigos. Adapte a quantidade de planos e o modelo à realidade; não force três planos, freemium ou SaaS. Diferencie estimativas de fatos e evite manipulação. Aprove a estratégia antes de alterar cobrança ou entitlements. Registre em `docs/commercial.md`.
