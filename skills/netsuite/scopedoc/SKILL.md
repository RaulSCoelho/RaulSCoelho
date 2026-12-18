---
name: scopedoc
description: Gera documentos profissionais de especificação e escopo funcional (PowerPoint, Word, PDF, HTML ou outro formato) a partir de um fluxo descrito pelo usuário, para leitores não técnicos, sem ambiguidade e com o que está e o que não está no escopo. Use sempre que o usuário pedir para transformar um fluxo, processo, levantamento, requisito ou escopo em apresentação, documento, especificação funcional, proposta de escopo, documento para o cliente validar ou aprovar, ou "um PowerPoint/Word explicando esse fluxo", mesmo que não use a palavra "escopo" nem "especificação".
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# ScopeDoc

O resultado é um documento que o usuário final do sistema lê para conferir se tudo o que ele espera está incluído. Ele não conhece termos técnicos. O documento também protege quem entrega: depois de aprovado, o cliente não pode alegar que algo era ambíguo ou que estava no escopo quando não estava. Cada decisão abaixo serve a esses dois objetivos.

## 1. Entender o pedido

O usuário passa o fluxo por escrito, em qualquer formato: texto solto, tópicos, transcrição, e-mail, arquivo. Descubra tudo o que puder a partir do pedido e do material. Não faça uma rodada de perguntas, porque a skill existe para poupar o usuário disso.

- **Formato de saída:** use o que o usuário pediu. Se ele não disser, escolha pelo contexto. Apresentação funciona para reunião de validação. Word ou PDF funciona para documento que será assinado ou anexado. Para gerar o arquivo, use a skill do formato quando houver uma (`pptx`, `docx`, `pdf`).
- **Identidade visual e modelo:** é a única pergunta permitida, e só quando o pedido não responde. Faça uma vez só, numa mensagem: "Devo seguir alguma identidade visual específica? Tem algum documento modelo para eu me basear?". Se houver modelo, siga o modelo. Se houver só o nome da empresa, pesquise a identidade dela (cores, tipografia, logo, tom). Se não houver nenhum dos dois, escolha um visual sóbrio que combine com o contexto.
- **Idioma e tom:** os do material recebido.

## 2. Extrair e inferir o escopo

Leia o fluxo inteiro antes de escrever. Monte para você, sem colocar no documento, uma lista de cada ação, decisão, regra, exceção, notificação, permissão e resultado que aparece no material.

A partir dela, infira o que o leitor precisa para validar o escopo sem ambiguidade:

- **Premissas:** o que precisa ser verdade para o fluxo funcionar. Exemplo: "o cadastro do cliente já existe no sistema".
- **Responsabilidades do cliente e dependências:** acessos, dados, aprovações e decisões que cabem ao cliente.
- **Critérios de aceite:** para cada etapa, o que o usuário vê ou consegue fazer quando ela está pronta.
- **Fora do escopo:** o que um leitor razoável poderia supor que está incluído e não está. Pense em casos vizinhos ao fluxo: outros tipos de registro, outros perfis de usuário, edição ou cancelamento depois de concluído, relatórios, importação de dados antigos, integrações não citadas, telas e notificações não citadas.

Uma inferência pode esclarecer ou limitar o escopo, mas nunca acrescentar funcionalidade. Quando o material for ambíguo ou tiver uma lacuna que muda o que será entregue, não escolha em silêncio. Registre o ponto numa seção "Pontos a confirmar" do documento e cite-o no relatório de entrega.

## 3. Estrutura

Adapte ao formato e ao tamanho do fluxo. A ordem abaixo funciona na maioria dos casos porque vai do geral ao detalhe e termina no que o leitor precisa aprovar:

1. Objetivo, em uma ou duas frases: o problema que o fluxo resolve.
2. Visão geral: o fluxo inteiro numa imagem (diagrama de etapas, raias por responsável quando houver mais de um ator).
3. Etapas, uma por vez: quem faz, o que faz, o que o sistema faz em resposta, o resultado e o que acontece nas exceções.
4. Regras e validações que o usuário percebe.
5. Fora do escopo.
6. Premissas e responsabilidades do cliente.
7. Critérios de aceite.
8. Pontos a confirmar, se houver.
9. Glossário, só se algum termo técnico for inevitável.
10. Versão, data e campo de aprovação, quando o documento for assinado ou validado formalmente.

Numere etapas, regras e itens de escopo (1, 1.1, 1.2...) para que o cliente possa citar "item 3.2" sem ambiguidade. Use um nome por coisa no documento inteiro. Se a etapa se chama "Aprovação do pedido" num lugar, não pode virar "Validação da solicitação" em outro.

Deixe de fora o que não muda nada para o usuário: IDs, nomes de script, campos internos, arquitetura, integrações vistas por dentro. Isso pertence à especificação técnica.

