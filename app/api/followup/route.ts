import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateFollowUp } from '@/lib/clarisse'
import { sendMessage } from '@/lib/evolution'

export async function POST() {
  const { data: config } = await supabaseAdmin.from('clarisse_config').select('*').single()
  if (!config) return NextResponse.json({ error: 'Config não encontrada' }, { status: 500 })

  const now   = new Date()
  const hour  = now.getHours()
  if (hour < config.active_hours_start || hour >= config.active_hours_end) {
    return NextResponse.json({ skipped: 'Fora do horário' })
  }

  // Leads que receberam mensagem mas não responderam
  const dayIntervals = [config.followup_d1, config.followup_d3, config.followup_d7]
  let totalSent = 0

  for (const days of dayIntervals) {
    const cutoffDate = new Date(now)
    cutoffDate.setDate(cutoffDate.getDate() - days)
    const cutoffStart = new Date(cutoffDate); cutoffStart.setHours(0, 0, 0, 0)
    const cutoffEnd   = new Date(cutoffDate); cutoffEnd.setHours(23, 59, 59, 999)

    const { data: leads } = await supabaseAdmin
      .from('leads')
      .select('*, instances(name)')
      .eq('status', 'sent')
      .gte('last_contact', cutoffStart.toISOString())
      .lte('last_contact', cutoffEnd.toISOString())
      .neq('temperature', 'cold' )
      .limit(30)

    for (const lead of (leads || [])) {
      try {
        // Buscar histórico
        const { data: history } = await supabaseAdmin
          .from('conversations')
          .select('*')
          .eq('lead_id', lead.id)
          .order('created_at', { ascending: true })
          .limit(10)

        const message = await generateFollowUp(history || [], config)
        const phone   = lead.phone.replace('@s.whatsapp.net', '')
        const instName = (lead.instances as { name: string } | null)?.name || 'Atendimento Vallor'

        await sendMessage(instName, phone, message)

        await supabaseAdmin.from('conversations').insert({
          lead_id: lead.id, role: 'assistant', content: message
        })

        await supabaseAdmin.from('leads').update({
          last_message: message,
          last_contact: now.toISOString(),
        }).eq('id', lead.id)

        totalSent++

        // Delay entre follow-ups
        const delay = config.delay_min_sec * 1000 +
          Math.random() * (config.delay_max_sec - config.delay_min_sec) * 1000
        await new Promise(r => setTimeout(r, Math.min(delay, 3000)))
      } catch (e) {
        console.error('Follow-up error:', lead.id, e)
      }
    }
  }

  return NextResponse.json({ sent: totalSent })
}
