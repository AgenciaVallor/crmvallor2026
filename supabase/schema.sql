-- ============================================================
-- CLARISSE SYSTEM — Schema Supabase
-- Execute este arquivo inteiro no SQL Editor do Supabase
-- ============================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================
-- INSTÂNCIAS WHATSAPP
-- ============================================================
CREATE TABLE IF NOT EXISTS instances (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL UNIQUE,
  phone       TEXT,
  status      TEXT DEFAULT 'disconnected', -- connected | disconnected | banned
  daily_limit INT  DEFAULT 200,
  sent_today  INT  DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- LISTAS DE LEADS
-- ============================================================
CREATE TABLE IF NOT EXISTS lead_lists (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  total       INT  DEFAULT 0,
  pending     INT  DEFAULT 0,
  sent        INT  DEFAULT 0,
  replied     INT  DEFAULT 0,
  status      TEXT DEFAULT 'pending', -- pending | running | paused | done
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- LEADS
-- ============================================================
CREATE TABLE IF NOT EXISTS leads (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  list_id      UUID REFERENCES lead_lists(id) ON DELETE CASCADE,
  name         TEXT,
  phone        TEXT NOT NULL,
  company      TEXT,
  segment      TEXT,
  source       TEXT DEFAULT 'csv', -- csv | instagram | form | manual
  status       TEXT DEFAULT 'pending', -- pending | sent | replied | qualified | converted | unsubscribed
  temperature  TEXT DEFAULT 'cold',    -- cold | warm | hot
  score        INT  DEFAULT 0,
  instance_id  UUID REFERENCES instances(id),
  session_id   TEXT,
  last_message TEXT,
  last_contact TIMESTAMPTZ,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_phone       ON leads(phone);
CREATE INDEX IF NOT EXISTS idx_leads_status      ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_temperature ON leads(temperature);
CREATE INDEX IF NOT EXISTS idx_leads_list_id     ON leads(list_id);

-- ============================================================
-- CONVERSAS (histórico de mensagens)
-- ============================================================
CREATE TABLE IF NOT EXISTS conversations (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id     UUID REFERENCES leads(id) ON DELETE CASCADE,
  role        TEXT NOT NULL, -- user | assistant
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conv_lead_id ON conversations(lead_id);

-- ============================================================
-- DISPAROS AGENDADOS
-- ============================================================
CREATE TABLE IF NOT EXISTS dispatch_queue (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lead_id      UUID REFERENCES leads(id) ON DELETE CASCADE,
  instance_id  UUID REFERENCES instances(id),
  message      TEXT NOT NULL,
  status       TEXT DEFAULT 'queued', -- queued | sent | failed
  scheduled_at TIMESTAMPTZ DEFAULT NOW(),
  sent_at      TIMESTAMPTZ,
  error        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_queue_status ON dispatch_queue(status);

-- ============================================================
-- CONFIGURAÇÃO DA CLARISSE
-- ============================================================
CREATE TABLE IF NOT EXISTS clarisse_config (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT DEFAULT 'Clarisse',
  system_prompt   TEXT NOT NULL DEFAULT 'Você é Clarisse, assistente comercial da Agência Vallor. Sua missão é qualificar leads de forma natural e humanizada via WhatsApp.',
  greeting_msgs   JSONB DEFAULT ''[
    "Olá {nome}, tudo bem?",
    "Oi {nome}, como vai?",
    "Olá {nome}, está podendo falar?"
  ]'',
  questions       JSONB DEFAULT ''[
    {"order": 1, "text": "Qual o seu segmento de atuação?", "field": "segment", "score_weight": 20},
    {"order": 2, "text": "Você já investe em marketing digital atualmente?", "field": "invests", "score_weight": 30},
    {"order": 3, "text": "Qual o seu principal objetivo agora — mais leads, mais visibilidade ou mais vendas?", "field": "goal", "score_weight": 30}
  ]'',
  score_hot       INT DEFAULT 71,
  score_warm      INT DEFAULT 40,
  followup_d1     INT DEFAULT 1,
  followup_d3     INT DEFAULT 3,
  followup_d7     INT DEFAULT 7,
  delay_min_sec   INT DEFAULT 40,
  delay_max_sec   INT DEFAULT 90,
  active_hours_start INT DEFAULT 8,
  active_hours_end   INT DEFAULT 20,
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Inserir config padrão
INSERT INTO clarisse_config (id) VALUES (uuid_generate_v4())
ON CONFLICT DO NOTHING;

-- ============================================================
-- MÉTRICAS DIÁRIAS (cache de dashboard)
-- ============================================================
CREATE TABLE IF NOT EXISTS daily_metrics (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date        DATE NOT NULL UNIQUE,
  sent        INT DEFAULT 0,
  replied     INT DEFAULT 0,
  hot_leads   INT DEFAULT 0,
  warm_leads  INT DEFAULT 0,
  cold_leads  INT DEFAULT 0,
  converted   INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- ROW LEVEL SECURITY (básico — ajuste conforme auth)
-- ============================================================
ALTER TABLE instances       ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_lists      ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads           ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations   ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatch_queue  ENABLE ROW LEVEL SECURITY;
ALTER TABLE clarisse_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_metrics   ENABLE ROW LEVEL SECURITY;

-- Política aberta para service_role (N8N e servidor)
CREATE POLICY "service_role_all" ON instances       FOR ALL USING (true);
CREATE POLICY "service_role_all" ON lead_lists      FOR ALL USING (true);
CREATE POLICY "service_role_all" ON leads           FOR ALL USING (true);
CREATE POLICY "service_role_all" ON conversations   FOR ALL USING (true);
CREATE POLICY "service_role_all" ON dispatch_queue  FOR ALL USING (true);
CREATE POLICY "service_role_all" ON clarisse_config FOR ALL USING (true);
CREATE POLICY "service_role_all" ON daily_metrics   FOR ALL USING (true);

-- ============================================================
-- FUNÇÃO: atualizar updated_at automaticamente
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_instances_updated_at
  BEFORE UPDATE ON instances
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- VIEWS ÚTEIS
-- ============================================================

-- View: leads quentes para SDR
CREATE OR REPLACE VIEW hot_leads_for_sdr AS
SELECT
  l.id, l.name, l.phone, l.company, l.segment,
  l.score, l.temperature, l.last_message, l.last_contact,
  l.notes, l.session_id,
  ll.name AS list_name,
  (SELECT content FROM conversations WHERE lead_id = l.id ORDER BY created_at DESC LIMIT 1) AS last_ai_message,
  (SELECT COUNT(*) FROM conversations WHERE lead_id = l.id) AS msg_count
FROM leads l
LEFT JOIN lead_lists ll ON l.list_id = ll.id
WHERE l.temperature = 'hot' AND l.status NOT IN ('converted','unsubscribed')
ORDER BY l.score DESC, l.last_contact DESC;

-- View: métricas de hoje
CREATE OR REPLACE VIEW today_metrics AS
SELECT
  COUNT(*) FILTER (WHERE status = 'sent')      AS sent_today,
  COUNT(*) FILTER (WHERE status = 'replied')   AS replied_today,
  COUNT(*) FILTER (WHERE temperature = 'hot')  AS hot_today,
  COUNT(*) FILTER (WHERE temperature = 'warm') AS warm_today,
  COUNT(*) FILTER (WHERE temperature = 'cold') AS cold_today,
  COUNT(*) FILTER (WHERE status = 'converted') AS converted_today
FROM leads
WHERE DATE(created_at) = CURRENT_DATE OR DATE(last_contact) = CURRENT_DATE;
