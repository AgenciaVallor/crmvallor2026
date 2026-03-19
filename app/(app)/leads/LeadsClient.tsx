'use client'
import { useState, useRef } from 'react'
import Papa from 'papaparse'
import { Upload, Play, Pause, Trash2, Plus, FileText, ChevronDown } from 'lucide-react'
import clsx from 'clsx'
import type { LeadList, Instance } from '@/lib/supabase'

type Props = { lists: LeadList[]; instances: Instance[] }

const statusLabel: Record<string, string> = {
  pending: 'Aguardando', running: 'Rodando', paused: 'Pausado', done: 'Concluído'
}
const statusColor: Record<string, string> = {
  pending: 'text-ink-secondary', running: 'text-brand', paused: 'text-warm', done: 'text-cold'
}

export default function LeadsClient({ lists, instances }: Props) {
  const [allLists, setAllLists]       = useState<LeadList[]>(lists)
  const [uploading, setUploading]     = useState(false)
  const [preview, setPreview]         = useState<Record<string, string>[] | null>(null)
  const [listName, setListName]       = useState('')
  const [selInstance, setSelInstance] = useState(instances[0]?.id || '')
  const [error, setError]             = useState('')
  const [expandedList, setExpandedList] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    Papa.parse<Record<string, string>>(file, {
      header: true, skipEmptyLines: true,
      complete: (res) => {
        setPreview(res.data.slice(0, 5))
        if (!listName) setListName(file.name.replace('.csv', ''))
      }
    })
  }

  async function handleUpload() {
    if (!preview || !listName) { setError('Dê um nome para a lista'); return }
    setUploading(true); setError('')
    try {
      const file = fileRef.current?.files?.[0]
      if (!file) return
      const formData = new FormData()
      formData.append('file', file)
      formData.append('name', listName)
      formData.append('instance_id', selInstance)
      const res = await fetch('/api/leads/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setAllLists(prev => [data.list, ...prev])
      setPreview(null); setListName('')
      if (fileRef.current) fileRef.current.value = ''
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Erro no upload')
    } finally { setUploading(false) }
  }

  async function toggleList(id: string, current: string) {
    const next = current === 'running' ? 'paused' : 'running'
    await fetch(`/api/leads/${id}/status`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next })
    })
    setAllLists(prev => prev.map(l => l.id === id ? { ...l, status: next as LeadList['status'] } : l))
  }

  async function deleteList(id: string) {
    if (!confirm('Deletar esta lista e todos os leads?')) return
    await fetch(`/api/leads/${id}`, { method: 'DELETE' })
    setAllLists(prev => prev.filter(l => l.id !== id))
  }

  return (
    <div className="p-6 space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-medium text-ink-primary">Listas de leads</h1>
          <p className="text-sm text-ink-secondary font-mono">{allLists.length} listas cadastradas</p>
        </div>
        <button onClick={() => fileRef.current?.click()} className="btn-primary flex items-center gap-2">
          <Plus size={14} /> Nova lista
        </button>
      </div>

      {/* Upload zone */}
      <div className="card p-5 space-y-4">
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-bg-border hover:border-brand/40 rounded-lg p-8 text-center cursor-pointer transition-colors group"
        >
          <Upload size={24} className="mx-auto mb-2 text-ink-muted group-hover:text-brand transition-colors" />
          <p className="text-sm text-ink-secondary">Arraste um CSV ou clique para selecionar</p>
          <p className="text-xs text-ink-muted font-mono mt-1">Colunas esperadas: Decisor, Telefone, Empresa, Segmento</p>
        </div>
        <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />

        {preview && (
          <div className="space-y-3 animate-fade-up">
            <div className="overflow-x-auto rounded-md border border-bg-border">
              <table className="w-full text-xs font-mono">
                <thead>
                  <tr className="border-b border-bg-border">
                    {Object.keys(preview[0]).map(k => (
                      <th key={k} className="px-3 py-2 text-left text-ink-secondary">{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, i) => (
                    <tr key={i} className="border-b border-bg-border/50 hover:bg-bg-raised/50">
                      {Object.values(row).map((v, j) => (
                        <td key={j} className="px-3 py-2 text-ink-primary">{String(v).slice(0, 30)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Nome da lista</label>
                <input className="input" value={listName} onChange={e => setListName(e.target.value)} placeholder="Ex: Energia Solar Fortaleza" />
              </div>
              <div>
                <label className="label">Instância WhatsApp</label>
                <select className="input" value={selInstance} onChange={e => setSelInstance(e.target.value)}>
                  {instances.length === 0
                    ? <option value="">Nenhuma instância conectada</option>
                    : instances.map(i => <option key={i.id} value={i.id}>{i.name}</option>)
                  }
                </select>
              </div>
            </div>

            {error && <p className="text-xs text-hot font-mono">{error}</p>}

            <div className="flex gap-2">
              <button onClick={handleUpload} disabled={uploading} className="btn-primary flex items-center gap-2">
                <FileText size={14} />
                {uploading ? 'Importando...' : 'Importar lista'}
              </button>
              <button onClick={() => { setPreview(null); setListName('') }} className="btn-ghost">
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Listas */}
      <div className="space-y-2">
        {allLists.length === 0 && (
          <div className="card p-10 text-center text-ink-muted text-sm font-mono">
            Nenhuma lista ainda. Importe um CSV para começar.
          </div>
        )}
        {allLists.map(list => (
          <div key={list.id} className="card overflow-hidden">
            <div className="flex items-center gap-4 px-4 py-3">
              <button onClick={() => setExpandedList(expandedList === list.id ? null : list.id)}>
                <ChevronDown size={14} className={clsx('text-ink-muted transition-transform', expandedList === list.id && 'rotate-180')} />
              </button>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink-primary truncate">{list.name}</p>
                <p className="text-xs font-mono text-ink-muted">
                  {new Date(list.created_at).toLocaleDateString('pt-BR')}
                </p>
              </div>

              {/* Progress */}
              <div className="w-32 hidden sm:block">
                <div className="flex justify-between text-xs font-mono text-ink-muted mb-1">
                  <span>{list.sent}/{list.total}</span>
                  <span>{list.total > 0 ? Math.round((list.sent / list.total) * 100) : 0}%</span>
                </div>
                <div className="h-1 bg-bg-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand rounded-full transition-all"
                    style={{ width: `${list.total > 0 ? (list.sent / list.total) * 100 : 0}%` }}
                  />
                </div>
              </div>

              <span className={clsx('text-xs font-mono', statusColor[list.status])}>
                {statusLabel[list.status]}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => toggleList(list.id, list.status)}
                  className="p-1.5 rounded hover:bg-bg-raised text-ink-secondary hover:text-brand transition-colors"
                  title={list.status === 'running' ? 'Pausar' : 'Iniciar'}
                >
                  {list.status === 'running' ? <Pause size={14} /> : <Play size={14} />}
                </button>
                <button
                  onClick={() => deleteList(list.id)}
                  className="p-1.5 rounded hover:bg-bg-raised text-ink-secondary hover:text-hot transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {expandedList === list.id && (
              <div className="border-t border-bg-border px-4 py-3 bg-bg-raised/30 grid grid-cols-4 gap-3 animate-fade-up">
                {[
                  { label: 'Total',       value: list.total,   color: 'text-ink-primary' },
                  { label: 'Pendentes',   value: list.pending, color: 'text-ink-secondary' },
                  { label: 'Enviados',    value: list.sent,    color: 'text-brand' },
                  { label: 'Responderam', value: list.replied, color: 'text-cold' },
                ].map(({ label, value, color }) => (
                  <div key={label} className="text-center">
                    <p className={clsx('text-2xl font-mono font-medium', color)}>{value}</p>
                    <p className="text-xs text-ink-muted font-mono mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
