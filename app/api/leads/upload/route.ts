import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import Papa from 'papaparse'

export async function POST(req: NextRequest) {
  try {
    const form     = await req.formData()
    const file     = form.get('file') as File
    const name     = form.get('name') as string
    const instId   = form.get('instance_id') as string

    if (!file || !name) return NextResponse.json({ error: 'Arquivo e nome obrigatórios' }, { status: 400 })

    const text = await file.text()
    const { data: rows } = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true })

    if (!rows.length) return NextResponse.json({ error: 'CSV vazio' }, { status: 400 })

    // Criar lista
    const { data: list, error: listErr } = await supabaseAdmin
      .from('lead_lists')
      .insert({ name, total: rows.length, pending: rows.length, status: 'pending' })
      .select().single()

    if (listErr || !list) return NextResponse.json({ error: listErr?.message }, { status: 500 })

    // Mapear colunas flexivelmente
    const phoneKeys    = ['telefone', 'phone', 'celular', 'whatsapp', 'tel']
    const nameKeys     = ['decisor', 'nome', 'name', 'contato', 'responsavel']
    const companyKeys  = ['empresa', 'company', 'razao_social', 'negocio']
    const segmentKeys  = ['segmento', 'segment', 'setor', 'ramo']

    function findCol(row: Record<string, string>, keys: string[]) {
      const lkeys = Object.keys(row).map(k => k.toLowerCase().trim())
      const match = keys.find(k => lkeys.includes(k))
      if (!match) return ''
      const origKey = Object.keys(row).find(k => k.toLowerCase().trim() === match) || ''
      return row[origKey] || ''
    }

    const leads = rows.map(row => {
      let phone = findCol(row, phoneKeys).replace(/\D/g, '')
      if (!phone) return null
      if (!phone.startsWith('55')) phone = '55' + phone
      const jid = phone + '@s.whatsapp.net'

      return {
        list_id:    list.id,
        name:       findCol(row, nameKeys) || null,
        phone:      jid,
        company:    findCol(row, companyKeys) || null,
        segment:    findCol(row, segmentKeys) || null,
        source:     'csv',
        status:     'pending',
        temperature:'cold',
        score:      0,
        instance_id: instId || null,
      }
    }).filter(Boolean)

    if (!leads.length) return NextResponse.json({ error: 'Nenhum telefone válido encontrado. Verifique a coluna "Telefone"' }, { status: 400 })

    // Inserir em lotes de 500
    for (let i = 0; i < leads.length; i += 500) {
      await supabaseAdmin.from('leads').insert(leads.slice(i, i + 500))
    }

    // Atualizar contagem real
    await supabaseAdmin.from('lead_lists').update({ total: leads.length, pending: leads.length }).eq('id', list.id)

    return NextResponse.json({ list: { ...list, total: leads.length, pending: leads.length } })
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Erro interno' }, { status: 500 })
  }
}
