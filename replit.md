# PetBot — Bot de Pet Virtual para Discord

Bot Discord de pet virtual com evolução, cartas, economia e eventos aleatórios. Todas as interações em pt-BR.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — inicia o bot (porta 8080)
- `node src/deploy-commands.js` — faz deploy dos slash commands no Discord

## Stack

- Node.js 24, ESM (`"type": "module"`)
- Discord.js v14 (slash commands, botões, menus de seleção)
- PostgreSQL + `pg` (pool de conexões async)
- Express (health check HTTP em `/api/healthz`)

## Variáveis de Ambiente Necessárias

- `DISCORD_TOKEN` — token do bot Discord
- `CLIENT_ID` — ID da aplicação Discord
- `DATABASE_URL` — string de conexão PostgreSQL (ex: Railway)

## Where things live

```
artifacts/api-server/src/
  index.js                  — ponto de entrada, inicializa DB + bot
  database/database.js      — Pool PostgreSQL, helpers query/queryOne/run, initDb()
  models/Pet.js             — CRUD do pet + operações de moedas/cartas/ranking (todas async)
  systems/
    petSystem.js            — ações do pet (alimentar, beber, brincar, dormir, curar, limpar)
    cooldownSystem.js       — controle de cooldowns (async, PostgreSQL $N params)
    decaySystem.js          — decaimento temporal de stats (lazy, ao interagir)
    evolutionSystem.js      — evolução em 4 caminhos (normal/sombrio/místico/corrompido)
    cardSystem.js           — sistema de cartas, 5 raridades, efeitos passivos
    personalitySystem.js    — 9 personalidades baseadas em comportamento
    randomEvents.js         — 11 eventos aleatórios com efeitos async
    economySystem.js        — loja, recompensas diárias, compras, uso de itens
  commands/                 — /pet, /diario, /loja, /ranking, /ajuda
  events/                   — interactionCreate (botões/menus), clientReady
  components/               — panels.js (monta embeds+botões), buttons.js, menus.js
  utils/                    — embeds.js, helpers.js, progressBar.js, canvasRenderer.js
  assets/sprites/           — 17 PNGs pixel-art gerados em JS puro (sem canvas nativo)
```

## Architecture decisions

- **SQLite → PostgreSQL**: Migrado para pg (async Pool) para persistência no Railway. Todos os helpers são async: `query()`, `queryOne()`, `run()`.
- **Parâmetros PostgreSQL**: Usa `$1, $2, ...` em vez de `?`. Nomes de colunas dinâmicos (cooldowns) usam aspas: `"${acao}"`.
- **Lazy decay**: O decaimento de stats não usa cron — aplica-se apenas quando o usuário interage, calculando horas decorridas desde `ultima_interacao`.
- **Canvas graceful fallback**: `canvas` nativo não compila no Node 24 — o bot funciona sem sprites com fallback silencioso.
- **ESM puro**: Todo o projeto usa `import/export`, sem `require()`.

## Product

Bot Discord com 5 slash commands: `/pet` (painel interativo), `/diario` (recompensa diária), `/loja` (compras), `/ranking` (top pets), `/ajuda`. Pets evoluem em 5 estágios × 4 caminhos, têm 7 stats com decaimento temporal, sistema de cartas (5 raridades), economia com moedas e gemas, e 11 eventos aleatórios.

## User preferences

- Tudo em pt-BR (mensagens, nomes de comandos, descrições)
- Deploy no Railway com PostgreSQL plugin (DATABASE_URL injetado automaticamente)

## Gotchas

- Sempre usar `await` em todas as funções que tocam o banco — todas são async após a migração pg
- `pnpm add` no subpacote: `cd artifacts/api-server && pnpm add <pkg>`
- Canvas falha no build (Node 24) — esperado, o bot funciona sem ele
- `INSERT OR IGNORE` do SQLite → `INSERT ... ON CONFLICT DO NOTHING` no PostgreSQL

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
