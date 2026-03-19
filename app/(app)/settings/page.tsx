import { supabaseAdmin } from '@/lib/supabase'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const { data } = await supabaseAdmin
    .from('clarisse_config')
    .select('*')
    .single()

  return <SettingsClient config={data} />
}
