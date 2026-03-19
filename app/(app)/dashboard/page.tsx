import { supabaseAdmin } from '@/lib/supabase'
import DashboardClient from './DashboardClient'

async function getMetrics() {
  const [todayRes, leadsRes, queueRes] = await Promise.all([
    supabaseAdmin.from('leads').select('status,temperature,created_at,last_contact'),
    supabaseAdmin.from('leads').select('temperature', { count: 'exact', head: false }),
    supabaseAdmin.from('dispatch_queue').select('status', { count: 'exact', head: false }),
  ])

  const leads = leadsRes.data || []
  const today = new Date().toISOString().split('T')[0]

  const todaySent    = leads.filter(l => l.last_contact?.startsWith(today) && l.status === 'sent').length
  const todayReplied = leads.filter(l => l.last_contact?.startsWith(today) && l.status === 'replied').length
  const hot   = leads.filter(l => l.temperature === 'hot').length
  const warm  = leads.filter(l => l.temperature === 'warm').length
  const cold  = leads.filter(l => l.temperature === 'cold').length
  const total = leads.length

  // Últimos 7 dias para gráfico
  const last7: { date: string; sent: number; replied: number; hot: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    const dateStr = d.toISOString().split('T')[0]
    const label = d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' })
    last7.push({
      date: label,
      sent:    leads.filter(l => l.last_contact?.startsWith(dateStr)).length,
      replied: leads.filter(l => l.last_contact?.startsWith(dateStr) && l.status === 'replied').length,
      hot:     leads.filter(l => l.last_contact?.startsWith(dateStr) && l.temperature === 'hot').length,
    })
  }

  const queued = (queueRes.data || []).filter(q => q.status === 'queued').length

  return { todaySent, todayReplied, hot, warm, cold, total, last7, queued }
}

export default async function DashboardPage() {
  const metrics = await getMetrics()
  return <DashboardClient metrics={metrics} />
}
