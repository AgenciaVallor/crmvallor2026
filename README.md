# Clarisse System — Agência Vallor

Sistema completo de prospecção ativa com IA para WhatsApp.
**Stack:** Next.js 14 · Supabase · Evolution API · Vercel · Anthropic Claude

---

## O que o sistema faz

- **Importa listas CSV** de leads com mapeamento automático de colunas
- **Dispara mensagens** automaticamente via WhatsApp Web (Evolution API — sem custo de API oficial)
- **Clarisse** conduz a conversa, faz 3 perguntas de qualificação e pontua cada lead
- **Classifica automaticamente** leads em Frio / Morno / Quente por score
- **Painel SDR** com fila de leads quentes, histórico completo da conversa e ações rápidas
- **Follow-up automático** D+1, D+3 e D+7 para leads sem resposta
- **Dashboard** com métricas em tempo real: disparados, responderam, leads quentes
- **Cron jobs** automáticos via Vercel — roda sem intervenção manual

---

## Pré-requisitos

| Serviço | Custo | Para quê |
|---|---|---|
| [Vercel](https://vercel.com) | Grátis | Hospedar o Next.js |
| [Supabase](https://supabase.com) | Grátis (free tier) | Banco de dados e autenticação |
| [GitHub](https://github.com) | Grátis | Repositório + CI/CD |
| [Evolution API](https://github.com/EvolutionAPI/evolution-api) | Grátis (self-hosted) | WhatsApp Web sem custo |
| [Anthropic API](https://anthropic.com) | ~R$15-40/mês | IA da Clarisse |

---

## Deploy passo a passo

### 1. Supabase — criar o banco

1. Crie uma conta em [supabase.com](https://supabase.com)
2. Crie um novo projeto
3. Vá em **SQL Editor** e cole todo o conteúdo de `supabase/schema.sql`
4. Execute — todas as tabelas e views serão criadas
5. Anote as credenciais em **Settings → API**:
   - `Project URL`
   - `anon public key`
   - `service_role key`

### 2. Evolution API — subir o WhatsApp

**Opção A — VPS (recomendado para produção):**
```bash
# Em qualquer VPS Ubuntu (DigitalOcean, Hostinger, etc.)
git clone https://github.com/EvolutionAPI/evolution-api.git
cd evolution-api
cp .env.example .env
# Edite o .env: defina AUTHENTICATION_API_KEY=sua_chave_secreta
docker-compose up -d
```

**Opção B — Railway (sem servidor próprio):**
- Acesse [railway.app](https://railway.app)
- Deploy do template oficial da Evolution API
- Configure a variável `AUTHENTICATION_API_KEY`

Anote a URL do servidor e a API key.

### 3. GitHub — subir o código

```bash
git init
git add .
git commit -m "feat: clarisse system inicial"
git remote add origin https://github.com/SEU_USUARIO/clarisse-system.git
git push -u origin main
```

### 4. Vercel — deploy automático

1. Acesse [vercel.com](https://vercel.com) e conecte seu GitHub
2. Importe o repositório `clarisse-system`
3. Configure as **Environment Variables**:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
EVOLUTION_API_URL=https://sua-evolution-api.com
EVOLUTION_API_KEY=sua_chave_aqui
ANTHROPIC_API_KEY=sk-ant-...
```

4. Clique em **Deploy**
5. Em **Settings → Cron Jobs**, os jobs já estão configurados no `vercel.json`:
   - `/api/dispatch` — dispara a cada 10min (seg-sáb, 08h-20h)
   - `/api/followup` — follow-up 4x ao dia
   - `/api/reset-daily` — reseta contadores à meia-noite

### 5. Configurar webhook na Evolution API

Após o deploy, copie a URL do seu app no Vercel (ex: `https://clarisse-vallor.vercel.app`).

No painel da Evolution API (ou via API):
```json
POST /webhook/set/Atendimento Vallor
{
  "url": "https://clarisse-vallor.vercel.app/api/webhook/evolution",
  "events": ["messages.upsert"]
}
```

Ou via curl:
```bash
curl -X POST https://sua-evolution.com/webhook/set/Atendimento%20Vallor \
  -H "apikey: sua_chave" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://clarisse-vallor.vercel.app/api/webhook/evolution","events":["messages.upsert"]}'
```

---

## Uso do sistema

### Fluxo completo

```
1. Acesse /leads → importe um CSV
   Colunas: Decisor, Telefone, Empresa, Segmento

2. Selecione a instância WhatsApp e clique "Importar"

3. Clique ▶ Play na lista para ativar

4. O sistema dispara automaticamente a cada 10 minutos
   (40-90s de delay entre cada mensagem)

5. Quando o lead responde, a Clarisse assume a conversa

6. Lead atinge score ≥ 71 → aparece na fila SDR (/sdr)

7. SDR vê histórico completo + contexto e liga para o lead
```

### Colunas aceitas no CSV

O sistema mapeia automaticamente variações de nome de coluna:

| Campo | Colunas aceitas |
|---|---|
| Telefone | `telefone`, `phone`, `celular`, `whatsapp`, `tel` |
| Nome | `decisor`, `nome`, `name`, `contato`, `responsavel` |
| Empresa | `empresa`, `company`, `razao_social`, `negocio` |
| Segmento | `segmento`, `segment`, `setor`, `ramo` |

### Integração com N8N existente

O N8N pode continuar sendo usado para:
- Alimentar listas via webhook: `POST /api/leads/upload`
- Consultar leads quentes: view `hot_leads_for_sdr` no Supabase
- Disparar o motor manualmente: `POST /api/dispatch`

O webhook da Clarisse (`/api/webhook/evolution`) substitui o `Atendente3` do seu workflow atual.

---

## Limites seguros para evitar banimento

| Métrica | Valor recomendado |
|---|---|
| Disparos por instância/dia | ≤ 200 |
| Delay entre mensagens | 40–90 segundos |
| Horário ativo | 08h–20h, seg–sáb |
| Instâncias em paralelo | 2–5 |
| Meta diária (5 instâncias) | ~500–1000 disparos |

---

## Estrutura do projeto

```
clarisse-system/
├── app/
│   ├── (app)/
│   │   ├── dashboard/      # Métricas e gráficos
│   │   ├── leads/          # Upload CSV e gestão de listas
│   │   ├── sdr/            # Fila de leads quentes
│   │   ├── instances/      # Gerenciar instâncias WhatsApp
│   │   └── settings/       # Configurar a Clarisse
│   └── api/
│       ├── leads/          # CRUD de leads e upload
│       ├── instances/      # Gerenciar instâncias
│       ├── dispatch/       # Motor de disparo (cron)
│       ├── followup/       # Follow-up automático (cron)
│       ├── clarisse/       # Config da IA
│       ├── reset-daily/    # Reset contadores (cron)
│       └── webhook/
│           └── evolution/  # Recebe mensagens do WhatsApp
├── lib/
│   ├── supabase.ts         # Cliente + tipos
│   ├── evolution.ts        # Cliente Evolution API
│   └── clarisse.ts         # Motor de IA (Anthropic)
├── supabase/
│   └── schema.sql          # Schema completo do banco
└── vercel.json             # Cron jobs automáticos
```

---

## Suporte e próximos passos

- [ ] Autenticação com Supabase Auth (login para o painel)
- [ ] Multi-tenant (vários clientes na mesma instância)
- [ ] Relatório exportável por lista
- [ ] Integração direta com Google Sheets (substituir o N8N)
- [ ] App mobile para SDR (PWA)
