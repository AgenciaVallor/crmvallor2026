import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST() {
  // Resetar contador diário de todas as instâncias
  await supabaseAdmin
    .from('instances')
    .update({ sent_today: 0 })
    .neq('id', '00000000-0000-0000-0000-000000000000') // update all

  // Snapshot métricas do dia anterior
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const dateStr = yesterday.toISOString().split('T')[0]

  const { data: leads } = await supabaseAdmin
    .from('leads')
    .select('status,temperature,last_contact')

  const dayLeads = (leads || []).filter(l =>
    l.last_contact?.startsWith(dateStr)
  )

  await supabaseAdmin.from('daily_metrics').upsert({
    date:       dateStr,
    sent:       dayLeads.filter(l => l.status === 'sent').length,
    replied:    dayLeads.filter(l => l.status === 'replied').length,
    hot_leads:  dayLeads.filter(l => l.temperature === 'hot').length,
    warm_leads: dayLeads.filter(l => l.temperature === 'warm').length,
    cold_leads: dayLeads.filter(l => l.temperature === 'cold').length,
    converted:  dayLeads.filter(l => l.status === 'converted').length,
  })

  return NextResponse.json({ ok: true, reset_date: dateStr })
}
