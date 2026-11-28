# Checklist de teste manual do CheckWin 2.0

## Local
- [ ] Abrir o jogo e iniciar partida contra bot.
- [ ] Fazer um lance de cada lado.
- [ ] Fazer captura e verificar a animação.
- [ ] Promover um peão e escolher dama, torre, bispo e cavalo.
- [ ] Provocar xeque-mate e conferir a sequência cinematográfica.

## Treinamento
- [ ] Aula 1: e2-e4.
- [ ] Aula 2: g1-f3.
- [ ] Aula 3: f3xe5.
- [ ] Aula 4: roque e1-g1.
- [ ] Aula 5: dama g6-g7#.
- [ ] Tentar um lance incorreto e verificar que o exercício não avança.
- [ ] Abrir a dica e avançar pelas cinco aulas.

## Online — dois navegadores/dispositivos
- [ ] Criar sala e receber código.
- [ ] Entrar com código válido.
- [ ] Confirmar cores e nomes de ambos os jogadores.
- [ ] Fazer lance branco e confirmar sincronização nos dois lados.
- [ ] Tentar jogar fora da vez e verificar bloqueio.
- [ ] Fazer captura, roque e promoção.
- [ ] Confirmar que mate aparece nos dois clientes.
- [ ] Testar partida rápida.
- [ ] Desconectar um jogador e confirmar aviso ao outro.
- [ ] Abandonar uma partida e confirmar resultado ao adversário.

## Verificação local automatizada
- `npm run check` verifica a sintaxe de `server.js`.
- `node --check` deve ser executado também no JavaScript embutido em `public/index.html` (extraído entre a última tag `<script>` e o respetivo `</script>`).
