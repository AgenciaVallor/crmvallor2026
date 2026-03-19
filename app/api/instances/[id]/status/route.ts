import { NextRequest, NextResponse } from 'next/server'
import { getInstanceStatus } from '@/lib/evolution'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(_: NextRequest, { params }: { params: { id: string } }) {
  const { data: inst } = await supabaseAdmin.from('instances').select('name').eq('id', params.id).single()
  if (!inst) return NextResponse.json({ error: 'Não encontrada' }, { status: 404 })

  try {
    const result = await getInstanceStatus(inst.name)
    const state  = result?.instance?.state || 'close'
    const status = state === 'open' ? 'connected' : 'disconnected'

    await supabaseAdmin.from('instances').update({ status }).eq('id', params.id)
    return NextResponse.json({ status })
  } catch {
    return NextResponse.json({ status: 'disconnected' })
  }
}
