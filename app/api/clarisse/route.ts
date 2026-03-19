import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const { data: existing } = await supabaseAdmin.from('clarisse_config').select('id').single()

  if (existing) {
    await supabaseAdmin.from('clarisse_config')
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
  } else {
    await supabaseAdmin.from('clarisse_config').insert(body)
  }

  return NextResponse.json({ ok: true })
}

export async function GET() {
  const { data } = await supabaseAdmin.from('clarisse_config').select('*').single()
  return NextResponse.json(data)
}
