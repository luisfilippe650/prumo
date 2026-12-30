# Guia de uso

Este guia explica como o Prumo pensa e como usar cada parte. Para instalar, veja o [README](../README.md).

## Como o Prumo pensa

- **Mês a mês.** Tudo é calculado por mês (`dez/2026`). A **sobra** de um mês é: rendas, mais o que você vai receber de outras pessoas, menos as faturas das parcelas, menos os gastos fixos.
- **Acumulado.** É o saldo que você tinha mais as sobras de cada mês até o mês que está olhando. Mostra para onde seu dinheiro vai se nada mudar.
- **Parcelas.** Uma compra de 6 parcelas de R$ 100 que começou em outubro cai em outubro, novembro, dezembro, janeiro, fevereiro e março. O Prumo mostra em qual parcela você está e quando termina.
- **Valores em centavos.** Internamente tudo é número inteiro de centavos, para nunca haver erro de arredondamento. Quando uma compra é dividida e sobra um centavo, o centavo fica com você.

## As telas

### Resumo

A sobra do mês em destaque, o acumulado e a conta que leva a ele. Use as setas para navegar entre os meses. Mais abaixo, o bloco **Cartões** mostra a fatura de cada cartão no mês e quanto ainda falta pagar; "Escolher cartões" define quais aparecem.

No mês corrente, abaixo do acumulado, aparece **quanto dá para gastar por dia** até o fim do mês: a sobra dividida pelos dias que faltam (contando hoje). Na aba **Ubuntu** você pode mostrar esse valor no painel do GNOME.

Se alguém está devendo parcelas de meses que já passaram, aparece um aviso: esse valor atrasado **não entra** na sobra até ser pago.

Se você definiu limites por categoria (veja **Cadastros**), o bloco **Orçamento por categoria** mostra quanto de cada limite já foi usado no mês: verde até 80%, laranja de 80% a 100% e vermelho acima disso.

**Salvar em PDF** (no alto) gera um PDF A4 do resumo do mês que está na tela, no lugar que você escolher. Fácil de guardar ou mandar para alguém.

### Compras

As compras parceladas, com categoria, conta, valor da parcela, parcela atual ("3 de 6" ou "Começa em jan/2027" ou "Concluída") e mês do fim. "Marcar paga" registra o pagamento da parcela do mês.

Personalize a tabela com a barra no alto:

- **Filtrar** digitando (ignora acentos e maiúsculas).
- **Ordenar** pela lista ou clicando no cabeçalho da coluna.
- **Colunas**: mostrar, esconder e mudar a ordem.
- **Salvar visão**: guarda a combinação com um nome, para voltar a ela depois. "Restaurar" volta ao padrão.

**Repetir todo mês**: ao lado de cada compra, transforma o gasto em um gasto fixo mensal a partir do mês seguinte (com a mesma categoria). Serve para assinaturas e contas que se repetem; você acha e edita o lançamento em **Cadastros**.

**Importar extrato** (no fim da página): escolha o extrato do banco (OFX) ou um CSV com colunas de data, descrição e valor. O Prumo mostra todas as linhas para você revisar, desmarca entradas e compras que já estão cadastradas e só grava o que você marcar, como compras à vista na conta escolhida. Cada linha vem com uma **categoria sugerida**: o app aprende com as compras que você já categorizou (mesma marca, mesma categoria) e reconhece estabelecimentos comuns (Uber, iFood, Netflix, farmácias, supermercados…) quando você tem uma categoria com o nome certo. Sem palpite, fica "Sem categoria", e você troca na própria linha. Os CSVs de Nubank, Inter, C6 e Mercado Pago (e OFX de qualquer banco) são reconhecidos, inclusive com título antes da tabela ou colunas separadas de entrada e saída. Em faturas de cartão os gastos costumam vir positivos: a opção "gastos são valores positivos" cuida disso. O arquivo é lido no próprio computador e não é enviado a lugar nenhum.

### Posso comprar?

