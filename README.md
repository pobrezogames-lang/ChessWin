# CheckWin 2.0 — Online + Treinamento

Este projeto usa o HTML 1.2 como base e mantém o modo contra bot, as capturas cinematográficas, a transformação de promoção e os seis finais de xeque-mate.

## O que foi adicionado

- **Salas privadas:** um jogador cria uma sala e compartilha o código de seis caracteres.
- **Entrar por código:** o segundo jogador digita o código da sala.
- **Partida rápida:** pareia dois jogadores que estejam procurando partida no mesmo servidor.
- **Validação no servidor:** o servidor mantém a posição oficial com `chess.js` e recusa movimentos ilegais ou fora da vez.
- **Treinamento para iniciantes:** cinco exercícios guiados sobre centro, desenvolvimento do cavalo, captura, roque e xeque-mate, com dicas e progressão.
- **Modo local contra bot:** continua disponível sem conexão ao multiplayer. O treinamento também é local.

## Publicar no Render pelo celular

1. Crie um repositório público ou privado no GitHub chamado `checkwin-online`.
2. Envie **o conteúdo desta pasta** para a raiz do repositório. A estrutura deve ficar assim:

   ```text
   checkwin-online/
   ├── public/
   │   └── index.html
   ├── server.js
   ├── package.json
   ├── render.yaml
   └── README.md
   ```

3. No Render, escolha **New → Web Service** e conecte o repositório.
4. Use estas configurações:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
   - Health check path: `/health`
   - Plan: Free para testar
5. Aguarde o deploy terminar e abra o endereço `https://SEU-SERVICO.onrender.com`.

O HTML serve o cliente Socket.IO a partir do próprio serviço, então não é preciso configurar uma URL de servidor separada.

## Teste online em dois celulares

1. Abra o endereço publicado no primeiro celular e toque em **Jogar online → Criar sala privada**.
2. Compartilhe o código de seis caracteres.
3. Abra o mesmo endereço no segundo celular e toque em **Jogar online → Entrar na sala**.
4. Faça lances alternadamente. O servidor valida e envia cada movimento aos dois tabuleiros.
5. Teste também uma captura, roque, promoção e xeque-mate.
6. Repita usando **Partida rápida** em dois navegadores ao mesmo tempo.

## Limitações atuais

- Não há banco de dados. Salas e partidas ficam na memória do processo e são encerradas quando o serviço reinicia ou é redeployado.
- Para testar, use uma única instância do serviço. Não ative escalonamento horizontal sem adicionar um adaptador compartilhado de Socket.IO e armazenamento de partidas.
- O plano gratuito do Render pode suspender o serviço após inatividade; a primeira conexão depois de uma pausa pode demorar.
- O multiplayer desta versão não possui reconexão de partida após perder a conexão, chat, relógio competitivo sincronizado, ranking ou histórico persistente.
- O relógio é ocultado no online para não exibir temporizadores que ainda não são controlados pelo servidor.
- O modo treinamento é local e funciona sem servidor depois que o HTML e a biblioteca de regras carregarem.

## Regras e versão

O navegador e o servidor usam `chess.js` 0.10.3 para manter compatibilidade de regras. O servidor é a autoridade para validar todos os lances online.
