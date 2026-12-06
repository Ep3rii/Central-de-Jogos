# Implementation Plan: Identidade visual JuntaAí

**Branch**: `feat/004-identidade-juntaai` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

## Summary

Trocar a identidade "Central de Jogos" pela marca JuntaAí sem tocar no núcleo (`public/core/`
fora o nome padrão de sala) nem no protocolo: novos tokens CSS, fontes vendorizadas, mascote e
ícones SVG, central reorganizada (selecionar jogo + Criar sala fixo) e recursos Android.

## Technical Context

- HTML/CSS/JS ES2020 sem build; WebView Capacitor + navegador comum.
- Recursos Android: VectorDrawable (sem máscaras SVG: o recorte da tela do mascote no ícone
  monocromático usa `fillType="evenOdd"`), PNGs gerados a partir dos SVGs (`rsvg-convert`).

## Constitution Check

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ sem mudança de regras/protocolo |
| II. Mobile-first | ✅ 320 px, alvos ≥ 44 px, rodapé fixo com `safe-area-inset-bottom` |
| III. Jogos como plugins | ✅ `icon.svg` opcional por jogo; a central não conhece jogos específicos |
| IV. Sem dependências de runtime | ✅ fontes vendorizadas (OFL), nada baixado em execução |
| V. Conteúdo neutro e livre | ✅ arte própria gerada por código (SVG); nenhuma marca de terceiros |
| VI. Testes | ✅ teste do nome padrão de sala atualizado; `npm test` |

## Design de UI/UX escolhido

- **Base escura marinho** (60%) com superfícies marinho‑2, ação principal laranja com texto
  marinho (contraste 6,6:1), amarelo para destaques e jogadores, creme para texto e cartões de
  conteúdo (QR code). Escolhido por coerência com o painel do Bingo, conforto em festas à noite e
  economia em telas OLED.
- **Central**: cabeçalho com mascote + campo de nome; selo "Rede local · sem internet"; grade de
  jogos selecionáveis; rodapé fixo com **Criar sala de <jogo>** e "Entrar numa sala · N por perto".
- **Host**: QR em cartão creme, contadores e títulos com ícones; **Jogador**: espera com mascote.

## Project Structure

```text
public/css/app.css            tokens e componentes
public/fonts/                 Fredoka 500/600, Nunito 400/700/800 (woff2) + OFL.txt
public/icons/icon.svg         ícone do app (mascote em fundo marinho)
public/icons/mascote.svg      mascote sem fundo
public/js/icons.js            ícones de interface
public/games/bingo/icon.svg   arte do cartão do Bingo
android/app/src/main/res/     drawable/ic_launcher_*.xml, mipmap-*/, drawable*/splash.png
```

## Complexity Tracking

Nenhuma violação.
