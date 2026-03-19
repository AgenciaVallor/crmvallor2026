'use client'
import { useState } from 'react'
import { Radio, Plus, RefreshCw, Trash2, Wifi, WifiOff, AlertTriangle } from 'lucide-react'
import type { Instance } from '@/lib/supabase'

type Props = { instances: Instance[] }

const statusIcon = {
  connected:    <Wifi size={14} className="text-brand" />,
  disconnected: <WifiOff size={14} className="text-ink-muted" />,
  banned:       <AlertTriangle size={14} className="text-hot" />,
}
const statusLabel = {
  connected: 'Conectada', disconnected: 'Desconectada', banned: 'Banida'
}

export default function InstancesClient({ instances }: Props) {
  const [all, setAll]         = useState<Instance[]>(instances)
  const [newName, setNewName] = useState('')
  const [qrCode, setQrCode]   = useState<Record<string, string>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [adding, setAdding]   = useState(false)

  async function addInstance() {
    if (!newName.trim()) return
    setAdding(true)
    const res = await fetch('/api/instances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim() })
    })
    const data = await res.json()
    if (res.ok) { setAll(prev => [data.instance, ...prev]); setNewName('') }
    setAdding(false)
  }

  async function getQR(id: string, name: string) {
    setLoading(prev => ({ ...prev, [id]: true }))
    const res = await fetch(`/api/instances/${id}/qr`)
    const data = await res.json()
    if (data.qr) setQrCode(prev => ({ ...prev, [id]: data.qr }))
    setLoading(prev => ({ ...prev, [id]: false }))
  }

  async function refreshStatus(id: string) {
    setLoading(prev => ({ ...prev, [id]: true }))
    const res = await fetch(`/api/instances/${id}/status`, { method: 'POST' })
    const data = await res.json()
    if (res.ok) {
      setAll(prev => prev.map(i => i.id === id ? { ...i, status: data.status } : i))
    }
    setLoading(prev => ({ ...prev, [id]: false }))
  }

  async function deleteInstance(id: string, name: string) {
    if (!confirm(`Deletar instância "${name}"?`)) return
    await fetch(`/api/instances/${id}`, { method: 'DELETE' })
    setAll(prev => prev.filter(i => i.id !== id))
  }

  return (
    <div className="p-6 space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-medium text-ink-primary">Instâncias WhatsApp</h1>
          <p className="text-sm text-ink-secondary font-mono">
            {all.filter(i => i.status === 'connected').length} de {all.length} conectadas
          </p>
        </div>
      </div>

      {/* Adicionar instância */}
      <div className="card p-4 flex gap-3">
        <input
          className="input flex-1"
          placeholder="Nome da instância (ex: Vallor-01)"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addInstance()}
        />
        <button onClick={addInstance} disabled={adding || !newName.trim()} className="btn-primary flex items-center gap-2 shrink-0">
          <Plus size={14} /> Adicionar
        </button>
      </div>

      {/* Lista de instâncias */}
      <div className="space-y-3">
        {all.length === 0 && (
          <div className="card p-10 text-center text-ink-muted text-sm font-mono">
            Nenhuma instância. Adicione uma para começar a disparar.
          </div>
        )}
        {all.map(inst => (
          <div key={inst.id} className="card p-4 space-y-3">
            <div className="flex items-center gap-4">
              <div className="w-9 h-9 rounded-md bg-bg-overlay border border-bg-border flex items-center justify-center shrink-0">
                <Radio size={16} className={inst.status === 'connected' ? 'text-brand' : 'text-ink-muted'} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-ink-primary">{inst.name}</p>
                  <div className="flex items-center gap-1">
                    {statusIcon[inst.status]}
                    <span className="text-xs font-mono text-ink-secondary">{statusLabel[inst.status]}</span>
                  </div>
                </div>
                {inst.phone && (
                  <p className="text-xs font-mono text-ink-muted">{inst.phone}</p>
                )}
              </div>

              {/* Limite diário */}
              <div className="text-right hidden sm:block">
                <p className="text-xs font-mono text-ink-secondary">
                  <span className="text-brand">{inst.sent_today}</span>/{inst.daily_limit} hoje
                </p>
                <div className="w-24 h-1 bg-bg-border rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-brand rounded-full"
                    style={{ width: `${Math.min((inst.sent_today / inst.daily_limit) * 100, 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {inst.status !== 'connected' && (
                  <button
                    onClick={() => getQR(inst.id, inst.name)}
                    disabled={loading[inst.id]}
                    className="btn-primary text-xs py-1.5 flex items-center gap-1.5"
                  >
                    {loading[inst.id] ? '...' : 'Conectar QR'}
                  </button>
                )}
                <button
                  onClick={() => refreshStatus(inst.id)}
                  disabled={loading[inst.id]}
                  className="p-1.5 rounded hover:bg-bg-raised text-ink-muted hover:text-brand transition-colors"
                  title="Atualizar status"
                >
                  <RefreshCw size={13} className={loading[inst.id] ? 'animate-spin' : ''} />
                </button>
                <button
                  onClick={() => deleteInstance(inst.id, inst.name)}
                  className="p-1.5 rounded hover:bg-bg-raised text-ink-muted hover:text-hot transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            {/* QR Code */}
            {qrCode[inst.id] && (
              <div className="border-t border-bg-border pt-3 flex flex-col items-center gap-2 animate-fade-up">
                <p className="text-xs font-mono text-ink-secondary">Escaneie o QR Code com o WhatsApp</p>
                <img src={qrCode[inst.id]} alt="QR Code" className="w-48 h-48 rounded-md border border-bg-border" />
                <p className="text-xs text-ink-muted font-mono">O QR expira em 60 segundos. Atualize se necessário.</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Aviso de segurança */}
      <div className="card p-4 border-warm/20 bg-warm/5">
        <p className="text-xs font-mono text-warm mb-1">Boas práticas para evitar banimento</p>
        <ul className="text-xs text-ink-secondary space-y-1 list-disc list-inside font-mono">
          <li>Use no máximo 200 disparos/dia por instância</li>
          <li>Distribua os envios entre múltiplas instâncias</li>
          <li>O sistema aplica delay de 40–90s entre mensagens</li>
          <li>Nunca dispare para listas sem consentimento</li>
          <li>Mantenha taxa de resposta acima de 10%</li>
        </ul>
      </div>
    </div>
  )
}
