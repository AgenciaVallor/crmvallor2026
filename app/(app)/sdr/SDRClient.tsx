'use client'
import { useState } from 'react'
import { Phone, MessageSquare, CheckCircle, X, ChevronRight, User } from 'lucide-react'
import clsx from 'clsx'

type HotLead = {
  id: string; name: string; phone: string; company: string; segment: string
  score: number; temperature: string; last_message: string; last_contact: string
  notes: string; list_name: string; last_ai_message: string; msg_count: number
  session_id: string
}

type Props = { leads: HotLead[] }

function scoreColor(s: number) {
  if (s >= 71) return 'text-hot'
  if (s >= 40) return 'text-warm'
  return 'text-cold'
}

function timeAgo(ts: string) {
  if (!ts) return '—'
  const diff = Date.now() - new Date(ts).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m}min atrás`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h atrás`
  return `${Math.floor(h / 24)}d atrás`
}

export default function SDRClient({ leads }: Props) {
  const [all, setAll]         = useState<HotLead[]>(leads)
  const [selected, setSelected] = useState<HotLead | null>(leads[0] || null)
  const [conversations, setConversations] = useState<Record<string, { role: string; content: string; created_at: string }[]>>({})
  const [loadingConv, setLoadingConv]     = useState(false)
  const [notes, setNotes]     = useState(selected?.notes || '')

  async function loadConversation(lead: HotLead) {
    setSelected(lead)
    setNotes(lead.notes || '')
    if (conversations[lead.id]) return
    setLoadingConv(true)
    const res = await fetch(`/api/leads/${lead.id}/conversation`)
    const data = await res.json()
    setConversations(prev => ({ ...prev, [lead.id]: data.messages || [] }))
    setLoadingConv(false)
  }

  async function markConverted(id: string) {
    await fetch(`/api/leads/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'converted', temperature: 'hot' })
    })
    setAll(prev => prev.filter(l => l.id !== id))
    setSelected(all.find(l => l.id !== id) || null)
  }

  async function dismiss(id: string) {
    await fetch(`/api/leads/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ temperature: 'warm' })
    })
    setAll(prev => prev.filter(l => l.id !== id))
    setSelected(all.find(l => l.id !== id) || null)
  }

  async function saveNotes() {
    if (!selected) return
    await fetch(`/api/leads/${selected.id}/notes`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes })
    })
  }

  const msgs = selected ? (conversations[selected.id] || []) : []

  return (
    <div className="flex h-screen animate-fade-up">
      {/* Lista leads quentes */}
      <div className="w-72 shrink-0 border-r border-bg-border overflow-y-auto">
        <div className="px-4 py-4 border-b border-bg-border sticky top-0 bg-bg-base z-10">
          <h1 className="text-sm font-medium text-ink-primary">Fila SDR</h1>
          <p className="text-xs font-mono text-hot mt-0.5">{all.length} leads quentes</p>
        </div>

        {all.length === 0 && (
          <div className="p-6 text-center text-ink-muted text-xs font-mono">
            Nenhum lead quente no momento
          </div>
        )}

        {all.map(lead => (
          <button
            key={lead.id}
            onClick={() => loadConversation(lead)}
            className={clsx(
              'w-full text-left px-4 py-3 border-b border-bg-border/50 hover:bg-bg-raised/50 transition-colors',
              selected?.id === lead.id && 'bg-bg-raised border-l-2 border-l-brand'
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink-primary truncate">{lead.name || lead.phone}</p>
                <p className="text-xs text-ink-secondary font-mono truncate">{lead.company || lead.segment || '—'}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className={clsx('text-sm font-mono font-medium', scoreColor(lead.score))}>
                  {lead.score}
                </span>
                <span className="text-xs text-ink-muted font-mono">{timeAgo(lead.last_contact)}</span>
              </div>
            </div>
            {lead.last_message && (
              <p className="text-xs text-ink-muted mt-1.5 truncate">
                {lead.last_message}
              </p>
            )}
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className="badge-hot text-xs">QUENTE</span>
              <span className="text-xs font-mono text-ink-muted">{lead.msg_count} msgs</span>
            </div>
          </button>
        ))}
      </div>

      {/* Detalhe do lead */}
      {selected ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-5 py-4 border-b border-bg-border flex items-center gap-4">
            <div className="w-9 h-9 rounded-full bg-hot/10 border border-hot/20 flex items-center justify-center shrink-0">
              <User size={16} className="text-hot" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink-primary">{selected.name || 'Sem nome'}</p>
              <p className="text-xs font-mono text-ink-secondary">
                {selected.phone.replace('55','').replace('@s.whatsapp.net','')} · {selected.segment || selected.company || '—'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={clsx('text-xl font-mono font-medium', scoreColor(selected.score))}>
                {selected.score} pts
              </span>
              <div className="flex gap-1.5">
                <a
                  href={`https://wa.me/${selected.phone.replace('@s.whatsapp.net','')}`}
                  target="_blank"
                  className="btn-primary flex items-center gap-1.5 text-xs py-1.5"
                >
                  <Phone size={12} /> Ligar / WA
                </a>
                <button onClick={() => markConverted(selected.id)} className="btn-ghost flex items-center gap-1.5 text-xs py-1.5 hover:border-brand hover:text-brand">
                  <CheckCircle size={12} /> Convertido
                </button>
                <button onClick={() => dismiss(selected.id)} className="btn-ghost flex items-center gap-1.5 text-xs py-1.5 hover:border-hot hover:text-hot">
                  <X size={12} /> Dispensar
                </button>
              </div>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            {/* Conversa */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {loadingConv && (
                  <p className="text-xs font-mono text-ink-muted text-center py-4">Carregando conversa...</p>
                )}
                {msgs.map((m, i) => (
                  <div key={i} className={clsx('flex', m.role === 'user' ? 'justify-start' : 'justify-end')}>
                    <div className={clsx(
                      'max-w-xs lg:max-w-sm px-3 py-2 rounded-lg text-sm',
                      m.role === 'user'
                        ? 'bg-bg-raised text-ink-primary rounded-tl-none'
                        : 'bg-brand/10 border border-brand/20 text-ink-primary rounded-tr-none'
                    )}>
                      <p className="leading-relaxed">{m.content}</p>
                      <p className="text-xs text-ink-muted font-mono mt-1">
                        {m.role === 'assistant' ? '🤖 Clarisse' : '👤 Lead'}
                        {' · '}{new Date(m.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
                {msgs.length === 0 && !loadingConv && (
                  <p className="text-xs font-mono text-ink-muted text-center py-4">
                    Clique num lead para ver a conversa
                  </p>
                )}
              </div>
            </div>

            {/* Painel lateral do SDR */}
            <div className="w-60 shrink-0 border-l border-bg-border p-4 space-y-4 overflow-y-auto">
              <div>
                <p className="label">Score breakdown</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-ink-secondary">Engajamento</span>
                    <span className={scoreColor(selected.score)}>{selected.score}</span>
                  </div>
                  <div className="h-1.5 bg-bg-border rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(selected.score, 100)}%`,
                        background: selected.score >= 71 ? '#FF4D4D' : selected.score >= 40 ? '#FF9500' : '#4D9EFF'
                      }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <p className="label">Dados</p>
                <div className="space-y-1.5 text-xs font-mono">
                  {[
                    ['Lista', selected.list_name],
                    ['Segmento', selected.segment || '—'],
                    ['Empresa', selected.company || '—'],
                    ['Mensagens', String(selected.msg_count)],
                    ['Último contato', timeAgo(selected.last_contact)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <span className="text-ink-muted">{k}</span>
                      <span className="text-ink-secondary text-right truncate max-w-[100px]">{v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="label">Notas do SDR</p>
                <textarea
                  className="input text-xs resize-none"
                  rows={4}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  onBlur={saveNotes}
                  placeholder="Adicionar observação..."
                />
                <p className="text-xs text-ink-muted font-mono mt-1">Salva ao perder foco</p>
              </div>

              <div>
                <p className="label">Última msg Clarisse</p>
                <p className="text-xs text-ink-secondary bg-bg-raised rounded p-2 border border-bg-border">
                  {selected.last_ai_message || '—'}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <ChevronRight size={32} className="mx-auto text-ink-muted" />
            <p className="text-sm text-ink-muted font-mono">Selecione um lead para ver a conversa</p>
          </div>
        </div>
      )}
    </div>
  )
}
