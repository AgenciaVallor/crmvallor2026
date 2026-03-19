import { supabaseAdmin } from '@/lib/supabase'
import InstancesClient from './InstancesClient'

export default async function InstancesPage() {
  const { data: instances } = await supabaseAdmin
    .from('instances')
    .select('*')
    .order('created_at', { ascending: false })

  return <InstancesClient instances={instances || []} />
}
