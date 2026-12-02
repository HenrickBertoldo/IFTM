JOGO: ENCONTRE O PERSONAGEM (v3)
================================

COMO JOGAR:
1. Extraia o zip e abra "index.html" no navegador (Chrome, Edge ou Firefox). Não precisa instalar nada.

REGRAS:
- Clique no personagem que aparece em "Procurado". Só o desenho conta (não o espaço em volta).
- IMPOSTORES: o personagem procurado também aparece com a cor trocada. Só o de cor original vale.
- Erro tira tempo e zera o combo. Tempo esgotado tira uma vida; sem vidas, fim de jogo.
- Acertos seguidos aumentam o multiplicador de pontos (combo).
- Dica: mostra um círculo onde ele está (fora do centro), mas zera o combo.
- Teclas: P ou Esc pausam.

DIFICULDADE (editável em js/dados.js):
- Fácil, Médio, Difícil e Insano (novo). Cada fase tem mais personagens, menos tempo,
  personagens menores, impostores mais parecidos e, mais tarde, movimento.
- A cada poucas fases acontece um APAGÃO: só a lanterna ilumina. No computador ela segue o mouse. No celular, arraste para mover a lanterna; tocar fora dela só a leva até o ponto; tocar DENTRO dela escolhe o personagem.
- O recorde é guardado separadamente por dificuldade.

ESTRUTURA:
- index.html, css/style.css, js/dados.js (personagens, cenários, dificuldades), js/game.js (lógica)
- assets/stickers/  -> adesivos dos 6 personagens com contorno e 7 variações de cor
- assets/fonts/, assets/sounds/, assets/music/
