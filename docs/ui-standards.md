# Padrões de interface

Fundação preferencial de interface quando o projeto ainda não possuir decisões equivalentes. As regras de adoção e verificação de [architecture-standards.md](architecture-standards.md#adoção-e-verificação) também valem aqui. Identidade visual aprovada e registrada em `DESIGN.md` prevalece sobre os padrões preferenciais deste documento; em conflito, preserve o aprovado e proponha a mudança com evidências.

## Invariantes

- Nunca recrie do zero um componente que possa ser implementado corretamente com a biblioteca adotada ou o catálogo interno, integralmente ou por composição. Customização visual, por si só, não justifica reimplementar comportamento, acessibilidade ou estruturas já resolvidas.
- Não copie componentes compartilhados para dentro de apps para pequenas adaptações; use composição, variantes ou extensões.
- Componente nasce no package de UI, e o app não decide aparência ([Onde nasce um componente](#onde-nasce-um-componente)).
- Acessibilidade não é opcional: meta padrão **WCAG 2.2 nível AA**, salvo meta diferente aprovada pelo projeto.
- Legibilidade, acessibilidade e a grade de 4px/8px prevalecem sobre qualquer proporção matemática dos fundamentos visuais.

## Componentes e reutilização

Para projetos web com stack compatível e sem biblioteca de componentes definida, priorize [shadcn/ui](https://ui.shadcn.com/). Se o projeto já usa outra biblioteca ou design system, preserve a escolha e adapte os princípios abaixo ao catálogo, à arquitetura e às convenções adotadas. Se a decisão aprovada for desenvolver componentes próprios, aplique os mesmos princípios com o catálogo interno, os recursos nativos da plataforma e as fundações existentes, sem introduzir shadcn/ui implicitamente.

**Antes de criar qualquer componente de interface:**

1. Inspecione o catálogo de componentes, primitives, composites, variantes e padrões já existentes no projeto.
2. Consulte o catálogo e a documentação oficial da biblioteca adotada, inclusive componentes ainda não incorporados, variantes, exemplos de composição e blocks.
3. Determine se a necessidade é atendida por reutilização integral, adaptação, composição de múltiplos componentes ou aproveitamento parcial de suas capacidades.
4. Reutilize ou componha a solução mais adequada, preservando design system, acessibilidade, semântica, comportamento, compatibilidade e convenções.
5. Crie implementação própria somente sem base adequada; mesmo assim, reutilize as partes, primitives e recursos existentes aplicáveis.

Não limite a investigação aos componentes já instalados. Com shadcn/ui, consulte o [catálogo oficial](https://ui.shadcn.com/docs/components), a documentação, a CLI e o registry oficial. Registries de terceiros exigem avaliação de qualidade, segurança, licença, dependências e compatibilidade antes da adoção, conforme [Supply Chain Security](supply-chain-security.md).

Prefira composição, propriedades, variantes, slots e tokens do design system a implementações duplicadas, modificações arbitrárias ou estilos isolados. Evite wrappers que não acrescentem responsabilidade real.

## Organização e compartilhamento

Em monorepos com interfaces compatíveis, centralize os componentes visuais reutilizáveis em um package compartilhado, preferencialmente `packages/ui`, consumido pelos apps por sua API pública. Organize em:

- **`primitives`:** componentes fundamentais da biblioteca adotada, incluindo componentes incorporados do shadcn/ui, adaptações necessárias e componentes fundamentais próprios quando não houver alternativa.
- **`composites`:** componentes reutilizáveis construídos pela composição de primitives e, quando pertinente, de outros composites, com estruturas, interações ou comportamentos de maior nível.

Centralize também tokens, temas, estilos fundamentais, variantes e demais recursos compartilhados do design system.

Limites:

- Primitives não dependem de composites.
- O package de UI não depende dos apps que o consomem.
- Componentes compartilhados não dependem diretamente de rotas, serviços, permissões, estados globais ou regras de negócio de um app.
- Composites recebem dados, configurações e callbacks por interfaces explícitas.
- Páginas, layouts de aplicação, orquestração de fluxos, integração com serviços e componentes inseparáveis de um domínio permanecem nas camadas responsáveis, reutilizando o package de UI.
- Evite dependências circulares, imports de caminhos internos não públicos e mistura de código exclusivo do servidor com código consumido pelo cliente.

Com shadcn/ui em monorepo, siga a [documentação oficial de monorepo](https://ui.shadcn.com/docs/monorepo), adaptando aliases, `components.json`, exports, estilos e caminhos de instalação à organização em primitives e composites. Valide o destino efetivo dos arquivos e imports após usar a CLI.

Em projetos com um único app, preserve a mesma separação conceitual dentro do projeto, sem criar monorepo ou package artificial. Em monorepos com plataformas ou runtimes incompatíveis, compartilhe apenas o tecnicamente adequado, como contratos, tokens e convenções.

### Onde nasce um componente

Todo componente nasce no package de UI (com um só app, na pasta equivalente), não no app para ser movido depois. No app fica o que depende de rota, API, sessão, permissão ou regra dele, e só essa parte: a genérica sobe, e o app a liga aos seus dados.

- **Texto chega por prop**, já traduzido. Precisar de tradução não prende um componente ao app.
- **O app só posiciona:** usa classes de layout (grid, espaçamento, posição, tamanho). Cor, fonte, borda, raio, sombra e animação são do package, como componente ou variante.
- **Caixa, lista, estado vazio, aviso, carregamento e título também são componentes.** Procure na biblioteca antes de estilizar um `<div>`.
- **Com biblioteca adotada, componente 100% próprio é exceção**, registrada com o motivo de a biblioteca não servir nem em partes.

### Trava de componentes

Estas regras se perdem quando dependem da memória do agente. Confira-as num teste do comando único ([Travas](vibe-coding-bootstrap.md#travas)), que recusa pelo menos:

- componente do app sem nenhuma dependência própria do app;
- componente do package sem base na fundação aprovada (biblioteca adotada ou primitives próprias), ou que não declara de quais componentes é feito;
- caixa feita à mão fora dos primitives (canto arredondado com fundo, borda ou sombra);
- classe de aparência, `style` ou CSS próprio num app, mesmo guardados em constante, objeto ou função;
- elemento cru no app quando o package tem o componente (`<button>`, `<input>`, `<form>`);
- o mesmo conjunto de três ou mais classes repetido no app;
- exceção sem motivo ou de arquivo que não existe mais.

Para React com Tailwind, parta do [código de referência](reference/gates/README.md).

O que o teste não enxerga é critério da revisão: parte genérica dentro de um componente ligado à API e componente melhor disponível na biblioteca.

## Formulários, diálogos e estados

- **Envio antes da hidratação:** formulário com credencial, dado pessoal ou efeito no servidor usa `method="post"`, para nada disso ir parar na URL; busca pública pode usar GET. O que foi digitado antes de o JavaScript carregar não se perde: no envio, leia o formulário, não só o estado do componente.
- **Validação:** mensagem traduzida no próprio campo, nunca o balão do navegador, com foco no primeiro inválido. Erro da API que pertence a um campo aparece nele. O botão só fica desabilitado durante o envio.
- **Ação destrutiva** nunca é a que o Enter dispara ao enviar o formulário ou ao abrir o diálogo, só com o foco posto nela de propósito. Pede confirmação ou senha, com o foco inicial na saída segura.
- **Diálogo:** rola por dentro em janela baixa, com a ação principal sempre alcançável, e não impede o uso do que extensões e gerenciadores de senha põem na página.
- **Conteúdo mostrado uma só vez** (códigos de recuperação, chave) sai da tela apenas por uma ação explícita: clique fora, Esc e Voltar não o descartam. Ofereça copiar e baixar.
- **Falha nunca é silenciosa:** toda operação mostra progresso e resultado, inclusive sem rede ou com a API fora do ar.

## Acessibilidade

Use semântica nativa antes de ARIA, navegação completa por teclado com foco visível, nomes acessíveis, contraste mínimo, alvos de toque adequados, respeito a `prefers-reduced-motion` e funcionamento com zoom de texto de 200%. Prefira os componentes acessíveis da biblioteca adotada a reimplementações. Verifique com ferramentas automatizadas e inspeção manual de teclado e leitor de tela nos fluxos alterados; ferramentas automatizadas sozinhas não comprovam conformidade.

## Matriz de verificação

Tela nova ou redesenhada passa por todas as condições abaixo, no navegador real. Numa mudança menor, confira as que ela pode afetar. As que cabem em teste entram na suíte permanente.

| Condição | O que conferir |
|---|---|
| 320 px de largura | Nada cortado, sem rolagem horizontal |
| Janela baixa (celular deitado, teclado aberto) | Diálogo rola e a ação principal continua alcançável |
| Texto a 200% e o idioma de textos mais longos | Nada sobreposto nem truncado sem intenção |
| Temas claro e escuro | Contraste medido |
| `forced-colors` e `prefers-reduced-motion` | Contornos, foco e estados continuam visíveis; sem animação essencial |
| Só teclado | Ordem, foco visível e não coberto, o que o Enter dispara em cada campo |
| Barra de rolagem que ocupa espaço (Windows) | Layout não salta quando um diálogo abre |
| Rede lenta, falha da API e envio antes da hidratação | Estados e mensagens da seção anterior |
| Chromium, Firefox e WebKit | Mesmo comportamento. WebKit não é o Safari: teclado, preenchimento automático e chaves de acesso da Apple pedem um aparelho real |
| Ícones e favicon em 16, 20 e 32 px | Nítidos no tamanho real |

## Fundamentos visuais

Implemente os fundamentos como tokens, variantes e estilos base do design system, não como valores avulsos por tela. Registre em `DESIGN.md` os fundamentos adotados, as exceções e os tokens resultantes. Fundamento que nenhum token, componente ou verificação aplica não está adotado: implemente-o ou registre-o como pendente.

### Proporção áurea e hierarquia

Use φ ≈ 1,618 como guia estrutural de proporção e hierarquia, nunca de forma indiscriminada.

- **Onde aplicar:** divida as áreas principais de landing pages, heroes, galerias e blocos editoriais em ~62% / 38% (ex.: coluna de texto principal vs. imagem ou mídia de apoio). Use a mesma proporção no `aspect-ratio` de cards de destaque e containers visuais. Em telas estreitas, empilhe as colunas em vez de manter a divisão.
- **Onde não aplicar:** sidebars de navegação, tabelas de dados, formulários e dashboards funcionais. Nesses casos, priorize larguras fixas ergonômicas e área útil de trabalho.
- **Escala tipográfica:**
  - Landing pages e conteúdo editorial: razão entre 1,414 e 1,618, para contraste forte entre corpo de texto e títulos (H1/H2).
  - Apps, dashboards e UI de produto: razão de 1,2 ou 1,25 (Minor/Major Third), mantendo a densidade de informação equilibrada sem títulos desproporcionais.
  - Arredonde os tamanhos para inteiros legíveis. Torne os títulos responsivos com `clamp()`, com mínimo e máximo em `rem` e termo fluido combinando `rem` e `vw`; nunca use somente `vw`, que impede o zoom de texto.
- **Espaçamento:** derive o ritmo da sequência de Fibonacci arredondada para múltiplos de 4px: `8`, `12`, `16`, `24`, `32`, `56` e `88px`. Use os valores menores para espaçamento interno e entre elementos relacionados, e os maiores para separar seções. Preserve o alinhamento óptico quando a geometria pura parecer desalinhada (ícones, glifos e formas arredondadas).

### Raios concêntricos

Aplique raios concêntricos a elementos aninhados que encostam ou acompanham as bordas de seus containers, como imagens em cards, banners internos, inputs e botões de largura total em rodapés de cards e modais.

- **Cascata:** todo container arredondado define `--radius` e `--p` (distância entre sua borda e a do filho). Filhos adjacentes às bordas usam `border-radius: max(0px, calc(var(--radius) - var(--p)))`. Um filho que também é container adota esse valor como seu próprio `--radius` e define seu próprio `--p`, continuando a cascata.
- **Sem autorreferência:** `--radius: calc(var(--radius) - var(--p))` no mesmo elemento forma um ciclo e invalida o valor. O container pai expõe o raio interno sob outro nome (ex.: `--radius-inner`), que o filho adota como `--radius`; em aninhamentos mais profundos, use nomes por nível.
- **Exceções:** elementos que não acompanham as quinas do container, como avatares circulares, badges, tags, switches e botões pequenos centralizados, mantêm raios semânticos próprios (`9999px` para pill/círculo ou tokens fixos, como `8px`).
- **Suavização:** use `corner-shape: squircle` em cards, modais e containers principais, com `border-radius` como fallback (navegadores sem suporte ignoram `corner-shape`). Aplique o mesmo `corner-shape` aos filhos concêntricos e valide o resultado com e sem suporte, pois a squircle altera a curvatura percebida.

### Four Shadows

Avalie a estética do projeto antes de adotar. O padrão combina com interfaces modernas, SaaS, fintechs, e-commerce e estilos tactile/skeuomorphic limpos. Não o adote em estéticas estritamente flat, brutalist, wireframe ou de altíssima densidade de dados. Registre a decisão, inclusive quando não aplicável.

- **Escopo:** somente botões primários/CTAs e containers flutuantes principais (cards de destaque, modais e popovers). Nunca aplique em inputs, badges, textos ou elementos secundários.
- **Camadas do `box-shadow`:**
  1. **Top highlight:** `inset 0 1px 0` branco translúcido, simulando luz incidindo de cima.
  2. **Bottom edge:** `inset 0 -1px 0` escuro translúcido, dando espessura tátil.
  3. **Contact shadow:** sombra externa curta e nítida (`0 2px 4px`) para ancorar o elemento.
  4. **Ambient glow:** sombra externa ampla e suave (`0 10px 20px -5px`), tingida com a cor do botão em CTAs e neutra em cards.
- **Tema:** no light mode, priorize sombras externas suaves e highlights sutis. No dark mode, reduza o brilho das sombras externas e aumente levemente o top highlight (`inset 0 1px 0 rgba(255,255,255,0.15)`) para definir as bordas sem depender apenas de sombra preta.
- **Interação:** em `:active`, reduza a distância das sombras externas e inverta ou suavize os insets para simular o elemento sendo pressionado.
- **Acessibilidade:** sombras não substituem contraste, borda ou indicador de foco. Mantenha `:focus-visible` próprio e contornos visíveis em `forced-colors`, modo que remove `box-shadow`.
