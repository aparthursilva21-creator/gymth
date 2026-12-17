# GYMTH

PWA estática para registrar treinos no dispositivo. Não exige servidor de aplicação nem bibliotecas em produção.

## Executar

Na raiz, rode `python3 build.py` com Node.js e Python 3 disponíveis. O build valida a sintaxe, confere ícones e gera o service worker com a lista de arquivos e uma versão derivada do conteúdo. Repita depois de editar arquivos da aplicação.

Sirva a pasta pai com `python3 -m http.server 8123 --bind 127.0.0.1` e acesse http://127.0.0.1:8123/gymth/. Para outro diretório, defina URL com a barra final. Com Playwright e Chromium disponíveis, na raiz rode:

```sh
node tests/migration.cjs
node tests/ui.cjs
```

Use CHROMIUM para indicar o executável se estiver fora de /usr/bin/chromium. Os testes usam perfis isolados. A verificação de instalação do Chromium não substitui o teste em dispositivo iOS.

## Uso e persistência

- Edite o perfil, escolha Treinos e salve a semana para vincular uma ficha a qualquer dia. Toque na linha de um exercício para editar, substituir, mover ou excluir. Aplique as mudanças e salve a ficha.
- Cadastre fotos em Aparelhos e selecione o aparelho na edição do exercício. A imagem é reduzida localmente. Não há fotos pré-cadastradas da academia.
- Em treino, informe repetições ou segundos antes de marcar a série. O tempo total é o intervalo entre início e conclusão, incluindo pausas. O volume considera carga externa em kg vezes repetições. Prancha é isométrica. A frequência conta dias distintos com treino salvo, inclusive parcial. Os gráficos de frequência mostram semanas com atividade.
- O calendário usa a grade semanal atual e mostra separadamente os registros concluídos. Mudar a grade não reescreve sessões salvas.
- Dados em localStorage (gymth_v8), fotos novas em IndexedDB (gymthPhotos). Na primeira leitura sem v8, data.js converte o formato anterior sem remover as chaves antigas. Históricos antigos sem nomes preservam séries e cargas, sem inferir recordes por exercício. Use uma aba por vez. Não há sincronização, importação do JSON ou envio de dados para servidores. Exportar pelo perfil gera uma cópia com as fotos. Guarde em local privado.
- Em Hábitos, configure a dose e o horário antes de registrar. A notificação exige permissão, app ativo no minuto programado e suporte do navegador. Não há servidor de Web Push.

## Publicação e verificação

O workflow existente publica a raiz no Pages ao integrar na main. Antes da atualização, exporte os registros no aparelho. Após a publicação, feche as abas da versão anterior e reabra online para renovar o cache. Nunca limpe o armazenamento para atualizar. Para reverter o código, reverta a integração por PR. A versão anterior não lê os novos dados v8.

No Safari do iPhone, teste Compartilhar → Adicionar à Tela de Início. Abra online primeiro, registre uma série, feche, reabra offline e confira a retomada. A instalação pode ter armazenamento separado do Safari.

## Mídia

- Demonstrações em media/ID-0.jpg e media/ID-1.jpg do [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), publicado sob Unlicense. Para adicionar um movimento, associe um ID estável em plans.js, inclua as posições verificadas, grupo e instruções em library.js e refaça o build. O mapa indica a região principal, não todas as fibras recrutadas.
- Polígonos de [react-body-highlighter 2.0.5](https://github.com/GV79/react-body-highlighter), licença em media/body.LICENSE. Ícones Lucide 0.468.0 em media/icons.LICENSE.
- [Foto de capa no Unsplash](https://images.unsplash.com/photo-1517836357463-d25dfeac3438), ilustrativa.
