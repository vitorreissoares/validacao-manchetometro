<p align="center"><img src="app/logo.png" width="96" alt=""></p>

# Sorter

Aplicativo de computador para **categorizar textos**: cada validador instala o Sorter, carrega a base em CSV, categoriza um texto
por vez com as orientações da pesquisa sempre à direita, pode pedir a uma **IA** (com a própria chave de API) que categorize e, no fim,
escolhe as colunas e exporta o CSV.

O projeto vem configurado para o **Manchetômetro** (valência de Jair Bolsonaro e do Governo Federal em editoriais), mas colunas,
atores, valências e orientações podem ser ajustados no próprio aplicativo para outros projetos.

## Instalar

Baixe o instalador do seu sistema na página **[Releases](https://github.com/vitorreissoares/validacao-manchetometro/releases/latest)**:

| Sistema | Arquivo | Como instalar |
|---|---|---|
| **Windows** | `Sorter-…-win-x64.exe` | Abra o arquivo. Se aparecer "O Windows protegeu o computador", clique em **Mais informações → Executar assim mesmo**. |
| **Mac com chip Apple** (M1, M2, M3…) | `Sorter-…-mac-arm64.dmg` | Abra o `.dmg` e arraste o Sorter para **Aplicativos**. Na primeira vez, clique no Sorter com o botão direito → **Abrir** → **Abrir**. |
| **Mac com Intel** | `Sorter-…-mac-x64.dmg` | Igual ao anterior. |
| **Linux** | `.AppImage` ou `.deb` | `.AppImage`: dê permissão de execução e abra. `.deb` (Ubuntu/Debian): `sudo apt install ./Sorter-…-linux-amd64.deb`. |

Os avisos aparecem porque o programa não tem certificado pago da Microsoft ou da Apple. O conteúdo é este repositório.

## Usar

1. **Abra o Sorter**, digite seu nome e escolha o arquivo `.csv` (ou arraste-o para a janela).
   Para experimentar, use o menu **Arquivo › Abrir base de exemplo**.
   Um CSV exportado antes pelo Sorter também serve, para continuar de onde parou.
   Se houver um trabalho salvo, a tela inicial oferece **Continuar** ou **Excluir** (exporte o CSV antes de excluir).
2. A base abre direto na aba **Categorizar**. Para ajustar o projeto, clique na **engrenagem ⚙** no topo (Configuração):
   - **Projeto:** nome. **Salvar configuração (.json)** gera um arquivo para enviar aos outros validadores, que o carregam em **Abrir configuração (.json)**. Assim todos usam os mesmos atores, valências e orientações.
   - **Colunas a classificar:** colunas cujo conteúdo o validador lê e que são enviadas à IA. A primeira marcada aparece como título. Dá para criar uma coluna vazia (ex.: `texto`) e colar o conteúdo na tela de categorização.
   - **Informações exibidas:** colunas mostradas como etiquetas acima do texto (veículo, data, link…). Endereços viram botões de abrir; o resto copia ao clicar.
   - **Atores:** para cada ator, o validador responde se está presente e, se estiver, a valência. Cada ator gera as colunas `prefixo_presente` e `prefixo_valencia` (ex.: `bolsonaro_presente`, `bolsonaro_valencia`). Inclua, renomeie ou remova atores.
   - **Valências:** opções, cores e descrições (a descrição aparece ao passar o mouse e orienta a IA).
   - **Termos em destaque:** palavras marcadas em amarelo no título e no texto durante a classificação. O padrão do Manchetômetro é Bolsonaro, Jair, presidente, Governo Federal e governo. Maiúsculas e minúsculas tanto faz, e vale a palavra inteira (para "presidentes", inclua o plural). Inclua vários de uma vez, separados por vírgula.
   - **Orientações da pesquisa:** aparecem à direita em todas as telas e são as instruções da IA. Use `# Título`, `- item` e `**negrito**`, ou importe um `.txt`.
3. **Categorizar:** presença e valência de cada ator, além de dúvida e observações.
   - O botão só salva quando tudo está respondido. Ao salvar, o Sorter já abre o próximo texto a analisar
     (o próximo pendente ou categorizado pela IA, na ordem da base).
   - **← / →** navegam entre os textos e **Ctrl + Enter** salva.
   - **✦ Categorizar com IA** preenche o formulário com as respostas da IA (sublinhado roxo) e mostra a justificativa dela.
     Confira e salve: se você salvar sem mudar nada, a coluna `IA` fica "Sim"; se mudar alguma resposta, fica "Não".
4. **Lista:** todos os textos, com filtros (pendentes, categorizados pela IA, categorizados por pessoa, com dúvida) e busca.
5. **API:** a chave da sua IA, o modelo, e a categorização da base inteira (veja abaixo).
6. **Exportar CSV:** abre a lista de colunas, agrupadas em base, categorização e controle (avaliador, data e `IA`). Desmarque as que não devem ficar no arquivo e salve.
   O Sorter lembra a escolha da próxima vez.

O progresso fica salvo no computador automaticamente. Mesmo assim, exporte o CSV ao terminar cada sessão.

## IA: chave de API de cada validador

Na aba **API**, cada pessoa escolhe o provedor e informa a **própria chave de API**. O uso é cobrado na conta dessa chave.

- **OpenRouter** (padrão): dá acesso a **qualquer modelo** disponível no OpenRouter (GPT, Gemini, Llama, DeepSeek, Mistral, Claude…).
  Crie a chave em [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys). No campo **Modelo**, digite parte do nome
  para buscar na lista (ela vem do próprio OpenRouter, com preço por milhão de tokens e tamanho do contexto), ou cole o id do
  modelo como aparece no site (ex.: `openai/gpt-4o`, `google/gemini-2.5-pro`, `anthropic/claude-sonnet-4.5`).
- **Anthropic**: modelos Claude direto na Anthropic, com chave criada em [platform.claude.com](https://platform.claude.com/settings/keys).
  Modelos: Claude Opus 5.5 (o mais preciso), Claude Sonnet 5.5 (mais rápido, custo menor) ou Claude Haiku 5.5 (o mais barato).

O botão **Testar chave** confere se a chave funciona (no OpenRouter, mostra também o crédito usado e o limite).
Cada provedor tem sua chave. Se "lembrar neste computador" estiver marcado, elas ficam guardadas criptografadas pelo sistema
e cada uma só é enviada ao seu provedor.

- **Categorizar com IA:** categoriza os textos ainda não categorizados (ou também refaz os que a IA já fez), em paralelo, com botão **Parar**.
- As respostas da IA vão **direto para as mesmas colunas** da categorização (`…_presente`, `…_valencia`).
  Textos categorizados por uma pessoa nunca são alterados pela IA.
- A coluna **`IA`** registra quem categorizou cada texto: **Sim** quando foi a IA, **Não** quando foi uma pessoa
  (vazia nos textos ainda não categorizados). É a única coluna nova ligada à IA.
- Para revisar o que a IA fez, filtre "Categorizados pela IA" na aba Lista. Ao abrir um desses textos, salvar sem mudar mantém
  `IA` = Sim; mudar alguma resposta passa para Não.
- Trabalhos salvos nas versões anteriores (com colunas `ia_…`) são convertidos automaticamente ao abrir.

> A base do Manchetômetro tem só o **título** dos editoriais. Com pouco conteúdo, a IA acerta menos (o Sorter avisa).
> Inclua o texto completo numa coluna do CSV ou cole-o na tela de categorização.

Detalhes técnicos:
- A chamada à API é feita pelo programa (não pela janela).
- A resposta é um JSON montado a partir dos atores e valências configurados. As orientações vão no prompt de sistema.
- **OpenRouter:** o Sorter pede saída estruturada (`response_format` com JSON Schema). Se o modelo não aceitar, repete o pedido
  só com a instrução de responder em JSON e lê a resposta com tolerância (ignora blocos de código, maiúsculas e acentos).
  Modelos pequenos podem errar o formato: nesse caso o texto fica sem categorização e o erro aparece na tela.
- **Anthropic:** SDK oficial, saída estruturada com esforço `medium` e prompt de sistema em cache. No Opus e no Sonnet, o
  fallback do lado do servidor (`fallbacks: "default"`) passa o texto a outro modelo se o escolhido se recusar a categorizá-lo.

## Vários validadores

Cada pessoa trabalha no próprio computador. Um caminho simples:

1. O coordenador ajusta a configuração e a salva em `.json`.
2. Envia a base (ou uma parte dela) e o `.json` a cada validador.
3. Cada validador abre a base, carrega a configuração, categoriza e exporta o CSV.
4. O coordenador junta os CSVs.

## Para desenvolver

```bash
npm install
```

```bash
npm start
```

| Arquivo | O que é |
|---|---|
| `main.js`, `preload.js` | Programa (Electron): janela, arquivos, chaves de API e chamadas à IA (OpenRouter e Anthropic) |
| `app/` | Interface: `index.html`, `estilo.css`, `app.js` (configuração padrão no topo), `logo.png` |
| `build/icon.png` | Ícone do aplicativo |
| `build/testar.js` | Teste do programa montado (usado no GitHub Actions) |
| `dados/base.csv` | Base de exemplo (120 editoriais), incluída no instalador |
| `.github/workflows/instaladores.yml` | Monta os instaladores e publica em Releases |

**Nova versão:** mude `"version"` em `package.json` (ex.: `1.0.0` → `1.1.0`) e envie para a `main`.
O GitHub Actions monta os instaladores (Windows, Mac e Linux) e os publica em Releases em cerca de 10 minutos.
