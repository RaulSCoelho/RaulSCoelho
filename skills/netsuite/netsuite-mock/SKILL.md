---
name: netsuite-mock
description: Gera mocks e prévias de tela dentro do header do NetSuite (Redwood) com o padrão visual da casa, em HTML estático e PNG a 1280px. Use sempre que o usuário pedir mock, prévia, protótipo, esboço, imagem ou print de uma tela "no NetSuite", "dentro do NetSuite", de um Suitelet, de uma central ou de uma página customizada para demo ou validação com o cliente, mesmo que não fale em header.
metadata:
  author: Raul Semicek Coelho
  version: "1.0.0"
---

# NetSuite Mock

O resultado é uma imagem que parece uma tela real dentro do NetSuite, para demo ou validação com o cliente. O header é sempre o mesmo, e só a área da tela muda.

## 1. Header: use o template

Comece sempre de [assets/template.html](assets/template.html). Não redesenhe o header e não mude cores, alturas ou espaçamentos dele.

Troque só os marcadores:

| Marcador | O que entra | Padrão sem informação |
| --- | --- | --- |
| `{{TITULO_DA_TELA}}` | Título da tela (aparece em `<title>` e `<h1>`) | Nome da funcionalidade pedida |
| `{{INICIAL}}`, `{{CLIENTE_PARTE_1}}`, `{{CLIENTE_PARTE_2}}` | Logo de texto do cliente | `E`, `Empresa`, `Exemplo` |
| `{{USUARIO}}` | Nome do usuário | `Usuário Exemplo` |
| `{{CONTA}} - {{PAPEL}}` | Conta e papel | `Empresa Exemplo - Administrador` |
| `{{CONTEUDO_DA_TELA}}` | Comentário a substituir pelo conteúdo do mock | — |

- **Logo do cliente:** se houver arquivo de logo no projeto ou fornecido pelo usuário, troque o bloco `.ns-client` por `<img>` com 28px de altura. Caso contrário, use o logo de texto.
- **Dados do header:** sempre fictícios. Não use nome de pessoa real nem a conta real do usuário. Pode usar o nome do cliente do projeto na conta (ex.: `Farmácia Exemplo - Financeiro`) quando o mock for para esse cliente.
- **Abas:** mantenha as abas padrão (Atividades … Personalização). Inclua abas customizadas só se o usuário pedir.
- **Badge Sandbox:** mantenha. Remova só se o usuário pedir uma conta de produção.

Referência do padrão (não altere): faixa dourada 10px; barra de cima 56px `#F1EFED`; busca 315×40; navegação 43px `#325C72`, texto `#F8F7FB` 15px semibold; ícones de 48px; item Início ativo `#1A2F3F`; fonte `'Oracle Sans', 'Segoe UI'`. O logo Oracle NetSuite, o badge Sandbox e os ícones são aproximações em CSS e SVG simples.

## 2. Área da tela

- Escreva o conteúdo dentro de `<main class="page">` e os estilos depois do comentário `/* Área da tela */`. Use só HTML e CSS no mesmo arquivo, sem CDN, sem fonte externa e sem JavaScript (a captura é offline).
- Se o projeto tiver design system (`packages/ui`, `DESIGN.md`, `docs/design.md`), siga as cores, raios e componentes dele na área da tela.
- Dados fictícios e plausíveis em português do Brasil: CNPJ `12.345.678/0001-90`, valores `R$ 12.480,00`, datas `dd/mm/aaaa`, nomes como "Drogaria Exemplo Ltda.". Nunca use dados reais de clientes.
- Mantenha o rótulo "Prévia · dados fictícios" ao lado do título.
- A tela tem 1280px de largura. Com 720px de altura, sobram cerca de 610px abaixo do header. Faça o conteúdo principal caber nisso.
- Vários estados (lista, formulário, sucesso, erro): um arquivo HTML por estado, com nome numerado (`01-lista.html`, `02-emitir.html`…).

## 3. Gerar o PNG

Capture com o Edge headless (Windows), a partir da pasta dos arquivos:

```powershell
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"; if (-not (Test-Path $edge)) { $edge = "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" }
$dir = (Get-Location).Path
& $edge --headless=new --disable-gpu --hide-scrollbars --window-size=1280,720 "--screenshot=$dir\01-lista.png" "file:///$($dir -replace '\\','/')/01-lista.html" 2>$null | Out-Null
```

Sem Edge, use o Chrome com os mesmos argumentos, ou o navegador do app com screenshot em 1280×720.

## 4. Conferir antes de entregar

Abra o PNG (ferramenta Read) e confira:

- O header está igual ao template: nenhum texto quebrou linha (bloco do usuário, abas), e a busca mantém a largura.
- Nada da área da tela foi cortado nem ficou sobreposto.
- Não aparece nenhum marcador `{{...}}` na imagem nem no HTML.

Corrija e recapture até passar. Entregue o PNG e o HTML, e diga onde ficaram.
