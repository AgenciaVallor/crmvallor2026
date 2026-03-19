import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getQRCode, getInstanceStatus } from '@/lib/evolution'

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await supabaseAdmin.from('instances').delete().eq('id', params.id)
  return NextResponse.json({ ok: true })
}
