import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { buildClarisseResponse } from '@/lib/clarisse'
import { sendMessage } from '@/lib/evolution'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Ignorar mensagens enviadas pelo próprio bot
    if (body.data?.key?.fromMe) return NextResponse.json({ ok: true })

    const event   = body.event
    const phone   = body.data?.key?.remoteJid as string
    const text    = body.data?.message?.conversation || body.data?.message?.extendedTextMessage?.text || ''
    const instance = body.instance as string

    if (!phone || !text || event !== 'messages.upsert') return NextResponse.json({ ok: true })

    // Buscar lead pelo telefone
    const { data: lead } = await supabaseAdmin
      .from('leads')
      .select('*')
      .eq('phone', phone)
      .single()

    if (!lead) return NextResponse.json({ ok: true }) // Lead não está na base

    // Ignorar leads descadastrados
    if (lead.status === 'unsubscribed') return NextResponse.json({ ok: true })

    // Buscar config da Clarisse
    const { data: config } = await supabaseAdmin
      .from('clarisse_config')
      .select('*')
      .single()

    if (!config) return NextResponse.json({ error: 'Config não encontrada' }, { status: 500 })

    // Salvar mensagem do lead
    await supabaseAdmin.from('conversations').insert({
      lead_id: lead.id, role: 'user', content: text
    })

    // Buscar histórico
    const { data: history } = await supabaseAdmin
      .from('conversations')
      .select('*')
      .eq('lead_id', lead.id)
      .order('created_at', { ascending: true })
      .limit(20)

    // Gerar resposta da Clarisse
    const { reply, scoreIncrease, newTemperature } = await buildClarisseResponse(
      lead.id, text, config, history || []
    )

    // Calcular novo score e temperatura
    const newScore = Math.min(lead.score + scoreIncrease, 100)
    let temperature = lead.temperature
    if (newTemperature === 'unsubscribed') {
      temperature = 'cold'
    } else if (newTemperature === 'hot' || newScore >= config.score_hot) {
      temperature = 'hot'
    } else if (newScore >= config.score_warm) {
      temperature = 'warm'
    }

    const newStatus = newTemperature === 'unsubscribed' ? 'unsubscribed'
      : lead.status === 'pending' || lead.status === 'sent' ? 'replied'
      : lead.status

    // Atualizar lead
    await supabaseAdmin.from('leads').update({
      status: newStatus,
      temperature,
      score: newScore,
      last_message: text.slice(0, 200),
      last_contact: new Date().toISOString(),
    }).eq('id', lead.id)

    // Delay humanizado antes de responder
    const delay = (config.delay_min_sec + Math.random() * (config.delay_max_sec - config.delay_min_sec)) * 1000
    await new Promise(r => setTimeout(r, Math.min(delay, 5000))) // Max 5s no webhook

    // Enviar resposta
    const phoneNum = phone.replace('@s.whatsapp.net', '')
    await sendMessage(instance, phoneNum, reply)

    // Salvar resposta da Clarisse
    await supabaseAdmin.from('conversations').insert({
      lead_id: lead.id, role: 'assistant', content: reply
    })

    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    console.error('Webhook error:', e)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
