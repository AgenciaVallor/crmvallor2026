import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const { name } = await req.json()
  if (!name) return NextResponse.json({ error: 'Nome obrigatório' }, { status: 400 })

  const { data, error } = await supabaseAdmin
    .from('instances')
    .insert({ name, status: 'disconnected', daily_limit: 200, sent_today: 0 })
    .select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ instance: data })
}

export async function GET() {
  const { data } = await supabaseAdmin.from('instances').select('*').order('created_at')
  return NextResponse.json({ instances: data })
}
