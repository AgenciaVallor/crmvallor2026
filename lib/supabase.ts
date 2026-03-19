import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const service = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Cliente público (browser)
export const supabase = createClient(url, anon)

// Cliente admin (server only — nunca expor no browser)
export const supabaseAdmin = createClient(url, service)

export type Lead = {
  id: string
  list_id: string | null
  name: string | null
  phone: string
  company: string | null
  segment: string | null
  source: string
  status: 'pending' | 'sent' | 'replied' | 'qualified' | 'converted' | 'unsubscribed'
  temperature: 'cold' | 'warm' | 'hot'
  score: number
  instance_id: string | null
  session_id: string | null
  last_message: string | null
  last_contact: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type LeadList = {
  id: string
  name: string
  total: number
  pending: number
  sent: number
  replied: number
  status: 'pending' | 'running' | 'paused' | 'done'
  created_at: string
}

export type Instance = {
  id: string
  name: string
  phone: string | null
  status: 'connected' | 'disconnected' | 'banned'
  daily_limit: number
  sent_today: number
  created_at: string
  updated_at: string
}

export type ClarisseConfig = {
  id: string
  name: string
  system_prompt: string
  greeting_msgs: string[]
  questions: { order: number; text: string; field: string; score_weight: number }[]
  score_hot: number
  score_warm: number
  followup_d1: number
  followup_d3: number
  followup_d7: number
  delay_min_sec: number
  delay_max_sec: number
  active_hours_start: number
  active_hours_end: number
  updated_at: string
}

export type Conversation = {
  id: string
  lead_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export type DailyMetric = {
  date: string
  sent: number
  replied: number
  hot_leads: number
  warm_leads: number
  cold_leads: number
  converted: number
}
