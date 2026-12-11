# Validação Manchetômetro

Página para categorizar editoriais (O Globo, Folha de São Paulo e Estadão), publicada pelo **GitHub Pages**:
você carrega o `base.csv`, categoriza cada texto num ambiente amigável, pode pedir à **inteligência artificial**
uma sugestão para cada texto ou para a base inteira, e exporta o CSV com tudo preenchido.

**Endereço:** https://vitorreissoares.github.io/validacao-manchetometro/

Não há servidor: tudo roda no navegador. A base e o progresso ficam salvos **no navegador de quem está usando**.
O único dado que sai do computador é o texto enviado à IA, e só quando ela é usada.

## Como usar

1. **Abra a página**, digite seu nome e carregue o CSV, clicando na área indicada ou arrastando o arquivo.
   Para experimentar, use o link "usar a base de exemplo" (o arquivo [`dados/base.csv`](dados/base.csv)).
2. **Orientações:** na aba **Orientações**, cole as orientações da pesquisa (por exemplo, a primeira aba da planilha) ou importe um `.txt`.
   Elas aparecem ao lado de cada texto e são as instruções que a IA segue. Use `# Título` para seções, `- item` para listas e `**negrito**`.
3. **Categorizar:** para cada texto, responda se **Jair Bolsonaro** e o **Governo Federal** estão presentes e, se estiverem, a **valência**
   (Favorável, Neutra, Contrária ou Ambivalente). Marque **dúvida** e escreva **observações** quando precisar.
   - O botão só salva quando tudo está respondido. Depois de salvar, a página passa ao próximo texto pendente.
   - **← / →** navegam entre os textos e **Ctrl + Enter** salva.
   - Se a coluna `link` tem um endereço, aparece **Abrir texto original**. Se tem um código do acervo (ex.: `GLO 2020-05-11 002`), aparece com um botão **Copiar**.
   - O campo **Texto do editorial** guarda o texto colado. Ele vai para a coluna `texto` do CSV e é o que a IA lê.
4. **Lista:** mostra todos os textos com filtros (pendentes, sugeridos pela IA, validados, com dúvida, humano ≠ IA) e busca. Clique numa linha para abri-la.
5. **Exportar CSV** (no topo): baixa a base com todas as colunas. Para continuar depois ou em outro computador, carregue esse CSV de novo.

## Categorização por IA (opcional)

Na aba **Inteligência artificial**:

- Informe uma **chave da API da Anthropic**, que pode ser criada em [platform.claude.com](https://platform.claude.com/settings/keys).
  A chave fica só no navegador (e some ao fechar a aba, a menos que você marque "lembrar") e é enviada apenas à API da Anthropic.
  O uso é cobrado na conta dessa chave.
- Escolha o modelo: **Claude Opus 5.5** (padrão, o mais preciso), **Claude Sonnet 5.5** ou **Claude Haiku 5.5** (o mais barato).
- **✦ Sugerir com IA**, na aba Categorizar, pede a sugestão de um texto. **✦ Categorizar com IA**, na aba IA, roda a base inteira (ou só os textos ainda sem sugestão), com botão **Parar**.
- Cada sugestão traz presença, valência, **confiança** (alta, média ou baixa) e uma **justificativa** curta. Elas ficam nas colunas `ia_…` e **não** substituem a categorização humana:
  - ao abrir um texto com sugestão, o formulário já vem pré-preenchido (marcado com sublinhado roxo) e a pessoa confere e salva;
  - ou use **Aceitar sugestões da IA** para validar em bloco. O avaliador fica registrado como "Nome (aceitou IA)".
- **Concordância entre humano e IA:** percentual de acerto e kappa de Cohen, por objeto, calculados sobre os textos validados por uma pessoa que também têm sugestão da IA.

> **Importante:** a base atual tem só o **título** de cada editorial. Sem o texto completo, a IA categoriza pelo título,
> e a sugestão tende a ser bem menos confiável (a página avisa). Para melhores resultados, inclua uma coluna `texto` no CSV
> ou cole o texto de cada editorial na página.

Detalhes técnicos: a página chama a API com o SDK oficial da Anthropic (`vendor/anthropic-sdk.min.js`, versão 1.20.0, empacotado para navegador),
com saída estruturada (JSON Schema), esforço `medium` e, no Opus e no Sonnet, o fallback do lado do servidor (`fallbacks: "default"`), que passa o texto a outro modelo se o escolhido se recusar a categorizá-lo.
As orientações vão no prompt de sistema, com cache.

## Colunas do CSV exportado

As colunas originais da base, mais:

| Coluna | Conteúdo |
|---|---|
| `bolsonaro_presente`, `gf_presente` | `Sim` / `Não` |
| `bolsonaro_valencia`, `gf_valencia` | `Favorável` / `Neutra` / `Contrária` / `Ambivalente` (vazio quando ausente) |
| `duvida`, `observacoes` | `Sim` ou vazio; texto livre |
| `avaliador`, `categorizado_em` | quem validou e quando (UTC) |
| `texto` | texto do editorial, se colado ou já presente na base |
| `ia_bolsonaro_presente` … `ia_gf_valencia` | sugestão da IA |
| `ia_confianca`, `ia_justificativa`, `ia_modelo`, `ia_em` | detalhes da sugestão |

O separador do CSV de entrada (vírgula ou ponto e vírgula) é mantido na exportação, e o arquivo sai em UTF-8 com BOM, para abrir certo no Excel.

## Vários pesquisadores

Como não há servidor, cada pessoa trabalha no próprio navegador. Uma forma simples de dividir o trabalho:
divida a base em arquivos (por veículo ou por faixa de números), distribua-os e depois junte os CSVs exportados.

## Publicação (GitHub Pages)

Em **Settings → Pages**, escolha **Deploy from a branch**, branch **`main`**, pasta **`/ (root)`**.
Cada envio à branch `main` atualiza a página em cerca de 1 minuto.

## Ajustes

No topo de [`app.js`](app.js) ficam `OBJETOS` (objetos avaliados e nomes das colunas), `VALENCIAS` (opções, cores e dicas), `MODELOS` e o modelo de orientações.

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html`, `estilo.css`, `app.js` | A página |
| `vendor/anthropic-sdk.min.js` | SDK da Anthropic para navegador |
| `dados/base.csv` | Base de exemplo com os 120 editoriais |
