# Qualidade visual

Vale para qualquer formato: apresentação, Word, PDF, HTML, planilha. Leia antes de gerar o arquivo, porque prevenir sai mais barato que corrigir. Depois use a seção "Inspeção" para revisar.

A maioria dos defeitos vem de uma causa só: posições e tamanhos escolhidos a olho, um elemento de cada vez, sem saber quanto espaço o texto vai ocupar depois de renderizado.

## Prevenção

### Grade e espaçamento

- Defina uma vez as margens da página, a largura útil, as colunas e uma escala de espaçamento (por exemplo 8, 16, 24, 32, 48). Calcule toda posição e todo tamanho a partir delas, nunca com número avulso.
- Todos os blocos de uma página começam na mesma margem esquerda e terminam na mesma margem direita. Uma linha de cards ocupa a mesma largura útil dos blocos acima e abaixo, ou fica centralizada nela.
- Mantenha uma área livre no rodapé e no cabeçalho. Nenhum conteúdo encosta no rodapé, no número de página ou no logo.

### Caixas, cards e containers

- O padding interno é igual nos quatro lados. Texto nunca encosta na borda.
- A altura do container vem do conteúdo: altura do texto + padding superior + padding inferior. Não fixe uma altura e depois encaixe o texto nela.
- Se um container precisa ter a mesma altura dos vizinhos, centralize o conteúdo na vertical ou alinhe todos pelo topo. Escolha uma regra e aplique em todos. O que não pode é sobrar um vazio grande embaixo de um e não dos outros.
- Em formatos de posição fixa (pptx, pdf desenhado por coordenada), estime a altura do texto antes de posicionar. Número de linhas = comprimento do texto ÷ caracteres por linha, arredondado para cima. Caracteres por linha ≈ largura da caixa ÷ (0,55 × tamanho da fonte). Altura = linhas × tamanho da fonte × entrelinha (1,2 a 1,4). Arredonde para cima e some uma folga de uma linha. Se não couber, encurte o texto ou aumente a caixa. Não reduza a fonte só daquele bloco.

### Elementos irmãos

- Cards de uma mesma linha têm a mesma largura, a mesma altura e a mesma estrutura interna. Ícone, título e descrição ficam na mesma altura em todos os cards, mesmo quando um texto tem mais linhas.
- Uma sequência numerada (1, 2, 3, 4) usa o mesmo espaçamento horizontal, e o marcador de cada passo fica alinhado da mesma forma com o título.
- Ícone ou número ao lado de um título: centro vertical do ícone alinhado com o centro da primeira linha do título, e o mesmo espaço entre ícone e texto em todos os pares.
- A distância entre título e descrição é a mesma em todos os blocos do mesmo tipo.

### Listas

- Use a lista nativa do formato: marcador de parágrafo no pptx e no docx, `<ul>`/`<ol>` no HTML. Não desenhe o marcador como forma ou caractere solto ao lado do texto.
- Todos os itens ficam na mesma caixa de texto, um parágrafo por item. Assim, quando um item quebra linha, ele empurra o seguinte. Uma caixa por item, com altura fixa, faz o texto de um item invadir o próximo.
- Use recuo deslocado: o marcador fica alinhado com a primeira linha, e as linhas seguintes começam alinhadas com o texto, não com o marcador.
- Deixe um espaço visível entre marcador e texto, e o mesmo espaço entre todos os itens.

### Tipografia e cor

- Use no máximo 3 ou 4 tamanhos de fonte, cada um ligado a um papel (título, subtítulo, corpo, legenda). O mesmo papel tem o mesmo tamanho em todo o documento.
- O contraste do texto com o fundo é de pelo menos 4,5:1. Texto cinza claro sobre fundo bege costuma falhar.
- O alinhamento do texto é o mesmo dentro de cada tipo de bloco. Não misture centralizado e à esquerda em cards irmãos.

### Ordem dos elementos de cabeçalho

- O rótulo pequeno de seção (eyebrow, como "VISÃO GERAL") vem acima do título, não abaixo do subtítulo.

### Específico por formato

- **Word e PDF paginado:** não deixe título sozinho no fim da página. Linhas de tabela não se partem no meio. Cabeçalho de tabela se repete na página seguinte. Imagens e tabelas cabem dentro das margens.
- **HTML:** sem rolagem horizontal na largura de celular. Confira a página na largura de celular e na de desktop.
- **Planilha:** larguras de coluna ajustadas ao conteúdo, sem `###` e sem texto cortado na célula.

## Inspeção

Renderize cada página ou slide em imagem com resolução suficiente para ler o corpo do texto (150 dpi). Examine cada página duas vezes:

1. **Página inteira:** margens, alinhamento entre blocos, centralização, equilíbrio e espaços vazios.
2. **Cada bloco ampliado:** recorte cada card, caixa, lista e tabela (por exemplo com PIL) e olhe de perto. Sobreposição de texto, marcador desalinhado e texto encostado na borda quase não aparecem na página inteira.

Procure cada um destes defeitos:

| Defeito | Como aparece |
| --- | --- |
| Sobreposição | Linhas de texto se cruzando. Um item de lista invadindo o próximo. Texto por cima de ícone ou borda. |
| Texto escondido ou cortado | Texto que sai da caixa, do slide ou da página. Última linha cortada pela borda. |
| Sem padding | Texto encostando na borda inferior, superior ou lateral do card. |
| Excesso de espaço | Card com metade vazia embaixo. Caixa muito maior que o conteúdo. |
| Desalinhamento entre irmãos | Títulos ou descrições de cards da mesma linha em alturas diferentes. Blocos com margens esquerda ou direita diferentes. |
| Fora do centro | Linha de cards deslocada para um lado da página. Ícone fora do centro do círculo. |
| Marcador desalinhado | Marcador acima ou abaixo da primeira linha. Marcador colado no texto. Linhas seguintes começando embaixo do marcador. |
| Ícone ou número desalinhado | Círculo numerado mais baixo ou mais alto que o título. Ícone colado no texto. |
| Espaçamento inconsistente | Distâncias diferentes entre título e descrição, entre itens ou entre cards do mesmo tipo. |
| Hierarquia trocada | Rótulo de seção abaixo do subtítulo. Tamanhos de fonte diferentes para o mesmo papel. |
| Contraste baixo | Texto claro sobre fundo claro. |
| Invasão de áreas fixas | Conteúdo encostando no rodapé, no número da página ou no logo. |

Esta tabela não é completa. Qualquer coisa que um designer cuidadoso corrigiria antes de enviar ao cliente conta como defeito.
