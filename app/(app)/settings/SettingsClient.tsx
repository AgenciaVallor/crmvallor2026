'use client'
import { useState } from 'react'
import { Save, Plus, Trash2, MessageSquare, Sliders, Clock } from 'lucide-react'
import type { ClarisseConfig } from '@/lib/supabase'

type Props = { config: ClarisseConfig | null }

const defaultConfig: Partial<ClarisseConfig> = {
  name: 'Clarisse',
  system_prompt: 'Você é Clarisse, assistente comercial da Agência Vallor. Sua missão é qualificar leads de forma natural e humanizada via WhatsApp.',
  greeting_msgs: ['Olá {nome}, tudo bem?', 'Oi {nome}, como vai?', 'Olá {nome}, está podendo falar?'],
  questions: [
    { order: 1, text: 'Qual o seu segmento de atuação?', field: 'segment', score_weight: 20 },
    { order: 2, text: 'Você já investe em marketing digital atualmente?', field: 'invests', score_weight: 30 },
    { order: 3, text: 'Qual o seu principal objetivo agora?', field: 'goal', score_weight: 30 },
  ],
  score_hot: 71, score_warm: 40,
  followup_d1: 1, followup_d3: 3, followup_d7: 7,
  delay_min_sec: 40, delay_max_sec: 90,
  active_hours_start: 8, active_hours_end: 20,
}

