import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendMessage } from '@/lib/evolution'
import { generateGreeting } from '@/lib/clarisse'

// Esta rota é chamada pelo N8N (cron */10 08-20 * * 1-6)
// ou pode ser chamada por um Vercel Cron Job
export async function POST(req: NextRequest) {
  // Verificar hora ativa
  const { data: config } = await supabaseAdmin.from('clarisse_config').select('*').single()
  if (!config) return NextResponse.json({ error: 'Config não encontrada' }, { status: 500 })

  const hour = new Date().getHours()
  if (hour < config.active_hours_start || hour >= config.active_hours_end) {
    return NextResponse.json({ skipped: 'Fora do horário ativo' })
  }

  // Verificar dia da semana (seg-sáb = 1-6)
  const dow = new Date().getDay()
  if (dow === 0) return NextResponse.json({ skipped: 'Domingo' })

  // Buscar instâncias disponíveis
  const { data: instances } = await supabaseAdmin
    .from('instances')
    .select('*')
    .eq('status', 'connected')

  if (!instances?.length) return NextResponse.json({ skipped: 'Nenhuma instância conectada' })

  // Calcular slots disponíveis por instância
  const available = instances.filter(i => i.sent_today < i.daily_limit)
  if (!available.length) return NextResponse.json({ skipped: 'Limite diário atingido em todas as instâncias' })

  // Buscar próximos leads pendentes
  const batchSize = Math.min(10, available.reduce((s, i) => s + (i.daily_limit - i.sent_today), 0))

  const { data: leads } = await supabaseAdmin
    .from('leads')
    .select('*, lead_lists!inner(status)')
    .eq('status', 'pending')
    .eq('lead_lists.status', 'running')
    .limit(batchSize)

  if (!leads?.length) return NextResponse.json({ processed: 0, message: 'Sem leads pendentes' })

  let sent = 0
  let instIdx = 0

  for (const lead of leads) {
    const inst = available[instIdx % available.length]
    instIdx++

    try {
      // Gerar mensagem de abertura
      const message = await generateGreeting(lead.name || '', config)

      // Delay aleatório entre mensagens
      const delay = config.delay_min_sec * 1000 +
        Math.random() * (config.delay_max_sec - config.delay_min_sec) * 1000

      await new Promise(r => setTimeout(r, delay))

      // Enviar via Evolution API
      const phone = lead.phone.replace('@s.whatsapp.net', '')
      await sendMessage(inst.name, phone, message)

      // Atualizar lead
      await supabaseAdmin.from('leads').update({
        status: 'sent',
        instance_id: inst.id,
        last_contact: new Date().toISOString(),
        last_message: message,
      }).eq('id', lead.id)

      // Salvar no histórico de conversas
      await supabaseAdmin.from('conversations').insert({
        lead_id: lead.id, role: 'assistant', content: message
      })

      // Registrar na fila
      await supabaseAdmin.from('dispatch_queue').insert({
        lead_id: lead.id, instance_id: inst.id,
        message, status: 'sent', sent_at: new Date().toISOString()
      })

      // Incrementar contador da instância
      await supabaseAdmin.from('instances')
        .update({ sent_today: inst.sent_today + sent + 1 })
        .eq('id', inst.id)

      sent++
    } catch (e) {
      console.error(`Erro ao enviar para ${lead.phone}:`, e)
      await supabaseAdmin.from('dispatch_queue').insert({
        lead_id: lead.id, instance_id: inst.id,
        message: '', status: 'failed',
        error: e instanceof Error ? e.message : 'Erro desconhecido'
      })
    }
  }

  return NextResponse.json({ processed: leads.length, sent })
}
