import { supabaseAdmin } from '@/lib/supabase'
import LeadsClient from './LeadsClient'

export default async function LeadsPage() {
  const { data: lists } = await supabaseAdmin
    .from('lead_lists')
    .select('*')
    .order('created_at', { ascending: false })

  const { data: instances } = await supabaseAdmin
    .from('instances')
    .select('id,name,status')
    .eq('status', 'connected')

  return <LeadsClient lists={lists || []} instances={instances || []} />
}
