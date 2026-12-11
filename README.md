# Validação Manchetômetro

Ambiente para categorizar editoriais (O Globo, Folha de São Paulo e Estadão), com várias pessoas trabalhando ao mesmo tempo.
Adaptado do validador compartilhado do projeto [Radar](https://github.com/vitorreissoares/Radar).

Tudo fica numa **Planilha Google** do seu Drive. Um **Apps Script** ligado a ela publica uma página (o "App da Web"), e
cada pesquisador abre essa página pelo link, digita o nome e categoriza **um texto por vez**:

| Pergunta | Respostas | Colunas na planilha |
|---|---|---|
| Jair Bolsonaro está presente no texto? | Sim / Não | `bolsonaro_presente` |
| ↳ se sim, valência | Favorável / Neutra / Contrária / Ambivalente | `bolsonaro_valencia` |
| O Governo Federal está presente no texto? | Sim / Não | `gf_presente` |
| ↳ se sim, valência | Favorável / Neutra / Contrária / Ambivalente | `gf_valencia` |
| Tenho dúvida sobre este texto | interruptor | `duvida` (`Sim` ou vazio) |
| Observações | texto livre | `observacoes` |

O que a página oferece:

- **Orientações sempre à vista**, ao lado do texto. Elas vêm da aba `orientacoes` da planilha.
- **Sem conflito entre pesquisadores:** cada texto fica reservado por 20 minutos para quem o abriu. Duas pessoas nunca recebem o mesmo texto ao mesmo tempo.
- **Não dá para salvar pela metade:** o botão só libera quando presença e valência dos dois objetos estão respondidas (o servidor confere de novo).
- **Pular:** devolve o texto à fila e mostra o próximo. Os textos pulados voltam no fim.
- **Minhas categorizações:** lista do que você já fez, com busca (digite `dúvida` para ver só os marcados) e botão **Revisar** para corrigir.
- **Link ou referência do acervo:** se a coluna `link` tem um endereço, aparece o botão **Abrir texto original**; se tem um código (ex.: `GLO 2020-05-11 002`), ele aparece com um botão **Copiar**.
- **Texto completo (opcional):** se a aba `base` tiver uma coluna `texto`, o conteúdo aparece na página.
- Progresso geral e de cada pessoa no topo; **Ctrl + Enter** salva.

## Como montar (uma vez só, cerca de 10 minutos)

1. **Crie a planilha.** No Google Drive, crie uma Planilha Google nova.
2. **Importe a base.** **Arquivo → Importar → Fazer upload** e envie [`dados/base.csv`](dados/base.csv), escolhendo **Inserir nova página**.
   Renomeie a nova aba para **`base`** (exatamente assim).
3. **Cole o código.** Na planilha, abra **Extensões → Apps Script**.
   - Apague o conteúdo de `Código.gs` e cole o de [`apps_script/Codigo.gs`](apps_script/Codigo.gs).
   - Clique em **+ → HTML**, dê o nome **`Validador`** e cole o conteúdo de [`apps_script/Validador.html`](apps_script/Validador.html).
   - Salve (ícone de disquete).
4. **Prepare a planilha.** Volte à planilha e recarregue a página. Aparece o menu **Validador**. Clique em
   **Validador → Preparar planilha** (o Google pede autorização na primeira vez). Isso:
   - acrescenta à aba `base` as colunas de controle (`avaliador`, `categorizado_em`, `reservado_por`, `reservado_em`);
   - coloca listas suspensas nas colunas de categorização, para edições feitas direto na planilha;
   - cria a aba **`orientacoes`** com um modelo.
5. **Cole as orientações.** Substitua o conteúdo da aba `orientacoes` pelas orientações da pesquisa:
   - **coluna A**: termo ou título; **coluna B**: explicação;
   - uma linha que começa com `#` na coluna A vira título de seção (ex.: `# Valências`);
   - uma linha só com texto vira parágrafo.

   O validador mostra o que estiver nessa aba, então dá para ajustar as orientações a qualquer momento.
6. **Publique.** No Apps Script: **Implantar → Nova implantação → tipo App da Web**, com
   **Executar como: Eu** e **Quem pode acessar: Qualquer pessoa** (ou "Qualquer pessoa com conta do Google").
   Copie o link que termina em `/exec` e envie aos pesquisadores.

> **Código de acesso (opcional):** para que só quem tem o código consiga entrar, preencha `CODIGO_ACESSO` no topo do
> `Codigo.gs` (ex.: `const CODIGO_ACESSO = 'editoriais2020';`) e publique uma nova versão (passo abaixo).

## Acompanhar e exportar

- **Validador → Ver andamento:** quantos textos foram categorizados, quantos têm dúvida e quanto cada pessoa fez.
- **Validador → Liberar todas as reservas:** solta textos presos com alguém que fechou a página (as reservas também expiram sozinhas em 20 minutos).
- Os resultados ficam na própria aba `base`. Para exportar: **Arquivo → Fazer download → CSV** (com a aba `base` aberta) ou **Excel**.
- Para revisar os textos com dúvida, use um filtro na coluna `duvida` da planilha.

## Mudar perguntas ou opções

Tudo fica no topo do `Codigo.gs`:

- `VALENCIAS`: nomes, cores e dicas das opções de valência;
- `OBJETOS`: os objetos avaliados (nome, pergunta e colunas de presença e valência). Para incluir outro objeto,
  acrescente uma linha; as colunas novas são criadas sozinhas na aba `base`;
- `RESERVA_MINUTOS`, `CODIGO_ACESSO`, nomes das abas.

Depois de mudar o código, publique uma nova versão: **Implantar → Gerenciar implantações → ✏️ editar → Versão: Nova versão → Implantar**.
O link continua o mesmo.

## Arquivos

| Arquivo | O que é |
|---|---|
| `apps_script/Codigo.gs` | Servidor: fila, reservas, gravação na planilha, menu **Validador** |
| `apps_script/Validador.html` | Página que os pesquisadores usam |
| `dados/base.csv` | Base com os 120 editoriais a categorizar |
