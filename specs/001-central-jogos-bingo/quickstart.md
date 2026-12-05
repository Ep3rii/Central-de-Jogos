# Quickstart: validar a feature 001

1. `npm test` → todos os testes passam.
2. `npm start` → o console mostra o painel do host, as URLs da rede e a chave de host.
3. No aparelho host, abrir `http://localhost:8080/host` → QR code e catálogo aparecem.
4. Em dois celulares na mesma rede, ler o QR code, informar apelidos → ambos aparecem no painel.
5. No painel, escolher **Bingo** → padrão "Linha", 2 cartelas → **Iniciar**.
6. Celulares mostram 2 cartelas cada. Sortear alguns números → aparecem em < 1 s nos celulares.
7. Tocar em um número ainda não sorteado → aviso "Esse número ainda não foi sorteado".
8. Pedir BINGO cedo → aviso "Ainda não é BINGO!"; o painel registra o pedido inválido.
9. Ligar o sorteio automático (5 s) até alguém completar uma linha → pedir BINGO → todos veem o vencedor.
10. Bloquear a tela de um celular por 30 s e desbloquear → volta conectado, com as marcações.
11. **Nova rodada** → cartelas novas; **Encerrar jogo** → todos voltam ao lobby.
