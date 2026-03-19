import { supabaseAdmin } from '@/lib/supabase'
import SDRClient from './SDRClient'

export default async function SDRPage() {
  const { data: hotLeads } = await supabaseAdmin
    .from('hot_leads_for_sdr')
    .select('*')
    .limit(100)

  return <SDRClient leads={hotLeads || []} />
}
