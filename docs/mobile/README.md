# GYMTH no celular

Capturas do WebKit em 390 × 844 px. O treino, a linha de métricas, a semana, as atividades e o calendário usam os mesmos 366 px disponíveis, com 12 px de cada lado. Os formulários e as fichas abrem em tela cheia e mantêm o botão de fechar acessível durante a rolagem.

| Antes | Depois |
| --- | --- |
| <img alt="Tela inicial com blocos de larguras diferentes" src="antes.png" width="330"> | <img alt="Tela inicial alinhada às duas margens" src="inicio.png" width="330"> |

[Ver a ficha em tela cheia](ficha.png)

A página inicial usa duas colunas no desktop. No celular, os cartões internos passam a participar diretamente da grade. A combinação anterior de alinhamento à esquerda e largura automática fazia os cartões encolherem conforme o texto. Agora a grade tem uma única coluna de largura flexível e os cartões preenchem essa coluna.

O teste em `tests/mobile.cjs` mede a largura de cada seção e da linha de métricas. Também abre o dia da semana e o registro de peso para verificar as dimensões das janelas e a ausência de rolagem horizontal.
