# GYMTH 2.0 · Revisão de interface

Base da comparação em `76a6243`. O teste usou o mesmo treino de quinta-feira em uma sessão isolada no WebKit do Playwright, com viewport de 390 × 844 px. As imagens anteriores foram geradas a partir do código original. A captura mostra a área visível, sem expandir a imagem para incluir o conteúdo que escapou à direita.

| Exercício | Antes | Depois |
| --- | --- | --- |
| Puxada neutra | <img src="antes-puxada.png" width="235" alt="Puxada com o mapa fora da tela"> | <img src="puxada.png" width="235" alt="Puxada com fotos, séries e botão visíveis"> |
| Pullover na polia | <img src="antes-pullover.png" width="235" alt="Pullover com excesso de espaço vertical"> | <img src="pullover.png" width="235" alt="Pullover com mapa dorsal e instrução"> |
| Rosca inclinada | <img src="antes-rosca.png" width="235" alt="Rosca com diagrama muito grande"> | <img src="rosca.png" width="235" alt="Rosca com destaque do bíceps"> |

O SVG sem largura e altura próprias assumia 320 px no WebKit, embora a grade reservasse cerca de 58 px. A página chegava a 617 px de largura. Agora a ficha ocupa 366 px, com margens de 12 px, o mapa mede 35 × 75 px e a largura total da página é de 390 px. A caixa do SVG usa dimensões explícitas e preserva a proporção. O cronômetro e o menu ocupam linhas próprias abaixo da região de rolagem. A puxada neutra agora começa com os braços elevados.

| Descanso | Recorte | Perfil |
| --- | --- | --- |
| <img src="descanso.png" width="220" alt="Descanso entre o treino e o menu"> | <img src="recorte.png" width="220" alt="Prévia circular com zoom"> | <img src="perfil.png" width="220" alt="Foto aplicada ao perfil e ao cabeçalho"> |

Os dados das capturas são de teste e a foto de exemplo é a capa do aplicativo. [Ver o treino no desktop](desktop.png).

## Perfil e privacidade

Use **Perfil → Adicionar foto**. Escolha JPG, PNG ou WebP de até 15 MB e 50 megapixels. Arraste a foto ou use as setas, ajuste o zoom e confirme em **Salvar foto**. Para substituir, use **Trocar foto**. A lixeira pede confirmação e remove a imagem persistida. O arquivo original não é enviado a um servidor. O aplicativo guarda o recorte JPEG em 512 × 512 no IndexedDB e inclui a imagem na exportação JSON. Guarde esse arquivo em local privado.

Não há login, backend ou Supabase. A persistência vale para a mesma origem e o mesmo perfil de navegador. Limpar dados do site pode apagar os registros. Uma instalação na Tela de Início pode ter armazenamento separado do Safari.

## Arquivos e testes

- `app.js`, `index.html`, `style.css` organizam navegação, foco, áreas seguras, animações e preferência por movimento reduzido.
- `library.js`, `media/855-0.jpg`, `media/855-1.jpg` e `media/icons.svg` organizam fotos, ampliação e mapa muscular.
- `training.js` atualiza indicadores, séries, descanso e feedback tátil quando disponível. A conclusão de uma série preserva o restante da tela.
- `avatar.js` e `extras.js` usam o banco de fotos existente para o perfil. `sw.js` foi regenerado para incluir a nova versão offline.
- `tests/ui.cjs` distingue os seletores de foto de perfil e aparelho. `tests/mobile.cjs` verifica interação, geometria, persistência e erros do navegador.

Sem novas dependências de produção. Use Node, Python 3 e Playwright com Chromium e WebKit para reproduzir. Rode o servidor na pasta pai conforme o README principal e execute na raiz do projeto:

```sh
python3 build.py
node tests/migration.cjs
node tests/ui.cjs
SHOTS=/tmp/gymth-qa node tests/mobile.cjs
```

Para testar apenas um motor, defina ENGINE=webkit ou ENGINE=chromium. Use CHROMIUM para indicar o executável local. A opção SHOTS grava apenas as capturas posteriores.

## Resultados

- Build reproduzível com 68 arquivos, versão de cache `f2313ef4f73c6a`. Verificação de diferenças do Git sem erros de espaço em branco.
- Migração, edição de perfil, calendário, zoom, critérios de instalação do Chromium, dados antigos e cache de fotos passaram.
- A suíte de interface passou em 390, 320 e 1360 px, incluindo recarga offline. Uma execução simultânea com outros navegadores excedeu o limite de 2,4 segundos no carregamento local. A repetição em servidor isolado passou sem alterar o limite.
- Chromium e WebKit passaram nas dimensões 320×568, 360×800, 390×844, 430×932, 768×1024, 820×1180, 844×390, 1024×768 e 1440×960. Sem erros de console ou de página nos cenários finais. Foram verificados limites dos elementos, toque, campos, troca de exercício, progresso, descanso, todas as abas e movimento reduzido. Em 390 e 1440 px, a suíte também testa prévia, ajuste com teclado, cancelamento, arquivo inválido, limite de tamanho, recarga, troca e remoção da foto.
- Em verificações adicionais, os 26 itens das cinco fichas tiveram fotos e destaque muscular em 375 px nos dois motores. Dez ciclos de abertura e cancelamento por motor passaram após corrigir a limpeza tardia da prévia. O Chromium manteve a foto após encerrar o navegador e reabrir o mesmo perfil, inclusive no JSON exportado.
- Testes em navegadores automatizados no Linux. O WebKit e as bibliotecas necessárias ao teste foram preparados em diretório temporário, fora da aplicação. Não há biblioteca de animação adicional.

## Validação manual antes de integrar

No iPhone físico, confira o teclado numérico, as áreas seguras com o aparelho em modo paisagem, o seletor de fotos da galeria e a retomada da PWA. No Android físico, confira também a vibração caso esteja disponível. Não foi feita publicação em produção.