Digite o preço de algo que você quer comprar e veja se cabe: o Prumo simula a compra nos próximos 12 meses, com as suas rendas, gastos fixos e parcelas, e responde **Pode comprar**, **Dá, mas fica apertado** (a sobra de algum mês cai abaixo de 10% da renda) ou **Melhor não assim** (algum mês passaria a fechar no vermelho). A tabela compara 1x, 3x, 6x, 10x e 12x e mostra o pior mês de cada uma; clique no número de parcelas para ver o detalhe. Nada é gravado.

### A receber

Cada pessoa que te deve, com as parcelas (pendente, pago ou atrasado) e uma situação geral: **Em dia**, **Atrasado** ou **Quitado**. Clique numa parcela para marcá-la como recebida, e de novo para desfazer.

Quando você cadastra uma compra e escolhe dividir com alguém, o Prumo cria o valor a receber ligado a ela. Apagar a compra apaga também o valor a receber.

### Saúde

Mostra quanto da renda do mês já está comprometida (faturas e gastos fixos), com o nível do mês: saudável (até 70%), atenção (70% a 90%) ou crítico (a partir de 90% ou sobra negativa). Traz também a parte da renda que sobra, quanto as parcelas pesam, quantos meses o acumulado cobre e os gastos dos últimos meses. No topo, **Sugestões para melhorar** aponta a causa e o caminho, em ordem de gravidade: parcelamentos pesando 30% da renda ou mais, gastos fixos acima de 50%, uma categoria com mais de 35% dos gastos, um cartão com mais de 60% das faturas, mês 15% acima da média, reserva menor que um mês, valores a receber atrasados e, como boa notícia, parcelamentos que terminam logo. São regras fixas e explicáveis, calculadas no seu computador. A seção **O que mais pesou** compara o mês com a média dos 3 anteriores e aponta as categorias e cartões que passaram da média, o que começou neste mês e as maiores parcelas. Na aba **Claude** há pedidos prontos para o Claude transformar esses números num plano.

### Gráficos

Os gráficos são **interativos**: passe o mouse para destacar e **clique numa barra ou ponto** (ou use Tab e Enter) para abrir os detalhes daquele mês, com rendas, faturas, gastos fixos, parte da renda gasta, sobra, acumulado e o peso de cada categoria. Clicar numa categoria ou cartão mostra a participação dela no mês.

Com **Escolher gráficos** você liga e desliga o que aparece. Vêm ligados o acumulado (linha), o total das faturas por mês, os gastos por categoria e a tabela mês a mês. Dá para acrescentar: gastos por mês (faturas e fixos), parte da renda gasta por mês, faturas por cartão e um **gráfico personalizado**, em que você escolhe o que mostrar (faturas, gastos, rendas, a receber, % da renda gasta, sobra ou acumulado), o estilo (barras, linha ou área) e o período (6, 12 ou 24 meses). A escolha fica guardada.

### Metas

Uma meta tem nome, valor, prazo e quanto já foi guardado. Depois de guardar dinheiro, digite o valor em **Guardei** e o progresso sobe. O Prumo mostra quanto falta e quanto guardar por mês para chegar no prazo.

### Cadastros

Contas e cartões, categorias (há sugestões prontas: Moradia, Alimentação, Transporte, Lazer, Saúde, Assinaturas) com **limite mensal** opcional (ex.: Lazer, R$ 300: aparece no Resumo e avisa quando chega perto), rendas e gastos fixos, saldo inicial e a seção **Exportar**.

### Alertas de gasto

Também avisa (opção própria) quando uma categoria chega a 80% e a 100% do limite do orçamento do mês, uma vez por nível.

Na aba **Ubuntu**, "Alertas de gasto" (desligado por padrão) avisa por notificação do sistema quando os gastos chegam a 70%, 80%, 90% ou 100% da renda (você escolhe quais) e quando o mês fica no vermelho. Cada aviso sai uma vez por mês. Há também o **aviso diário** (desligado por padrão): uma notificação por dia, na primeira checagem com a tela desbloqueada, dizendo quanto dá para gastar naquele dia. Ele **só aparece com o computador desbloqueado**: se a tela estiver bloqueada, o aviso espera e sai depois que você desbloquear. Só funciona enquanto o Prumo estiver aberto, e a checagem acontece a cada minuto e logo depois de cadastrar uma compra.