Prefira o formato visual que mais facilita entender cada parte: fluxograma para sequência, tabela para regras e permissões, lado a lado para "no escopo" x "fora do escopo". Texto corrido só onde ele for mais claro.

Antes de gerar o arquivo, leia [references/qualidade-visual.md](references/qualidade-visual.md). Ele traz as regras de grade, padding, alinhamento, listas e tamanho de texto que evitam sobreposição, texto cortado e desalinhamento em qualquer formato.

## 4. Escrever como uma pessoa

O documento precisa parecer escrito por um consultor experiente. Texto com cara de IA tira a credibilidade do documento na frente do cliente.

Antes de escrever, pense nos sinais de texto gerado por IA típicos deste formato, deste idioma e deste público. A lista abaixo é um ponto de partida, não o limite. Acrescente o que você mesmo reconhecer.

- Travessão (—) usado como pausa ou para separar ideias.
- Construções como "não é apenas X, é Y" e "mais do que X, Y".
- Trios de adjetivos ou itens ("rápido, seguro e eficiente").
- Aberturas e fechamentos genéricos: "Neste documento, vamos apresentar...", "Em resumo", "Por fim, vale destacar".
- Conectores de enchimento: "Além disso", "Vale ressaltar", "É importante destacar", "Nesse sentido".
- Palavras vazias de marketing: robusto, intuitivo, perfeito, completo, otimizado, eficiente, solução, jornada, potencializar, alavancar, sem atrito.
- Títulos com dois-pontos e frase de efeito ("Aprovação: o coração do processo").
- Maiúscula em Cada Palavra do Título, em português.
- Negrito espalhado, emoji e ícones decorativos sem função.
- Listas em que todos os itens têm o mesmo tamanho e a mesma estrutura de frase.
- Perguntas retóricas e frases motivacionais.
- Precisão falsa, como números ou prazos que não estão no material.
- Frase telegráfica com setas e sinais no lugar de verbos ("Anexa PDF + valor → aceite cria a fatura").

Escreva frases curtas, na voz ativa e com o sujeito claro ("O vendedor envia o pedido", "O sistema bloqueia o envio"). Use a linguagem do material do cliente.

## 5. Revisar

O texto e o visual precisam passar nos critérios abaixo:

1. Parece feito por uma pessoa, sem nenhum sinal da seção 4.
2. Está no tamanho mínimo que ainda cobre tudo: nada repetido e nada faltando.
3. Diz tudo o que está no escopo e o que não está, sem ambiguidade. Cada item da lista da etapa 2 aparece no documento.
4. Não inventa nada. Toda funcionalidade descrita vem do material.
5. Segue a identidade visual ou o modelo definido.
6. A ordem de leitura leva do geral ao detalhe sem obrigar o leitor a voltar.
7. Cada parte usa o formato visual que facilita mais o entendimento.
8. Não tem informação irrelevante para o usuário, nem nada técnico demais.
9. Usa termos consistentes e itens numerados.
10. O arquivo renderizado não tem nenhum defeito da tabela de inspeção de [references/qualidade-visual.md](references/qualidade-visual.md).

**Verificação visual.** Quem gera pptx ou docx por código só vê o código, não a página. Um texto que estoura a caixa, sai do slide, fica cortado, sobrepõe outro elemento ou fica com pouco contraste não aparece no código. Por isso, converta o arquivo em imagens e inspecione cada página como descrito em [references/qualidade-visual.md](references/qualidade-visual.md): primeiro a página inteira, depois cada bloco ampliado. Use o método da skill do formato quando ela tiver um. Se não tiver, rode `soffice --headless --convert-to pdf` e depois `pdftoppm -png -r 150`. Para HTML, tire uma captura de tela. Se não houver como renderizar, avise no relatório que a verificação visual não foi feita.

**Revisão independente.** Quem escreveu tende a aprovar o próprio texto. Em cada rodada, peça a um subagente que avalie os 10 critérios. Ele recebe só o material original, o arquivo, as imagens renderizadas e [references/qualidade-visual.md](references/qualidade-visual.md), sem o seu raciocínio. Ele deve citar cada problema com o local (slide ou página, e o bloco) e a correção sugerida.

**Rodadas.** Corrija os problemas e revise de novo, no máximo 3 rodadas. Ao corrigir um defeito visual, corrija a causa em todos os blocos do mesmo tipo, não só no bloco apontado. Pare antes se a rodada não encontrar nada nos critérios 3, 4 e 10 e só sobrarem ajustes de estilo menores. Depois da terceira rodada, entregue e liste o que não fechou.

## 6. Entregar

Entregue o arquivo com um relatório curto, para leitura em segundos, com no máximo 5 linhas:

- caminho do arquivo;
- rodadas de revisão feitas;
- inferências que o usuário deve validar (premissas, fora do escopo), só as que mudam a entrega;
- pontos a confirmar;
- o que não foi verificado, se algo ficou de fora.
