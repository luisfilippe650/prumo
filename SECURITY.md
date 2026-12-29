# Segurança

## Como o Prumo protege seus dados

- Todos os dados ficam num arquivo SQLite no seu computador. Não há servidor, conta nem envio pela internet. A única conexão externa é a verificação de versão, feita só quando a pessoa clica em "Verificar agora" em Sobre: ela pede ao GitHub a versão mais recente (`releases/latest`) e não envia nenhum dado; o link da resposta só é aceito se for uma página de releases deste projeto. Em "Baixar e instalar", o app baixa o `.deb` apenas de arquivos do release deste projeto, confere o SHA256 contra o `SHA256SUMS` do mesmo release (descartando o arquivo se não bater) e só então abre o instalador do sistema, que pede a sua senha. O SHA256SUMS vem do mesmo lugar que o pacote, então protege contra download corrompido, não contra um release comprometido: por isso o release só é publicado pelo workflow, a partir de uma tag.
- A API local escuta só em `127.0.0.1`, com um token aleatório novo a cada abertura.
- A janela do app não carrega sites externos e roda com isolamento de contexto e sandbox.
- O Claude (via MCP) só grava depois da sua confirmação e não tem como apagar dados.
- Não guarde números de cartão, senhas ou documentos no app. Ele só precisa de nomes e valores.

## Reportando uma vulnerabilidade

Se encontrar um problema de segurança, **não abra uma issue pública**. Use "Report a vulnerability" na aba Security do repositório no GitHub (relato privado), com os passos para reproduzir. Você receberá uma resposta assim que possível.

## Versões suportadas

O projeto está na versão 0.x: correções de segurança vão para a versão mais recente.