### Atualizações

Em **Sobre, Configurações, Atualizações**, o botão **Verificar agora** pergunta ao GitHub se existe uma versão mais nova que a instalada. Se existir, aparece o botão **Baixar e instalar**: o app baixa o `.deb` do release, confere o SHA256 contra o arquivo `SHA256SUMS` publicado junto (se não bater, descarta o arquivo e avisa) e abre o instalador do sistema, onde você confirma com a sua senha. Há também o link "Ver no GitHub". Se preferir, dá para instalar à mão como da primeira vez (`sudo apt install ./arquivo.deb`). Seus dados são mantidos. O app nunca consulta a internet sozinho: só quando você clica, e nenhum dado seu é enviado. O pacote só é baixado de releases deste projeto no GitHub, e o app nunca instala nada sem a sua confirmação no instalador do sistema.

### Tema

Em **Sobre, Configurações, Tema** você escolhe entre seguir o sistema, claro ou escuro.

### Idioma

Em **Sobre, Configurações** dá para trocar entre Português e English. A escolha vale para o app inteiro (textos, meses e formato de valores) e também para o painel do GNOME. Na primeira abertura, o app usa o idioma do sistema. Os nomes que você cadastra (compras, categorias, pessoas) não são traduzidos, e as mensagens de erro vindas das regras de negócio continuam em português.

### Claude, Ubuntu e Sobre

- **Claude**: a configuração para conectar o Claude Desktop (veja abaixo).
- **Ubuntu**: backup semanal automático e extensão do painel do GNOME. Em "Aparência no painel" você escolhe como o indicador aparece: texto, barra ou os dois. A barra mostra quanto da renda do mês já foi gasto (faturas e gastos fixos) e muda de verde para vermelho conforme se aproxima de 100%. Dá para escolher o que mostrar no texto (sobra do mês, acumulado, faturas, % da renda ou quanto dá para gastar por dia), se o percentual é "já gasto" ou "ainda livre", se o logo do Prumo aparece, se tudo fica em preto e branco e se o menu traz o atalho **Adicionar gasto**, que abre o app direto no cadastro rápido. Em **Estilos prontos** há atalhos de um clique: "Logo, barra e %" (o logo, a barra de quanto da renda foi gasta e o percentual ao lado) e "Só o valor". "Texto colorido" pinta o valor de verde, laranja ou vermelho conforme a renda gasta. O menu do indicador também mostra a barra de renda, a barra do **orçamento mais apertado** (a categoria mais perto do limite), os **próximos vencimentos** (faturas com valor a pagar que vencem em até 7 dias ou já venceram), uma barra por cartão (quanto da fatura já foi paga) e os atalhos **Adicionar gasto**, **Posso comprar?** (comando `prumo --posso-comprar`) e **Abrir Prumo**. A extensão só lê os dados: registrar pagamentos continua sendo feito no app.

As mesmas opções existem no **Gerenciador de Extensões** do Ubuntu (botão de configurações da extensão Prumo). As duas telas gravam o mesmo arquivo, então ficam sempre iguais, e as mudanças aparecem na hora, sem reiniciar.
- **Sobre**: versão, autor, créditos e onde ficam seus dados.

## Cadastro rápido (Ctrl+N)

Em qualquer tela, **Ctrl+N** (ou o botão **Novo**) abre o cadastro de uma compra com quatro campos: descrição, valor da parcela, número de parcelas e conta. O resto fica em "Mais opções" (categoria, primeiro mês, divisão com outra pessoa). O Prumo lembra a última conta usada e **mostra o impacto no mês antes de você salvar**. Logo depois de salvar, "Desfazer" apaga o cadastro.

### Cadastro rápido sem abrir o app

Fora do app, o cadastro abre numa **janela pequena, só com o formulário**: pelo atalho **Adicionar gasto** do painel do GNOME, pelo clique com o botão direito no ícone do Prumo (**Novo gasto**) ou pelo comando `prumo --novo-rapido`. Ao cadastrar ou cancelar, a janelinha fecha; se o Prumo não estava aberto, ele encerra junto.

