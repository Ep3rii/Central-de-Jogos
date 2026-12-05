# Research: Central de Jogos em rede local

## Decisão 1 — Quem é o host e como ele roda

- **Decisão**: o host roda um servidor Node.js sem dependências (`node server/index.js`).
- **Motivo**: navegadores não podem abrir portas de servidor; um processo local é a forma mais
  simples e confiável de "um aparelho ser o host". Node roda em Android (Termux), Windows, macOS e Linux.
- **Alternativas**:
  - *WebRTC peer-to-peer com sinalização por QR*: sem servidor, mas exige troca manual de ofertas
    em ambas as direções e é instável com candidatos mDNS em redes móveis.
  - *App nativo (Capacitor + nodejs-mobile)*: melhor UX para o host, porém exige build Android/iOS;
    fica como evolução futura reaproveitando este mesmo servidor e o `public/`.

## Decisão 2 — Transporte em tempo real

- **Decisão**: Server-Sent Events (host → clientes) + `POST` JSON (clientes → host).
- **Motivo**: suportado nativamente por todos os navegadores móveis, reconecta sozinho, não
  exige biblioteca de WebSocket no servidor (princípio IV).
- **Alternativa**: WebSocket — exigiria implementar o protocolo à mão ou adicionar `ws`.

## Decisão 3 — Estado como "retrato completo"

- **Decisão**: a cada mudança, cada cliente recebe o estado completo visível para ele.
- **Motivo**: reconexão trivial, sem diffs; o volume é pequeno (dezenas de KB no pior caso).

## Decisão 4 — Privilégio de host

- **Decisão**: requisições do próprio aparelho (loopback) são host; outros aparelhos precisam da
  chave de host impressa no console.
- **Motivo**: zero configuração para o caso comum e possibilidade de controlar a sala de outro
  aparelho (ex.: servidor no notebook, controle no celular).

## Decisão 5 — QR code

- **Decisão**: gerar SVG no servidor com `qrcode-generator` (MIT) vendorizado.
- **Motivo**: funciona offline e evita serviços externos.

## Notas de rede

- Hotspot do Android costuma usar `192.168.43.1` ou faixas `10.x`; a detecção prioriza
  `192.168.*`, depois `10.*`, depois `172.16–31.*`, e penaliza interfaces virtuais.
- No Android 11+ o Termux pode não conseguir listar interfaces; o host informa o IP manualmente
  (painel) ou usa `--ip`/`HOST_IP`.
- Redes com "isolamento de clientes" (algumas Wi‑Fi de visitantes) impedem a conexão; use o
  hotspot do aparelho host.
