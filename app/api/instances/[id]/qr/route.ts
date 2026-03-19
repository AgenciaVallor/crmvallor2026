import { NextRequest, NextResponse } from 'next/server'
import { getQRCode } from '@/lib/evolution'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const { data: inst } = await supabaseAdmin.from('instances').select('name').eq('id', params.id).single()
  if (!inst) return NextResponse.json({ error: 'Instância não encontrada' }, { status: 404 })

  try {
    const result = await getQRCode(inst.name)
    const qr = result?.qrcode?.base64 || result?.base64 || null
    return NextResponse.json({ qr })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro ao buscar QR' }, { status: 500 })
  }
}