export default function SettingsClient({ config }: Props) {
  const base = { ...defaultConfig, ...config }
  const [form, setForm]     = useState(base)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved]   = useState(false)
  const [greetings, setGreetings] = useState<string[]>(base.greeting_msgs || [])
  const [questions, setQuestions] = useState(base.questions || [])

  function set(key: string, value: unknown) {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  async function save() {
    setSaving(true)
    await fetch('/api/clarisse', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, greeting_msgs: greetings, questions }),
    })
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function addGreeting() { setGreetings(prev => [...prev, 'Olá {nome}, ']) }
  function removeGreeting(i: number) { setGreetings(prev => prev.filter((_, j) => j !== i)) }
  function updateGreeting(i: number, v: string) { setGreetings(prev => prev.map((g, j) => j === i ? v : g)) }

  function addQuestion() {
    setQuestions(prev => [...prev, { order: prev.length + 1, text: '', field: 'q' + prev.length, score_weight: 10 }])
  }
  function removeQuestion(i: number) { setQuestions(prev => prev.filter((_, j) => j !== i)) }
  function updateQuestion(i: number, field: string, value: string | number) {
    setQuestions(prev => prev.map((q, j) => j === i ? { ...q, [field]: value } : q))
  }

  return (
    <div className="p-6 space-y-6 max-w-2xl animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-medium text-ink-primary">Configurar Clarisse</h1>
          <p className="text-sm text-ink-secondary font-mono">IA de pré-atendimento e qualificação</p>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary flex items-center gap-2">
          <Save size={14} /> {saving ? 'Salvando...' : saved ? 'Salvo!' : 'Salvar'}
        </button>
      </div>

      {/* Identidade */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-medium text-ink-primary flex items-center gap-2">
          <MessageSquare size={14} className="text-brand" /> Identidade
        </h2>
        <div>
          <label className="label">Nome da IA</label>
          <input className="input" value={form.name || ''} onChange={e => set('name', e.target.value)} />
        </div>
        <div>
          <label className="label">Prompt do sistema</label>
          <textarea
            className="input resize-none text-xs"
            rows={5}
            value={form.system_prompt || ''}
            onChange={e => set('system_prompt', e.target.value)}
          />
          <p className="text-xs text-ink-muted font-mono mt-1">
            Defina a personalidade, tom de voz e missão da Clarisse
          </p>
        </div>
      </div>

      {/* Mensagens de abertura */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-ink-primary flex items-center gap-2">
            <MessageSquare size={14} className="text-cold" /> Mensagens de abertura
          </h2>
          <button onClick={addGreeting} className="btn-ghost text-xs flex items-center gap-1.5 py-1">
            <Plus size={12} /> Adicionar
          </button>
        </div>
        <p className="text-xs text-ink-muted font-mono">Use {'{nome}'} para inserir o nome do lead. O sistema escolhe aleatoriamente.</p>
        <div className="space-y-2">
          {greetings.map((g, i) => (
            <div key={i} className="flex gap-2">
              <input className="input flex-1 text-xs" value={g} onChange={e => updateGreeting(i, e.target.value)} />
              <button onClick={() => removeGreeting(i)} className="p-2 rounded hover:bg-bg-raised text-ink-muted hover:text-hot transition-colors">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Perguntas de qualificação */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-ink-primary flex items-center gap-2">
            <Sliders size={14} className="text-warm" /> Perguntas de qualificação
          </h2>
          <button onClick={addQuestion} className="btn-ghost text-xs flex items-center gap-1.5 py-1">
            <Plus size={12} /> Adicionar
          </button>
        </div>
        <p className="text-xs text-ink-muted font-mono">A Clarisse faz as perguntas em ordem, uma por vez.</p>
        <div className="space-y-3">
          {questions.map((q, i) => (
            <div key={i} className="card-raised p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-ink-muted">Pergunta {i + 1}</span>
                <button onClick={() => removeQuestion(i)} className="p-1 rounded hover:bg-bg-border text-ink-muted hover:text-hot transition-colors">
                  <Trash2 size={12} />
                </button>
              </div>
              <input
                className="input text-xs"
                placeholder="Texto da pergunta..."
                value={q.text}
                onChange={e => updateQuestion(i, 'text', e.target.value)}
              />
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="label text-xs">Campo</label>
                  <input className="input text-xs" value={q.field} onChange={e => updateQuestion(i, 'field', e.target.value)} />
                </div>
                <div className="w-24">
                  <label className="label text-xs">Score (+pts)</label>
                  <input
                    className="input text-xs"
                    type="number" min={0} max={100}
                    value={q.score_weight}
                    onChange={e => updateQuestion(i, 'score_weight', parseInt(e.target.value))}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Scores e temperatura */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-medium text-ink-primary flex items-center gap-2">
          <Sliders size={14} className="text-hot" /> Classificação de temperatura
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Score mínimo QUENTE</label>
            <input className="input" type="number" value={form.score_hot || 71} onChange={e => set('score_hot', parseInt(e.target.value))} />
            <p className="text-xs text-ink-muted font-mono mt-1">Acima disto → alerta SDR</p>
          </div>
          <div>
            <label className="label">Score mínimo MORNO</label>
            <input className="input" type="number" value={form.score_warm || 40} onChange={e => set('score_warm', parseInt(e.target.value))} />
            <p className="text-xs text-ink-muted font-mono mt-1">Entre morno e quente</p>
          </div>
        </div>
      </div>

      {/* Timing */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-medium text-ink-primary flex items-center gap-2">
          <Clock size={14} className="text-cold" /> Timing de disparo
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Delay mínimo (segundos)</label>
            <input className="input" type="number" value={form.delay_min_sec || 40} onChange={e => set('delay_min_sec', parseInt(e.target.value))} />
          </div>
          <div>
            <label className="label">Delay máximo (segundos)</label>
            <input className="input" type="number" value={form.delay_max_sec || 90} onChange={e => set('delay_max_sec', parseInt(e.target.value))} />
          </div>
          <div>
            <label className="label">Horário início (hora)</label>
            <input className="input" type="number" min={0} max={23} value={form.active_hours_start || 8} onChange={e => set('active_hours_start', parseInt(e.target.value))} />
          </div>
          <div>
            <label className="label">Horário fim (hora)</label>
            <input className="input" type="number" min={0} max={23} value={form.active_hours_end || 20} onChange={e => set('active_hours_end', parseInt(e.target.value))} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[['followup_d1','Follow-up D+'],['followup_d3','Follow-up D+'],['followup_d7','Follow-up D+']].map(([k, l], i) => (
            <div key={k}>
              <label className="label">{l}{[1,3,7][i]} (dias)</label>
              <input
                className="input" type="number"
                value={(form as Record<string,unknown>)[k] as number || [1,3,7][i]}
                onChange={e => set(k, parseInt(e.target.value))}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
