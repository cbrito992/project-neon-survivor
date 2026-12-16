# Neon Survivor · Shapewalker

Com Node.js 24, rode `node server.mjs` e abra http://localhost:8080. Não há pacotes para instalar. Abra duas abas e clique em Battle Royale nas duas para testar a fila. Execute `node test.mjs` para verificar combate, sorteio de melhorias e uma partida com dois clientes e banco temporário.

## Jogar

Use WASD, setas ou arraste no campo. O disparo é automático. No solo, espaço pausa e Esc sai. Os dez melhores tempos de partidas encerradas por derrota ficam neste navegador. A posição durante a partida compara seu tempo com os recordes no início da rodada. Empates de tempo compartilham a posição provisória.

No Battle Royale, a contagem de seis segundos começa com dois jogadores. Entram até oito por sala. O aro azul identifica seu piloto. O triângulo causa 14 de dano por acerto, o círculo se move mais rápido e o quadrado recebe 15% menos dano de disparos. A zona se fecha em 80 segundos. Sair ou perder a conexão por mais de cinco segundos elimina o jogador. O último sobrevivente vence. Eliminação simultânea pode resultar em empate sem vencedor.

O servidor calcula a posição, o dano, a zona e o tempo. O ranking compartilhado guarda as dez melhores marcas exibidas por tempo, com vitória como desempate. A estrela marca vitórias. Apelidos são públicos e podem se repetir. O banco guarda as partidas de pelo menos um segundo, sem contas. Não há ranking global para o solo.

## Balanceamento solo

O escudo absorve primeiro, com excedente descontado da vida. A armadura multiplica o dano por 10 / (10 + armadura). O quadrado parado reduz o impacto em mais 15%. O dano base de cada projétil é 15 × multiplicador / (1 + 0,22 × projéteis adicionais). Cada projétil sorteia seu próprio crítico. A cadência usa um intervalo de 800 ms × (1 − redução de recarga) / (1 + bônus de velocidade de ataque). A previsão de DPS considera todos os projéteis acertando, sem execução nem efeitos temporários.

## Hospedagem

Use um processo Node persistente na origem do jogo, com HTTPS no proxy e armazenamento persistente. PORT define a porta. DB_PATH define o arquivo SQLite, por exemplo /data/arena.sqlite. Mantenha uma única réplica, pois as salas ficam em memória. Reiniciar encerra as salas. Hospedagem puramente estática funciona para o solo e o Pix. Ela não inicia o servidor da arena. Para manter o front-end separado, encaminhe /api/arena e /api/ranking para esse processo pela mesma origem.

Esta é uma versão de teste. A simulação roda a 30 passos por segundo e recebe comandos por HTTP, com no máximo cerca de 14 atualizações por segundo por cliente. Antes de abrir ao público, configure limites de requisições no proxy, teste carga e latência e estabeleça uma política de retenção e moderação de apelidos.

O QR Pix do menu Apoiar está em assets/picpay.svg. A chave de e-mail pode ser lida por qualquer pessoa com acesso à imagem. O jogo não recebe confirmação de pagamento.

## Objetos da grade no solo

Entre com o centro da nave no anel para interagir. A cruz verde repara até 45% do escudo máximo e 15% da vida máxima após 1,5 segundo contínuo. Sair reinicia a carga. O losango violeta concede 5 XP. O cristal laranja só é gasto se houver inimigos em um raio de 340 unidades. O triângulo de alerta marca uma zona persistente que drena 1,5 ponto de escudo por segundo. Rode `node grid.test.mjs` para verificar as interações.

Os sprites neon dos pilotos ficam em assets/neon_triangle.png, assets/neon_circle.png e assets/neon_square.png. Menu e partidas usam os mesmos arquivos de 64 × 64 pixels.

## Combate e áudio

As ondas começam na borda da área de jogo. A mira automática só adquire alvos cujo centro está visível. O intervalo inicial é de 5,5 segundos. Os pontos de ajuda no solo ficam a pelo menos 900 unidades da origem, com até duas estações de reparo, quatro relíquias e quatro cristais por mapa. Os bônus de inimigos comuns têm chance de 0,3% após os primeiros 30 segundos, intervalo mínimo de 40 segundos e duração de 60 segundos no chão. O XP comum continua separado desses bônus.

Abra Som no topo da partida para controlar música e efeitos ou silenciar tudo. Feche pelo mesmo botão, clicando fora ou com Esc. Ajustar o volume reativa o som. As preferências ficam salvas no navegador. O painel não pausa a partida.

Execute `node combat.test.mjs` para conferir os recursos gráficos, a entrada dos inimigos, a distribuição de itens e a sincronização de som com controles simulados.

## Eclipse · leitura de combate

Os cinco tipos de inimigos do solo substituem as reações antigas de colisão por forma. Cada especial tem um aviso visual. A direção de ataque fica travada durante o aviso, permitindo esquiva. A HUD exibe a ameaça com ataque mais iminente, o objeto próximo e os segundos restantes dos bônus ativos. O radar usa as mesmas imagens da partida. O retângulo interno indica a área visível.

| Inimigo | Sinal | Como reagir |
|---|---|---|
| Garra | Pinças vermelhas | Sai da linha reta para flanquear. Evite ficar entre dois. |
| Ferrão | Ponta amarela | Saia da linha tracejada antes da investida. |
| Oráculo | Duas hastes violetas | Mude de direção depois que a mira travar. |
| Couraça | Placas azuis | O escudo reduz em 65% o dano de projéteis por 1,75 s. O cristal ignora essa proteção. |
| Serafim | Asas rosas | Passe entre os oito raios antes do disparo. |

Doca, relíquia, magma e vórtice mantêm as funções de reparo, experiência, explosão e drenagem. Confira a área de efeito ao se aproximar. A arena online compartilha a paisagem do eclipse e mantém as regras de PvP. Execute `node eclipse.test.mjs` para validar habilidades, prioridades de alerta e integração dos indicadores.

## Poderes e tela responsiva

No solo, o campo ocupa a janela e acompanha mudanças de orientação. A proporção define a área visível, o radar e os pontos de entrada dos inimigos. A resolução interna usa 720 unidades no eixo menor e limita o maior a 1920. A arena competitiva continua quadrada para preservar a mesma área de disputa para todos.

A HUD exibe os níveis e os valores atuais de vida, escudo e XP. Use Espaço ou Pausa para consultar os módulos equipados. A primeira linha resume o DPS estimado, o intervalo entre ataques e a distância de captura em pixels do jogo. As cartas comparam o atributo antes e depois da escolha. O Núcleo Quântico mostra dano de um projétil comum, a Forja mostra dano crítico e o Plasma mostra o raio do projétil. A Matriz exibe a capacidade do escudo arredondada para cima. Os efeitos de luz e acessórios da nave não aumentam a área de colisão.

O Campo Gravitacional atrai os fragmentos capturados até a nave. O XP entra na chegada. O alcance mantém os mesmos valores. Ondas têm variação de até 15% no intervalo e podem chegar pelo mesmo flanco. Os ataques especiais mantêm a direção marcada. Execute `node powers.test.mjs` para validar a adaptação de tela, as prévias e a coleta em movimento.