Para ter um **atalho de teclado** em qualquer lugar: em Configurações do Ubuntu, Teclado, Atalhos personalizados, adicione o comando `prumo --novo-rapido` com a combinação que preferir (por exemplo, Super+G).

## Simular antes de decidir

A simulação responde "e se?" sem gravar nada: trocar o valor de um gasto fixo, o valor de uma parcela ou incluir uma compra nova (com ou sem divisão). O resultado compara a sobra e o acumulado dos meses seguintes antes e depois. No app, a simulação aparece como o impacto mostrado no cadastro rápido; para as outras mudanças, use o Claude. Peça, por exemplo: "simule uma compra de 12 parcelas de 150 reais começando em janeiro".

## Usando com o Claude

Depois de configurar (README, seção "Usando com o Claude"), o Claude Desktop ganha estas ferramentas:

| Ferramenta | O que faz | Grava? |
|---|---|---|
| `resumo_do_mes` | Sobra e totais de um mês | não |
| `projetar_meses` | Sobra e acumulado dos próximos meses | não |
| `simular_mudanca` | Efeito de uma mudança, sem salvar | não |
| `gastos_por_categoria` | Peso de cada categoria no mês | não |
| `orcamentos_do_mes` | Limite de cada categoria no mês, quanto já foi gasto e se está ok, perto ou estourado | não |
| `saude_financeira` | Indicadores do mês (renda comprometida, taxa de poupança, meses de folga, tendência) para montar um plano | não |
| `sugestoes_para_melhorar` | Diagnóstico do mês: parcelamentos demais, gastos fixos altos, categoria ou cartão dominando, mês acima da média, reserva baixa | não |
| `o_que_pesou` | Compara o mês com a média dos 3 anteriores e mostra categorias, cartões e compras que pesaram | não |
| `faturas_por_cartao` | Fatura de cada cartão no mês | não |
| `listar_parcelas`, `listar_categorias`, `listar_metas` | Listas | não |
| `cadastrar_compra` | Cadastra uma compra | só com confirmação |
| `registrar_pagamento` | Marca uma parcela como paga | só com confirmação |
| `criar_meta`, `guardar_na_meta` | Cria uma meta e soma o "guardei R$ X" | só com confirmação |

As ferramentas que gravam primeiro mostram o que fariam ("nada foi gravado ainda") e só gravam quando você confirma. **Não existe ferramenta para apagar**, nem com a opção abaixo ligada.

### Cadastro rápido, sem confirmar

Na aba **Claude** há a opção "Deixar o Claude gravar sem pedir confirmação". Ela vem **desligada**. Ligada, o que o Claude cadastrar entra na hora, sem o "posso gravar?". Vale para quem quer registrar compras e pagamentos só conversando, por exemplo quando outro agente (como o de um banco) passar os dados da fatura para o Claude. Você pode desligar a qualquer momento, e tudo que entrou dá para apagar pelo app. Só ligue se confiar no que o Claude vai ler: um texto malicioso numa fatura ou e-mail poderia induzi-lo a cadastrar coisas falsas.

## Backup e restauração

Com a manutenção ligada (aba Ubuntu), o Prumo copia o banco toda semana para `~/.local/share/financas/backups/financas-AAAA-MM-DD.db`, guardando os 8 últimos. Também faz isso ao fechar o app, se já passou uma semana.

Para restaurar, feche o Prumo e troque o banco pela cópia:

```bash
cp ~/.local/share/financas/backups/financas-2026-12-29.db ~/.local/share/financas/financas.db
```

Copie a pasta de backups para um pendrive ou para a nuvem de vez em quando.

## Dúvidas comuns

**Meus dados vão para algum lugar?** Não. Ficam só no arquivo do seu computador. A única exceção é o que você digitar numa conversa com o Claude.

**Posso usar em outro computador?** Copie o arquivo `financas.db` (ou um backup) para a mesma pasta no outro computador.

**O app não abre pelo menu.** Rode `prumo` no terminal para ver a mensagem de erro e abra uma issue com ela.

**A extensão do GNOME não aparece.** Saia da sessão e entre de novo (no Wayland, o GNOME só reconhece extensões novas ao iniciar a sessão).
