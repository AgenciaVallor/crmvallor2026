'use client'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, BarChart, Bar
} from 'recharts'
import { Zap, MessageSquare, TrendingUp, Users, Clock } from 'lucide-react'

type Metrics = {
  todaySent: number; todayReplied: number; hot: number; warm: number
  cold: number; total: number; queued: number
  last7: { date: string; sent: number; replied: number; hot: number }[]
}

const replyRate = (sent: number, replied: number) =>
  sent > 0 ? Math.round((replied / sent) * 100) : 0

export default function DashboardClient({ metrics }: { metrics: Metrics }) {
  const rate = replyRate(metrics.todaySent, metrics.todayReplied)
  return (
    <div className="p-6 space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-medium text-ink-primary">Dashboard</h1>
          <p className="text-sm text-ink-secondary font-mono mt-0.5">
            {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-brand border border-brand/20 bg-brand/5 px-3 py-1.5 rounded-md">
          <span className="w-1.5 h-1.5 rounded-full bg-brand animate-pulse-brand" />
          Clarisse ativa
        </div>
      </div>

      {/* Métricas principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="metric-card">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={14} className="text-brand" />
            <span className="metric-label">Disparados hoje</span>
          </div>
          <span className="metric-value text-brand">{metrics.todaySent}</span>
          <span className="text-xs text-ink-muted font-mono mt-1">{metrics.queued} na fila</span>
        </div>

        <div className="metric-card">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare size={14} className="text-cold" />
            <span className="metric-label">Responderam</span>
          </div>
          <span className="metric-value text-cold">{metrics.todayReplied}</span>
          <span className="text-xs text-ink-muted font-mono mt-1">{rate}% taxa resposta</span>
        </div>

        <div className="metric-card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={14} className="text-hot" />
            <span className="metric-label">Leads quentes</span>
          </div>
          <span className="metric-value text-hot">{metrics.hot}</span>
          <span className="text-xs text-ink-muted font-mono mt-1">Prontos pro SDR</span>
        </div>

        <div className="metric-card">
          <div className="flex items-center gap-2 mb-2">
            <Users size={14} className="text-ink-secondary" />
            <span className="metric-label">Total leads</span>
          </div>
          <span className="metric-value">{metrics.total}</span>
          <span className="text-xs font-mono mt-1">
            <span className="text-warm">{metrics.warm} mornos</span>
            <span className="text-ink-muted"> · </span>
            <span className="text-cold">{metrics.cold} frios</span>
          </span>
        </div>
      </div>

      {/* Gráfico área — disparos 7 dias */}
      <div className="card p-5">
        <h2 className="text-sm font-medium text-ink-primary mb-4 flex items-center gap-2">
          <Clock size={14} className="text-ink-secondary" />
          Atividade dos últimos 7 dias
        </h2>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={metrics.last7} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="gSent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#00E5A0" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#00E5A0" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gReplied" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#4D9EFF" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#4D9EFF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fill: '#505060', fontSize: 11, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#505060', fontSize: 11, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: '#111113', border: '1px solid #2A2A2F', borderRadius: 6, fontSize: 12 }}
              labelStyle={{ color: '#9090A0', fontFamily: 'var(--font-mono)' }}
              itemStyle={{ color: '#F0F0F2' }}
            />
            <Area type="monotone" dataKey="sent"    stroke="#00E5A0" strokeWidth={1.5} fill="url(#gSent)"    name="Disparados" dot={false} />
            <Area type="monotone" dataKey="replied" stroke="#4D9EFF" strokeWidth={1.5} fill="url(#gReplied)" name="Responderam" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
        <div className="flex gap-4 mt-3">
          <div className="flex items-center gap-1.5 text-xs font-mono text-ink-secondary">
            <span className="w-3 h-0.5 bg-brand rounded" />Disparados
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono text-ink-secondary">
            <span className="w-3 h-0.5 bg-cold rounded" />Responderam
          </div>
        </div>
      </div>

      {/* Gráfico barras — leads quentes por dia */}
      <div className="card p-5">
        <h2 className="text-sm font-medium text-ink-primary mb-4 flex items-center gap-2">
          <TrendingUp size={14} className="text-hot" />
          Leads quentes por dia
        </h2>
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={metrics.last7} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <XAxis dataKey="date" tick={{ fill: '#505060', fontSize: 11, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#505060', fontSize: 11, fontFamily: 'var(--font-mono)' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{ background: '#111113', border: '1px solid #2A2A2F', borderRadius: 6, fontSize: 12 }}
              labelStyle={{ color: '#9090A0', fontFamily: 'var(--font-mono)' }}
              cursor={{ fill: 'rgba(255,77,77,0.05)' }}
            />
            <Bar dataKey="hot" fill="#FF4D4D" fillOpacity={0.8} radius={[3, 3, 0, 0]} name="Quentes" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
