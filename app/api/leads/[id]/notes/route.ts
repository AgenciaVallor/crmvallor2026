import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { notes } = await req.json()
  await supabaseAdmin.from('leads').update({ notes }).eq('id', params.id)
  return NextResponse.json({ ok: true })
}
