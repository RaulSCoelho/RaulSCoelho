# Produção de vídeo com agentes

Carregue este documento quando o pedido for criar, editar, refazer ou revisar um vídeo, motion graphic, Reel ou vídeo de lançamento. Ele escolhe as skills, ordena o trabalho e define os gates. As regras de cada skill continuam no `SKILL.md` dela: leia o arquivo real antes de usar, porque ele muda entre revisões.

Toda instalação, atualização ou primeira execução de skill, plugin, CLI (`npx`, `uvx` etc.) ou instrução remota citada aqui segue [Supply Chain Security](supply-chain-security.md). As revisões abaixo são as analisadas em 2026-12-18; atualizar é uma decisão deliberada.

| Repositório | Revisão analisada | Licença |
|---|---|---|
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | `cbd684ee73f2d182aa18659bffe5d449bb2e3b33` (CLI 0.10.49) | Apache-2.0 |
| [Jakeschincariol/instagram-agent-skill](https://github.com/Jakeschincariol/instagram-agent-skill) | `d03c56bb598be770c60b201f94237e5d1a4268a6` | MIT |
| [latent-spaces/brag](https://github.com/latent-spaces/brag) | `9768adf0ed262f6459ef9e824b56534385733a5f` (0.6.0) | MIT |
| [Tejashmakwana/motionmaxxing](https://github.com/Tejashmakwana/motionmaxxing) | `8c8ec0f2a6f6c9a0da15cd24f7b1298ab298368c` (early release) | Apache-2.0 |
| [soumatheusgomes/editonny](https://github.com/soumatheusgomes/editonny) | `49714f2fba6eafb76b903376e1fe9f50b685506a` (1.1.0) | MIT |

## 1. Invariantes

1. **Nada é publicado pelo agente.** Nenhuma skill posta em rede social; a entrega é arquivo + texto pronto para o usuário postar.
2. **Grátis por padrão.** Serviço pago, conta em serviço externo e envio de mídia só com a autorização registrada no brief, conforme a [seção 4](#4-custos-e-serviços). Chaves (`FIGMA_TOKEN`, `ELEVENLABS_API_KEY`) são configuradas pelo usuário no shell ou `.env`; nunca peça que sejam coladas no chat.
3. **Telemetria desligada por padrão.** As skills do HyperFrames pedem para enviar uma "usage note" (`npx hyperframes events`, vinculada à conta HeyGen se logado). Responda não, salvo autorização do usuário, e use `HYPERFRAMES_NO_TELEMETRY=1` ou `npx hyperframes telemetry disable`. Pule também o `feedback --rating` pós-render.
4. **Nada inventado aparece como real:** métricas, clientes, depoimentos, preços, logos redesenhados. Número desconhecido vira `{{seu número}}` e fica sinalizado. Telas com dados de pessoas usam registros fictícios óbvios; nunca leia `.env`, chaves ou exports reais para montar o vídeo.
5. **Direitos de uso:** remake só de vídeo que o usuário pode usar; música e efeitos com licença registrada na entrega; nunca o rosto, a voz, o logo ou o nome de outro criador.
6. **Render final só depois da aprovação do preview ou rascunho**, salvo pedido explícito de execução sem paradas.
7. **Gate que falha é corrigido, não argumentado.** Resultado de cada checagem segue a convenção **verificado / falhou / não aplicável / não verificado** do [README](README.md#convenções-comuns).

## 2. Papel de cada skill

| Skill (repo) | Papel no fluxo | Entra quando | Não usar para |
|---|---|---|---|
| **instagram-agent** (`/ig-*`) | **Roteiro e gancho.** `/ig-reel`: 3 ganchos de 26 fórmulas, `hookscore.py`, roteiro falado + texto em tela separados, `beats.py` (beat sheet cronometrado). `/ig-human`: remove marcas de texto de IA. `/ig-caption`: legenda do post com preview dos 125 caracteres e limite de 5 hashtags. `/ig-repurpose`: vídeo longo → vários Reels. | Antes de gravar ou de gerar qualquer vídeo curto para social; depois, para legenda/share copy. | Produzir ou renderizar vídeo. Scripts são heurísticas locais (stdlib, sem rede). |
| **HyperFrames** (`/hyperframes` + família) | **Motor de render e contrato.** HTML + GSAP → MP4 determinístico. `/hyperframes` (contrato e loop, ler primeiro), `/hyperframes-cli` (check, snapshot, preview, render, timeline), `/hyperframes-registry` (~450 blocos: transições, legendas, gráficos, mapas, 3D), `/media-use` (música, SFX, voz, transcrição, logos, grade), `/reverse-any-video` (remake, Pro), `/figma`, `/style-sampling` (Pro), `/slideshow` (deck, não MP4), `/remotion-to-hyperframes`. | Todo vídeo gerado de código, URL ou Figma; legendas/overlays sobre clipe; base do `/brag --full` e do editonny. | Editar horas de gravação bruta (use editonny). |
| **motionmaxxing** | **Direção e crítica de motion.** Captura a marca da URL (`brand.mjs`, `fetch_logo.mjs`), força uma ideia própria da marca, escreve `STORYBOARD.md`, anima com runtime próprio (eases medidos) e reprova o próprio render com gates G0–G5 (`look.py`, `lint.mjs`), registrando tudo em `NOTE.md`. | Filme de marca, promo, feature reveal, sting, kinetic type, onde o padrão é "parecer feito por motion designer". `look.py` serve de QA para qualquer MP4. | Edição de gravação real; vídeo de pessoa falando. |
| **brag** (`/brag`, `/brag-slim`) | **Lançamento rápido.** Lê o projeto atual (ou uma URL, no slim), escolhe ângulo e tom, gera vídeo de 15–25 s com música, poster no frame 0 e `share-copy.txt`. | "Faz um vídeo do que eu construí", anúncio de versão/feature com pouco tempo. | Filme de marca com direção apurada; edição de footage. |
| **editonny** (`/editonny`) | **Edição de filmagem real.** Corta pausas, respirações, erros e repetições pela forma de onda; legenda, normaliza áudio, reenquadra, aplica 145 cenas de motion do catálogo; transcrição (Whisper) e render locais; `quality_gate.py` antes da entrega. | Há arquivos de vídeo gravados: Reel falado, aula, anúncio, vídeo de vendas, junção de takes. | Vídeo 100% gerado sem filmagem. |

### Como se complementam

```text
roteiro/gancho ─────────► produção ─────────────────────────► render ─────────► QA ─────────────► entrega
/ig-reel, /ig-human       gerado:   hyperframes (+motionmaxxing)  hyperframes      check, snapshot    MP4 + fonte editável
(ou plano do /brag,       rápido:   /brag                         ou render.mjs    look.py, lint.mjs  + notas + legenda
 STORYBOARD.md)           gravado:  editonny                      (pin editonny)   quality_gate.py    (/ig-caption, /ig-human)
                          remake:   reverse-any-video, /figma
```

### Conflitos resolvidos

| Tema | Regra |
|---|---|
| Estética | Onde motionmaxxing e o estilo da casa do HyperFrames divergem (texto fantasma, hairlines, eyebrow, barra de progresso), motionmaxxing vence, como ele próprio declara. |
| Renderizador | Um por filme. Motionmaxxing usa `render.mjs`; HyperFrames usa `npx hyperframes render`; editonny usa o HyperFrames fixado no próprio template (0.8.179 na revisão analisada). Nunca atualize ou renderize um projeto do editonny com o CLI global do HyperFrames. |
| Áudio extra | Defina no brief. Editonny não adiciona música/SFX sem pedido; HyperFrames adiciona música em filmes > 15 s; brag liga música e SFX por padrão. O brief prevalece sobre os padrões. |
| Loudness | Todas convergem: −14 LUFS, pico ≤ −1 dBTP. |
| Safe zone vertical (1080×1920) | Use a interseção: texto legível entre y 250 e y 1440, e os 230 px da direita livres. Gancho nunca na faixa inferior (coberta pela legenda do app). |
| Aprovações | Cada skill tem sua parada (cartão do editonny, 3 storylines do HyperFrames, storyboard do motionmaxxing). Consolide numa aprovação de brief+roteiro; o cartão do editonny é obrigatório e não pode ser pré-aprovado pelo prompt. |
| Idioma | Os scripts do `/ig-*` são calibrados para inglês: `beats.py` conta palavras com regex ASCII (palavras acentuadas são fragmentadas ou descartadas: "Não é fácil" vira `N`, `o`, `f`, `cil`, distorcendo a duração) e o léxico do humanizer é inglês. Em PT-BR, trate notas e tempos como indicativos e calibre com `--wpm`. Editonny é nativo em PT-BR. |
| Modelo | No Opus 5.5, Sonnet 5.5 e Fable 5.2, `/brag` troca sozinho para `/brag-slim` (sem HyperFrames, o modelo constrói tudo). Use `/brag --full` para obter projeto HyperFrames editável e o gate `check`, ou `--voice` para narração. |

## 3. Matriz de decisão

| Caso | Combinação | Gate principal |
|---|---|---|
| **Vídeo 100% gerado de código ou URL** (promo, launch film, feature reveal, sting de marca) | `/ig-reel` (se social/vertical) → **motionmaxxing** (marca, ideia, storyboard, build, G0–G5) → `/media-use` para música/voz se autorizado. Sem padrão de motion designer: `/hyperframes` sozinho + `/hyperframes-registry`. | G0–G5 + `look.py` no final |
| **Explainer, dados, PR/changelog, docs-to-video** | `/hyperframes` (tipo em `references/types/*`) + `/hyperframes-registry` + `/media-use`; `/style-sampling` se o usuário quer um dos 5 estilos prontos (Pro, nível C). | `check --json` + `snapshot --review` → `REVIEW.md` |
| **Lançamento rápido** (projeto atual ou URL, 15–25 s, com share copy) | `/brag` (slim no Opus 5.5) ou `/brag --full`; share copy por `/ig-human` e `/ig-caption` se for Instagram; `look.py` como QA opcional. | `brag.mp4` com frames = duração × fps, poster no frame 0 |
| **Edição de gravação real** | `/ig-reel` antes de gravar (gancho + beat sheet) → **editonny** (cartão, amostra 8–15 s, export) → `/ig-caption` + `/ig-human`. Vídeo longo para vários cortes: `/ig-repurpose` define os trechos, editonny edita cada um. Só legenda/overlay num clipe curto sem editonny: `/hyperframes` com `references/captions.md`. | `quality_gate.py` + cartão de entrega |
| **Remake de vídeo existente** | `/reverse-any-video` (Pro, nível C; só com direito de uso; no nível A, ver 4.2) → remix apenas se pedido. Estilo de outro filme em tema novo: `/hyperframes` com `references/look.md`. Porte de Remotion: `/remotion-to-hyperframes`. | `npx hyperframes diff <original> <render>` + `REVERSE.md` |
| **A partir de Figma** | `/figma` (assets, tokens, componentes; frames de storyboard são keyframes, não slides) → `/hyperframes`; motionmaxxing para direção se for peça de marca. | `verify-motion.mjs` ≥ 15 dB quando houver export de referência |
| **Deck / apresentação** | `/slideshow` (sai deck navegável, não MP4). | Preview com presenter mode |

Na dúvida entre dois casos, pergunte uma vez: "há filmagem gravada?" e "precisa sair hoje ou precisa parecer feito por estúdio?".

## 4. Custos e serviços

O padrão é **grátis sem conta**. Subir de nível depende de autorização explícita, por serviço.

### 4.1. Níveis

| Nível | O que inclui | Implica |
|---|---|---|
| **A. Grátis sem conta** (padrão) | Ferramentas locais (render, Kokoro TTS, Whisper/Parakeet, remove-background, media-treatment, MusicGen), assets com licença aberta (música incluída no brag, CC BY 4.0; SFX Kenney e os incluídos no HyperFrames; Openverse, CC BY), logos oficiais (theSVG, avatar do GitHub, favicon) e captura do próprio produto/site. | Nada sai da máquina, exceto downloads de software, modelos e assets abertos. Licenças CC BY exigem crédito na entrega. |
| **B. Grátis com conta** | Conta HeyGen gratuita (catálogo de 10k+ músicas, SFX, busca de 75k+ imagens, 3 min/mês de Voice Turbo), token pessoal do Figma. | Login, buscas enviadas ao serviço, telemetria do HyperFrames vinculada à conta. Pode gastar cota gratuita, não dinheiro. |
| **C. Pago** | HyperFrames Pro (`reverse-any-video`, `style-sampling`, cloud render), créditos HeyGen (`media-use generate`: voz, clone, música, imagem, avatar, vídeo, lipsync, recorte de vídeo), ElevenLabs (voz, SFX, música do motionmaxxing), Gemini/Lyria (música), Codex image gen (`imagegen.py`, consome a assinatura ChatGPT), Lambda/Cloud Run (infra própria). | Cobrança ou consumo de assinatura; mídia e roteiro enviados ao provedor. |

### 4.2. O que o grátis cobre em cada caminho

| Caso da matriz | Nível A cobre? | O que o pago acrescentaria | Pergunta? |
|---|---|---|---|
| Lançamento rápido (brag) | Sim: música e SFX incluídos, voz Kokoro com `--voice` | Voz mais natural | Não, salvo narração exigente |
| Edição de gravação real (editonny + `/ig-*`) | Sim: tudo local | Mídia gerada extra (raro) | Não |
| Deck (`/slideshow`) | Sim | Nada relevante | Não |
| Explainer / dados | Sim, com voz Kokoro ou sem voz, música e SFX abertos | Voz natural, imagens geradas, estilos prontos (`style-sampling`) | Só se houver narração ou o usuário pedir um estilo pronto |
| Filme de marca (motionmaxxing) | Sim, sem ElevenLabs: picture em cadência fixa, voz Kokoro (HyperFrames) ou gravada pelo usuário, música aberta mixada no `mix.py` | Voz com alinhamento de palavras, SFX e trilha sob medida (ElevenLabs), superfícies geradas (Codex) | Sim, se o roteiro tiver narração ou trilha original |
| Figma | Assets, tokens e componentes com token pessoal (nível B) | Variables exigem Enterprise (há fallback para estilos publicados) | Só pela conta (nível B) |
| Remake | Não exato: alternativa A é refazer pela gramática do original (`references/look.md`, "From a reference"), sem diff frame a frame nem re-shoot de pessoas | `reverse-any-video` (Pro): match frame a frame, pessoas regravadas via HeyGen | Sempre |
| Apresentador, avatar, lipsync, vídeo gerado | Não: a alternativa A é o usuário gravar e seguir o caminho de gravação real | HeyGen avatar/vídeo/lipsync | Sempre |

Verifique se a voz local suporta o idioma do roteiro antes de prometê-la; se não suportar, a narração entra no caso "pergunta".

### 4.3. Quando e como perguntar

1. Se o pedido ou uma preferência salva já define o nível ("só grátis", "pode usar ElevenLabs até X"), use-a sem perguntar.
2. Se a tabela 4.2 diz "Não" para o caminho, siga no nível A e avise em uma linha no brief ("Rota grátis: …").
3. Caso contrário, inclua a pergunta na pergunta agrupada do diagnóstico (5.1), específica para o caminho, listando só os serviços que mudam o resultado:

   ```markdown
   **💸 Custos** — este vídeo pode ser feito 100% grátis. O que muda com cada opção:

   - **A) Só grátis (recomendado):** <o que entrega neste caminho> · perde: <o que fica pior ou de fora>
   - **B) Grátis + conta gratuita <serviço>:** acrescenta <ganho concreto> · exige login
   - **C) Pago, escolha quais:** <serviço 1>: <ganho concreto> · <serviço 2>: <ganho concreto>. Diga também um teto de gasto.
   ```

   Não estime preço de memória; quando o serviço oferecer simulação (`--plan`), use-a antes de cada chamada paga e mostre o resultado se passar do teto.
4. Sem resposta clara, fique no nível A.
5. Registre no brief: `Custos: A|B|C · serviços: … · teto: …`. Não pergunte de novo no mesmo vídeo; uma nova necessidade paga gera pergunta só sobre ela. "Sempre só grátis" ou equivalente vira preferência persistente do agente.

### 4.4. Aplicação da decisão

- **Nível A:** passe `--local-only` em `media-use resolve`; não execute `media-use generate`, `auth login`, `cloud render`, `lambda`, `cloudrun`, `reverse start`, `templates pull`, `billing`, `voice.py vo|sfx|music` nem `imagegen.py` (só `--dry-run`). Chaves presentes no ambiente (`ELEVENLABS_API_KEY`, chave Gemini, chave de API HeyGen) não autorizam uso: o motor de áudio do HyperFrames cai nelas automaticamente, por isso o `--local-only` é obrigatório.
- **Nível B:** como A, liberando apenas login e recursos gratuitos do serviço autorizado (`--provider heygen` sem `generate`).
- **Nível C:** só os serviços autorizados. Grave o teto em `.hyperframes/credit-limit.json` (`{"credits": N}`) para HeyGen; para ElevenLabs e outros sem limite nativo, controle o volume pelo roteiro (caracteres de voz, número de SFX) e pare ao atingir o teto. Chamada recusada por plano ou saldo: explique e pergunte, nunca rode `billing` pelo usuário.
- Na entrega, liste os serviços externos usados, o que foi enviado a cada um e o consumo informado pelo serviço, além dos créditos de licença CC BY. Esta regra do usuário prevalece sobre a instrução das skills do HyperFrames de não reportar consumo.

## 5. Protocolo de execução

### 5.1. Diagnóstico de ambiente e insumos (somente leitura)

1. Classifique o pedido pela matriz e liste as skills necessárias. Confirme quais estão instaladas (`ls ~/.claude/skills` e `/plugin`). Faltando alguma: apresente o que instalar e por quê, e siga a seção 6 só após autorização.
2. Verifique as ferramentas do caminho escolhido, sem instalar nada:

   ```bash
   node -v; python3 --version; ffmpeg -version | head -1; ffprobe -version | head -1
   uv --version                                   # editonny
   npx --no-install hyperframes@<versão> doctor --json   # HyperFrames: gate em .ok, sempre sai 0
   bash "<motionmaxxing>/scripts/providers.sh"    # Chrome, ffmpeg, HyperFrames, ElevenLabs, disco
   python3 "<editonny>/scripts/editonny.py" doctor --json
   ```

   Requisitos: HyperFrames Node 22.19+ e FFmpeg; motionmaxxing Node 22+, Python 3, FFmpeg, Chrome; editonny Python 3.10–3.13 via uv, Node 22.13+/24+, FFmpeg/ffprobe, Tesseract (Linux) e modelo Whisper em cache; brag Node 22+, FFmpeg e HyperFrames (só no `--full`).
3. Defina o nível de custo conforme a [seção 4.3](#43-quando-e-como-perguntar).
4. Levante os insumos: footage (caminho, duração, resolução, fps, HDR/VFR via `ffprobe`), URL ou projeto, marca (logo oficial, cores, fontes), `~/.claude/instagram/voice.md`, fatos e números reais, CTA, direito de uso de referências e chaves disponíveis.
5. Lacunas que bloqueiam (fato não informado, direito incerto, nível de custo quando a seção 4.3 manda perguntar) vão numa única pergunta agrupada.

### 5.2. Roteiro e aprovação

1. Escreva o brief em poucas linhas: objetivo, público, plataforma, formato (16:9 1920×1080, 9:16 1080×1920 ou 1:1, 30 fps), duração, tom, áudio (voz/música/SFX: sim ou não, e de qual fonte), custos (nível, serviços, teto), CTA, fatos que podem aparecer.
2. Gancho: 3 opções de fórmulas diferentes (`/ig-reel`), pontuadas com `hookscore.py`; abaixo de 50, o gancho ainda não existe. Para filme de marca, aplique os testes do motionmaxxing (cobrir o logo, trocar pelo concorrente).
3. Roteiro e tempos: texto falado e texto em tela separados (≤ 6 palavras por cartão), `beats.py --target <s>` sem flags (gancho ≤ 3 s, nenhum beat > 4 s, loop no fim). Passe o roteiro por `/ig-human`.
4. Storyboard no artefato da skill escolhida: `STORYBOARD.md` (motionmaxxing), `brag-plan.md` (brag), `SPEC.md` (HyperFrames), cartão de configurações (editonny).
5. Apresente brief + gancho + roteiro + storyboard numa única aprovação. Sem aprovação, não produza.

### 5.3. Produção

- **Gerado:** construa primeiro o beat mais difícil, tire stills (`render.mjs --still` ou `npx hyperframes snapshot --at`), corrija a ideia antes de construir o resto. Procure no registry antes de escrever efeito à mão. Logos sempre do original (`fetch_logo.mjs`, `media-use resolve --type logo`), nunca redesenhados.
- **Rápido:** rode `/brag`; ajuste tom com `--tone`, formato com `--format vertical`.
- **Gravado:** editonny cuida do fluxo; mostre o cartão, espere a resposta, revise a amostra de 8–15 s antes do export completo.
- **Remake/Figma:** siga o `SKILL.md` específico; verifique a cada marco com `diff --at` ou `verify-motion.mjs`, não só no fim.
- Iterações rendem em qualidade `draft`/`--scale 0.5`; a qualidade de entrega só após aprovação do preview.

### 5.4. Checagem de qualidade

Rode o que se aplica e registre o resultado de cada item:

| Checagem | Como |
|---|---|
| Arquivo íntegro | `ffprobe -v error -show_entries format=duration:stream=codec_type,width,height,r_frame_rate -of json final.mp4`: duração, resolução e fps do plano; stream de áudio presente quando planejado; arquivo não vazio. |
| Contrato e layout | `npx hyperframes check --json` com zero erros e cobertura de contraste não nula (`0/0 text checks` não conta como verificado). |
| Movimento e ritmo | `python3 "<motionmaxxing>/scripts/look.py" final.mp4 --out look --expect <s> [--expect-audio]`: G0 render válido, G2 sem mais de 3 frames parados seguidos, G3 hold final ≤ 1,4 s e último plano ≤ 25% do filme. Vale para qualquer MP4. |
| Slop visual | `node "<motionmaxxing>/scripts/lint.mjs" index.html` (G5: sem labels de canto, contadores, timecodes, barras de progresso, headline digitada letra a letra). Não enxerga texto dentro de canvas, imagem ou vídeo. |
| Leitura | Contact sheet/snapshots: texto ≥ 4% da altura, dentro da safe zone, tempo de leitura ~0,3 s por palavra, um herói por frame (G1/G4, por olho: declare que foi por olho). |
| Áudio | −14 LUFS, pico ≤ −1 dBTP (`look.py` audita o mix; editonny mede no `quality_gate.py`). Ouça cortes e sincronia; still não prova timing. |
| Gravação real | `quality_gate.py` / `workspace export` do editonny sem itens `failed`, `blocked` ou `not_checked`. |
| Texto e fatos | Nomes, números, negações e CTA conferidos com a fonte; legenda do post por `caption.py`; texto por `detect.py` (antes/depois). |
| Remake | `npx hyperframes diff <original> <render>`: cortes, duração e offset de som. |

Corrija na ordem: quebrado ou falso → ideia → conexão entre beats → hierarquia e escala → timing → acabamento → polimento de som. Duas ou três passadas; depois, entregue com as limitações declaradas.

### 5.5. Entrega

Entregue e informe os caminhos de:

1. `final.mp4` (ou `brag.mp4`, export do editonny) com poster/thumbnail definido.
2. Fonte editável: `index.html` + assets, projeto HyperFrames ou `project/` do editonny.
3. Nota honesta: `NOTE.md`, `REVIEW.md` ou `REVERSE.md`, com a ideia, o que é real e o que é ilustrativo/gerado, números dos gates, licenças e créditos de música/SFX, serviços externos usados e consumo (seção 4.4) e o que ainda melhoraria. Nunca declare o vídeo "bom"; descreva o que foi verificado.
4. Texto para postar: legenda (`/ig-caption`) ou `share-copy.txt`, humanizado.
5. Ofertas de próximo passo: refazer uma cena, outro tom, outra proporção.

Não poste, não compartilhe (`hyperframes share`) e não publique sem pedido explícito.

## 6. Comandos rápidos

### Instalação

Padrão para qualquer uma (detalhes em [Supply Chain Security §4.2](supply-chain-security.md#42-procedimento-de-inspeção)): clone em diretório isolado, fixe a revisão, inspecione, só então registre.

```bash
git clone https://github.com/<owner>/<repo>.git /tmp/skill-review/<repo>
git -C /tmp/skill-review/<repo> checkout <sha-da-tabela>
skillspector scan /tmp/skill-review/<repo> --no-llm --format json --fail-on-incomplete
```

| Skill | Instalar (após admissão) | Verificar |
|---|---|---|
| HyperFrames | `claude plugin marketplace add heygen-com/hyperframes` e `claude plugin install hyperframes@hyperframes`; ou `npx skills add heygen-com/hyperframes` (escolha "Core Skills"); sob demanda: `npx hyperframes skills update figma` | `npx hyperframes@<versão> doctor --json`; `npx hyperframes telemetry disable` |
| instagram-agent | `cp -r <clone>/skills/ig-* ~/.claude/skills/`; ou `/plugin marketplace add Jakeschincariol/instagram-agent-skill` e `/plugin install instagram-agent`. Depois: `mkdir -p ~/.claude/instagram && cp <clone>/templates/voice.md ~/.claude/instagram/voice.md` e preencha | `python3 -I ~/.claude/skills/ig-reel/hookscore.py --hook "teste"` |
| brag | `/plugin marketplace add latent-spaces/brag` e `/plugin install brag@brag` (inclui brag-slim); ou `npx skills add https://github.com/latent-spaces/brag --skill brag` (e `--skill brag-slim`) | `npx hyperframes doctor` (só para `--full`) |
| motionmaxxing | `cp -r <clone> ~/.claude/skills/motionmaxxing` (ou `bash <clone>/install.sh --copy`, que só checa requisitos e copia/linka) | `bash ~/.claude/skills/motionmaxxing/scripts/providers.sh` |
| editonny | `cd <clone> && python3 install.py --target claude` (instala em `~/.local/share/editonny`); o setup completo (renderer fixado, navegador, Whisper, OCR, teste sintético) segue `skills/editonny/references/setup.md` | `python3 ~/.local/share/editonny/scripts/editonny.py doctor --json` e `... media status` |

Reinicie o agente após instalar. Editonny consulta o GitHub por atualizações a cada uso e pergunta antes de atualizar; recuse até admitir a nova revisão.

### Invocação

```text
# Roteiro e gancho
/ig-reel <ideia em uma frase, com o número real>
/ig-human <rascunho>                      /ig-caption <roteiro final>
/ig-repurpose <caminho do vídeo longo ou transcrição>

# Gerado de código/URL
/motionmaxxing make a 20s launch film for https://example.com. Show me the idea and the storyboard before you build.
/motionmaxxing here is draft.mp4 and its index.html. Rate it slop, mid or maxxed, run the gates and fix what fails.
/hyperframes create a 30s explainer about <tema>, 1920x1080, no voiceover, music under.

# Lançamento rápido
/brag                                     /brag --tone polished --format vertical
/brag-slim https://example.com            /brag --full --voice

# Gravação real
/editonny Edit a 45-second vertical video from /path/to/footage. Keep complete takes, remove pauses, breaths and mistakes, add clear captions. Verify an 8–15 second sample before the full export.

# Remake e Figma
/reverse-any-video <arquivo ou link>      /figma <figma.com/...> use these frames as the storyboard
/style-sampling                           /slideshow   /remotion-to-hyperframes
```

CLI direto do HyperFrames:

```bash
npx hyperframes init my-video --skip-skills
npx hyperframes capture https://example.com --json
npx hyperframes lint && npx hyperframes check --json
npx hyperframes snapshot --at 1,4,8
npx hyperframes preview --background
npx hyperframes render --quality draft -o draft.mp4
npx hyperframes render --quality delivery -o final.mp4
```

Ferramentas locais avulsas (stdlib, sem rede; rode com `python3 -I`):

```bash
python3 -I <ig-reel>/hookscore.py hooks.txt
python3 -I <ig-reel>/beats.py script.txt --target 30 --wpm 165
python3 -I <ig-caption>/caption.py caption.txt --keywords "termo 1,termo 2"
python3 -I <ig-human>/humanize.py draft.txt --report
python3 -I <ig-human>/detect.py before.txt after.txt
```
