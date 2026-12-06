# Tasks: Identidade visual JuntaAí

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Fase 1 — Base visual

- [x] T001 Vendorizar Fredoka (500, 600) e Nunito (400, 700, 800) em `public/fonts/` com `OFL.txt`; registrar no `LICENSE`
- [x] T002 Novos tokens (cores, raio, sombras, fontes) e componentes em `public/css/app.css`
- [x] T003 [P] Mascote e ícone do app em `public/icons/` (SVG por código)
- [x] T004 [P] Módulo de ícones `public/js/icons.js`

## Fase 2 — US2: central (P1)

- [x] T005 Cartões de jogo selecionáveis (`aria-pressed`) e arte opcional `games/<id>/icon.svg`
- [x] T006 Rodapé fixo com "Criar sala de <jogo>" e "Entrar numa sala · N por perto"
- [x] T007 Cabeçalho com mascote, campo de nome e selo de rede local

## Fase 3 — US3: ícones nas demais telas (P2)

- [x] T008 [P] Host: títulos, abas, convite e jogadores com ícones; QR em cartão creme
- [x] T009 [P] Jogador e leitor de QR: ícones e mascote na espera
- [x] T010 [P] Bingo: cores alinhadas à paleta (bolas mantêm as cores das letras)

## Fase 4 — US1: nome e Android (P1)

- [x] T011 Renomear textos, manifesto, Capacitor, `strings.xml`, nomes padrão (hub/Java) e teste
- [x] T012 Ícone adaptativo vetorial (foreground/background/monochrome) e mipmaps PNG
- [x] T013 Splash PNG (retrato e paisagem, todas as densidades)

## Fase 5 — Validação

- [x] T014 `npm test`
- [x] T015 Capturas em 320, 360 e 800 px (central, host, jogador)
- [ ] T016 Validar em aparelhos reais (ícone no launcher, splash, tema monocromático)
