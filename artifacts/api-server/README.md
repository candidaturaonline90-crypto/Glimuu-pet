# 🐾 PetBot — Bot de Pet Virtual para Discord

Um bot Discord completo de pet virtual ao estilo Tamagotchi/Pou, com sistema RPG, cartas colecionáveis, evolução e interface interativa totalmente em **Português Brasileiro**.

## ✨ Funcionalidades

- 🎮 **Interface interativa** com botões, menus e embeds dinâmicos
- 🐾 **Sistema de pet completo** com 7 atributos e decaimento temporal
- ✨ **4 caminhos de evolução** (Normal, Sombrio, Místico, Corrompido)
- 🃏 **Sistema de cartas** com 5 raridades e efeitos especiais
- 😊 **Personalidades dinâmicas** baseadas no comportamento do dono
- 💰 **Economia completa** com moedas e gemas
- 🎲 **Eventos aleatórios** que afetam o pet
- 🎨 **Sprites pixel art** gerados automaticamente
- 🖼️ **Cards visuais** renderizados com Canvas

## 🚀 Configuração

### 1. Pré-requisitos

- Node.js 18+ 
- Uma aplicação Discord em https://discord.com/developers/applications

### 2. Instalação

```bash
# Instale as dependências
pnpm install

# Copie o arquivo de configuração
cp .env.example .env
```

### 3. Configure o .env

```env
DISCORD_TOKEN=seu_token_aqui
CLIENT_ID=seu_client_id_aqui
PORT=8080
```

**Como obter as credenciais:**
1. Acesse https://discord.com/developers/applications
2. Crie uma nova aplicação
3. Em "Bot" → copie o **Token**
4. Em "General Information" → copie o **Application ID** (Client ID)

### 4. Convide o bot ao servidor

No Discord Developer Portal, vá em OAuth2 → URL Generator:
- Selecione: `bot` + `applications.commands`
- Permissões: `Send Messages`, `Use Slash Commands`, `Attach Files`, `Embed Links`

### 5. Registre os comandos Slash

```bash
# Deploy dos slash commands
pnpm run deploy
```

### 6. Inicie o bot

```bash
# Modo desenvolvimento
pnpm run dev

# Os sprites são gerados automaticamente na primeira execução
# Para gerar manualmente:
pnpm run sprites
```

## 📋 Comandos

| Comando | Descrição |
|---------|-----------|
| `/pet` | Abre o painel interativo do seu pet |
| `/ranking` | Vê o ranking dos pets mais poderosos |
| `/loja` | Compra itens e pacotes de cartas |
| `/diario` | Coleta a recompensa diária (22h cooldown) |
| `/ajuda` | Guia completo do bot |

## 🎮 Como Jogar

1. Use `/pet` para criar seu pet (dê um nome se quiser!)
2. Use os **botões** no painel para cuidar do seu pet:
   - 🍖 **Alimentar** — Recupera fome
   - 💧 **Dar Água** — Recupera sede
   - 🎮 **Brincar** — Aumenta felicidade
   - 😴 **Dormir** — Recupera energia
   - 💊 **Curar** — Usa poção de cura (precisa ter no inventário)
   - 🧼 **Limpar** — Melhora higiene
   - 🎁 **Inventário** — Usa itens
   - 🃏 **Cartas** — Equipa/desequipa cartas
3. As stats **diminuem com o tempo** mesmo offline!
4. Compre itens na `/loja` para ter estoque
5. Colete a `/diario` todos os dias

## 📊 Sistema de Stats

| Stat | Decai | Nota |
|------|-------|------|
| 🍖 Fome | -6%/hora | |
| 💧 Sede | -9%/hora | Mais rápida! |
| 😊 Felicidade | -4%/hora | |
| 🧼 Higiene | -3%/hora | |
| ⚡ Energia | -2%/hora | Recupera dormindo |
| 🧠 Sanidade | -1.5%/hora+ | Piora com stats críticas |
| ❤️ Saúde | Estável | Cai se fome/sede = 0 |

