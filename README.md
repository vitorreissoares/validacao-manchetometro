<p align="center"><img src="app/logo.png" width="96" alt=""></p>

# Sort

Programa de computador de **apoio à classificação e à validação de textos por pesquisadores**. Cada pesquisador instala o Sort,
carrega a base (CSV ou planilha do Google Drive), define os critérios da pesquisa (atores e valências, categorias do texto e os
prompts da IA), classifica um texto por vez com as orientações sempre à direita e, se quiser, pede a uma **IA** (com a própria chave
de API) que classifique. Um segundo pesquisador pode abrir a base já classificada e **validar** cada texto. No fim, exporta o CSV.

Cada projeto começa sem critérios: eles são definidos na página **Início**, de acordo com a pergunta de pesquisa.
O **Manchetômetro** (valência de Jair Bolsonaro e do Governo Federal em editoriais) fica disponível como modelo.

## Instalar

Baixe o instalador do seu sistema na página **[Releases](https://github.com/vitorreissoares/validacao-manchetometro/releases/latest)**:

| Sistema | Arquivo | Como instalar |
|---|---|---|
| **Windows** | `Sort-…-win-x64.exe` | Abra o arquivo. Se aparecer "O Windows protegeu o computador", clique em **Mais informações → Executar assim mesmo**. |
| **Mac com chip Apple** (M1, M2, M3…) | `Sort-…-mac-arm64.dmg` | Abra o `.dmg` e arraste o Sort para **Aplicativos**. Na primeira vez, clique no Sort com o botão direito → **Abrir** → **Abrir**. |
| **Mac com Intel** | `Sort-…-mac-x64.dmg` | Igual ao anterior. |
| **Linux** | `.AppImage` ou `.deb` | `.AppImage`: dê permissão de execução e abra. `.deb` (Ubuntu/Debian): `sudo apt install ./Sort-…-linux-amd64.deb`. |

Os avisos aparecem porque o programa não tem certificado pago da Microsoft ou da Apple. O conteúdo é este repositório.

O aplicativo se chamava **Sorter** até a versão 1.0.6. O Sort usa os mesmos dados (trabalho salvo e chaves): no Windows e no Linux
o instalador novo substitui o antigo; no Mac, depois de instalar o Sort, apague o "Sorter" de **Aplicativos**.

## Usar

1. **Início:** digite seu nome e escolha o arquivo `.csv` (ou arraste-o para a janela), ou cole o link de uma planilha do Google Drive (veja abaixo).
   O arquivo pode estar **sem classificação**, para classificar, ou **já classificado**, para validar.
   Para experimentar, use o menu **Arquivo › Abrir base de exemplo** (abre com o modelo Manchetômetro).
   Cada base aberta vira um **trabalho** separado: abrir uma nova não apaga as outras. Em **Seus trabalhos**, cada um tem **Abrir**,
   **⚙ Configurar** e **Excluir** (exporte o CSV antes de excluir). Dá para alternar entre eles a qualquer momento pelo **⌂ Início**.
2. Com a base aberta, o Início mostra o trabalho aberto e o botão **⚙ Configuração da pesquisa**, que abre e fecha os critérios
   (eles já vêm abertos quando a base ainda não tem perguntas). As mudanças valem na hora.
   - **Copiar os critérios de outro trabalho** reaproveita a configuração de um trabalho que já está na lista.
   - **Projeto:** nome e modo de trabalho: **Classificar** ou **Validar** (conferir classificações já feitas). **Salvar configuração (.json)**
     gera um arquivo para enviar à equipe, que o carrega em **Abrir configuração (.json)**. Também há **Usar modelo: Manchetômetro** e **Começar do zero**.
   - **Colunas com o conteúdo a classificar:** o que o pesquisador lê e o que vai para a IA. A primeira marcada aparece como título.
     Dá para criar uma coluna vazia (ex.: `texto`) e colar o conteúdo na tela de categorização.
   - **Informações exibidas:** colunas mostradas como etiquetas acima do texto (veículo, data, link…).
   - **Atores e valências:** para cada ator, o pesquisador responde se está presente e, se estiver, a valência. Ao incluir um ator, o Sort cria
     na hora as colunas `prefixo_presente` e `prefixo_valencia` (na base e, se estiver ligada, na planilha do Google). Valências: nome, cor e
     descrição. **Prompt para a IA: presença e valência** diz à IA como decidir.
   - **Categorias do texto:** perguntas sobre o texto como um todo (tema, enquadramento, tipo…), cada uma com suas opções, descrições e o
     **prompt para a IA** daquela categoria. Cada categoria vira uma coluna. Se a coluna já existir na base, as opções vêm dos valores dela.
     Com **Um texto pode ter mais de uma opção desta categoria** marcado (o padrão), o pesquisador e a IA podem escolher várias opções;
     elas ficam na mesma coluna, separadas por `; ` (ex.: `Economia; Saúde`).
   - **Termos em destaque:** palavras marcadas em amarelo no título e no texto (palavra inteira, sem diferenciar maiúsculas).
   - **Orientações gerais:** aparecem à direita durante a classificação e também orientam a IA. Em branco, o Sort mostra um resumo dos critérios.
   - Ao abrir um arquivo já classificado, o Sort reconhece os atores pelas colunas `…_presente`/`…_valencia` e sugere o modo **Validar**.
3. **Começar a classificar** (ou **Começar a validar**) abre a aba **Categorizar**: presença e valência de cada ator, as categorias, dúvida e observações.
   - O botão só salva quando tudo está respondido. Ao salvar, o Sort já abre o próximo texto a analisar.
   - **← / →** navegam entre os textos e **Ctrl + Enter** salva.
   - **✦ Categorizar com IA** preenche o formulário com as respostas da IA (sublinhado roxo) e mostra a justificativa dela.
     Confira e salve: se você salvar sem mudar nada, a coluna `IA` fica "Sim"; se mudar alguma resposta, fica "Não".
   - **Validação:** o formulário vem com a classificação anterior. **Validar e próximo** registra `validador`, `validado_em` e `validacao`:
     "Confirmada", "Corrigida: coluna (antes → depois)" ou "Classificada na validação" (texto que estava sem classificação).
4. **Lista:** todos os textos, com filtros (pendentes, pela IA, por pessoa, com dúvida e, na validação, a validar e validados) e busca.
5. **IA:** a chave da sua IA, o modelo e a classificação da base inteira (veja abaixo).
6. **Exportar CSV:** abre a lista de colunas, agrupadas em base, categorização e controle (avaliador, data, `IA` e validação). Desmarque as que não devem ficar no arquivo e salve.

O progresso fica salvo no computador automaticamente, um arquivo por trabalho na pasta `trabalhos` dos dados do Sort.
Mesmo assim, exporte o CSV ao terminar cada sessão.

## IA: chave de API de cada validador

Na aba **IA**, cada pessoa escolhe o provedor e informa a **própria chave de API**. O uso é cobrado na conta dessa chave.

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

> A base do Manchetômetro tem só o **título** dos editoriais. Com pouco conteúdo, a IA acerta menos (o Sort avisa).
> Inclua o texto completo numa coluna do CSV ou cole-o na tela de categorização.

Detalhes técnicos:
- A chamada à API é feita pelo programa (não pela janela).
- A resposta é um JSON montado a partir dos atores e valências configurados. As orientações vão no prompt de sistema.
- **OpenRouter:** o Sort pede saída estruturada (`response_format` com JSON Schema). Se o modelo não aceitar, repete o pedido
  só com a instrução de responder em JSON e lê a resposta com tolerância (ignora blocos de código, maiúsculas e acentos).
  Modelos pequenos podem errar o formato: nesse caso o texto fica sem categorização e o erro aparece na tela.
- **Anthropic:** SDK oficial, saída estruturada com esforço `medium` e prompt de sistema em cache. No Opus e no Sonnet, o
  fallback do lado do servidor (`fallbacks: "default"`) passa o texto a outro modelo se o escolhido se recusar a categorizá-lo.

## Google Drive: classificar direto na nuvem

Na tela inicial, em **☁ Ou classifique direto no Google Drive**, cole o link e clique em **Abrir**. Para ligar uma planilha (uma vez por planilha):

1. Abra a base no Google Drive como **Planilha Google** (se for .csv ou .xlsx: Arquivo › Salvar como Planilhas Google).
2. Na planilha: **Extensões › Apps Script**. Apague o que houver, cole o código do Sort (botão **Copiar código** no app,
   ou o arquivo [`app/nuvem.gs`](app/nuvem.gs)) e salve.
3. **Implantar › Nova implantação** › tipo **App da Web**. Em "Quem pode acessar", escolha **Qualquer pessoa**. Implante e autorize.
4. Copie o **URL do App da Web** (termina em `/exec`) e cole no Sort.

- Cada categorização é gravada na hora na planilha (aba `base` ou, se não houver, a aba com mais linhas). As colunas que faltam
  (`…_presente`, `…_valencia`, `avaliador`, `categorizado_em`, `IA`…) são criadas no fim da planilha.
- O topo mostra **☁ salvo na planilha**. Clique nele para trazer o que outros validadores gravaram (o Sort também faz isso a cada 2 minutos).
  Sem internet, o Sort guarda as alterações e envia quando a conexão voltar ou na próxima vez que você clicar em **Continuar**.
- Planilha ligada antes da versão 1.2.0: o script antigo continua funcionando, mas só cria a coluna de um ator ou categoria novo
  quando a primeira resposta é gravada. Para criar as colunas na hora, cole o código novo no Apps Script e, em **Implantar ›
  Gerenciar implantações**, edite a implantação e escolha **Nova versão** (o link `/exec` continua o mesmo).
- Vários validadores podem usar o mesmo link ao mesmo tempo. Quem tem o link pode ler e alterar a planilha: não o divulgue fora da equipe.
- Com o link comum de uma planilha ou arquivo compartilhado ("qualquer pessoa com o link"), o Sort só lê a base:
  o trabalho fica no computador e você exporta o CSV no fim.

## Vários validadores

Com a planilha no Google Drive (acima), todos trabalham na mesma base. Sem ela, cada pessoa trabalha no próprio computador:

1. O coordenador define os critérios e os salva em `.json`.
2. Envia a base (ou uma parte dela) e o `.json` a cada pesquisador.
3. Cada pesquisador abre a base, carrega a configuração, classifica e exporta o CSV.
4. Para a validação, o segundo pesquisador abre o CSV classificado, carrega a mesma configuração, escolhe **Validar** e exporta o resultado.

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
| `app/` | Interface: `index.html`, `estilo.css`, `app.js` (configuração padrão no topo), `logo.png`; `nuvem.gs` é o código que vai na planilha do Google |
| `build/icon.png` | Ícone do aplicativo |
| `build/testar.js` | Teste do programa montado (usado no GitHub Actions) |
| `dados/base.csv` | Base de exemplo (120 editoriais), incluída no instalador |
| `.github/workflows/instaladores.yml` | Monta os instaladores e publica em Releases |

**Nova versão:** mude `"version"` em `package.json` (ex.: `1.0.0` → `1.1.0`) e envie para a `main`.
O GitHub Actions monta os instaladores (Windows, Mac e Linux) e os publica em Releases em cerca de 10 minutos.