## ✨ Evoluções

### Estágios (por Nível)
- 🥚 **Ovo** — Nível 1-4
- 🐣 **Filhote** — Nível 5-14
- 🐥 **Jovem** — Nível 15-29
- ✨ **Adulto** — Nível 30-49
- 👑 **Ancião** — Nível 50+

### Caminhos de Evolução
- 🌟 **Normal** — Caminho equilibrado
- 🌑 **Sombrio** — Sanidade < 40%
- 💫 **Místico** — Felicidade + Sanidade altas + cartas místicas
- ☠️ **Corrompido** — Sanidade crítica < 15%

## 🃏 Cartas

| Raridade | Chance |
|----------|--------|
| ⬜ Comum | 65% |
| 🔵 Rara | 20% |
| 🟣 Épica | 10% |
| 🟡 Lendária | 4% |
| 🌟 Mítica | 1% |

**Cartas disponíveis:**
- 🔥 Núcleo de Chamas (Épica)
- 🦠 Parasita (Rara)
- ✨ Bênção Sagrada (Lendária)
- 👁️ Olho Sombrio (Épica)
- 🌙 Cristal Lunar (Mítica)
- 🖤 Coração Sombrio (Lendária)
- 💚 Amuleto da Vida (Rara)
- E muito mais!

## 😊 Personalidades

O pet desenvolve personalidade com base no tratamento:

| Personalidade | Emoji | Como Desenvolver |
|---------------|-------|-----------------|
| Neutro | 😐 | Estado padrão |
| Fofo | 🥰 | Alta felicidade |
| Carente | 🥺 | Brincar com stats baixas |
| Brincalhão | 🎉 | Brincar frequentemente |
| Preguiçoso | 😴 | Dormir muito |
| Agressivo | 😤 | Sanidade baixa por tempo |
| Corajoso | ⚔️ | Saúde sempre alta |
| Sombrio | 🌑 | Sanidade muito baixa |
| Místico | 🔮 | Alta sanidade + cartas místicas |

## 🏗️ Estrutura do Projeto

```
src/
├── commands/       # Slash commands (/pet, /loja, etc.)
├── events/         # Eventos Discord (ready, interactionCreate)
├── systems/        # Lógica dos sistemas (pet, evolução, cartas...)
├── database/       # Conexão e esquema SQLite
├── utils/          # Utilitários (embeds, canvas, progress bars...)
├── models/         # Operações de banco de dados
├── components/     # Construtores de UI (botões, menus, painéis)
└── scripts/        # Scripts auxiliares (gerador de sprites)
assets/
└── sprites/
    ├── egg/        # Sprites de ovo
    ├── emotions/   # Sprites de emoção
    └── evolutions/ # Sprites de evolução
data/
└── petbot.db       # Banco de dados SQLite (criado automaticamente)
```

## 🔧 Scripts

```bash
pnpm run dev      # Inicia o bot em modo desenvolvimento
pnpm run deploy   # Registra os slash commands no Discord
pnpm run sprites  # Gera sprites placeholder com Canvas
pnpm run build    # Faz build para produção
```

## 🌐 Variáveis de Ambiente

| Variável | Obrigatório | Descrição |
|----------|-------------|-----------|
| `DISCORD_TOKEN` | ✅ | Token do bot Discord |
| `CLIENT_ID` | ✅ | ID da aplicação Discord |
| `PORT` | ❌ | Porta do servidor health (padrão: 8080) |
| `GUILD_ID` | ❌ | ID do servidor para deploy rápido de comandos |
| `DATABASE_PATH` | ❌ | Caminho do banco SQLite |

## 🆘 Suporte

Se tiver problemas:
1. Verifique se o `.env` está configurado corretamente
2. Execute `pnpm run sprites` para gerar os sprites
3. Execute `pnpm run deploy` antes de iniciar o bot
4. Verifique as permissões do bot no servidor Discord

---

*Feito com ❤️ para a comunidade Discord brasileira*
