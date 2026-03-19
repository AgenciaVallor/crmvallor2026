import Anthropic from '@anthropic-ai/sdk'
import { supabaseAdmin, type ClarisseConfig, type Conversation } from './supabase'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

export async function buildClarisseResponse(
  leadId: string,
  incomingMessage: string,
  config: ClarisseConfig,
  history: Conversation[]
): Promise<{ reply: string; scoreIncrease: number; newTemperature: string | null }> {

  const messages = [
    ...history.map(h => ({
      role: h.role as 'user' | 'assistant',
      content: h.content,
    })),
    { role: 'user' as const, content: incomingMessage },
  ]

  const systemPrompt = `${config.system_prompt}

## Seu objetivo nesta conversa
Você precisa qualificar o lead fazendo as seguintes perguntas de forma natural, uma de cada vez:
${config.questions.map((q, i) => `${i + 1}. ${q.text}`).join('\n')}

## Regras
- Seja natural, nunca robótica. Use linguagem informal do WhatsApp.
- Faça UMA pergunta por vez, nunca todas de uma vez.
- Quando o lead responder uma pergunta, faça a próxima.
- Se o lead demonstrar interesse claro em contratar (palavras como "quero contratar", "quanto custa", "como funciona", "me manda proposta"), PARE as perguntas e responda com: [LEAD_QUENTE] seguido da mensagem.
- Se o lead pedir para parar, responda com: [DESCADASTRAR] seguido de uma mensagem educada.
- Nunca mencione que é um sistema de IA a menos que perguntado diretamente.

## Score atual do lead
Você está avaliando a qualidade deste lead. A cada resposta positiva sobre investimento em marketing, tamanho da empresa, ou urgência de resultado, mentalize um aumento de score.

Responda APENAS a mensagem que será enviada. Nenhum texto extra.`

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 300,
    system: systemPrompt,
    messages,
  })

  const rawReply = response.content[0].type === 'text' ? response.content[0].text : ''

  let reply = rawReply
  let scoreIncrease = 0
  let newTemperature: string | null = null

  if (rawReply.startsWith('[LEAD_QUENTE]')) {
    reply = rawReply.replace('[LEAD_QUENTE]', '').trim()
    scoreIncrease = 40
    newTemperature = 'hot'
  } else if (rawReply.startsWith('[DESCADASTRAR]')) {
    reply = rawReply.replace('[DESCADASTRAR]', '').trim()
    newTemperature = 'unsubscribed'
  } else {
    // Score incremental por engajamento
    const positiveSignals = ['sim', 'tenho', 'invisto', 'quero', 'preciso', 'urgente', 'estou']
    const lower = incomingMessage.toLowerCase()
    if (positiveSignals.some(s => lower.includes(s))) {
      scoreIncrease = 15
    } else if (incomingMessage.length > 20) {
      scoreIncrease = 5
    }
  }

  return { reply, scoreIncrease, newTemperature }
}

export async function generateGreeting(leadName: string, config: ClarisseConfig): Promise<string> {
  const msgs = config.greeting_msgs
  const template = msgs[Math.floor(Math.random() * msgs.length)]
  return template.replace('{nome}', leadName || 'tudo bem')
}

export async function generateFollowUp(
  history: Conversation[],
  config: ClarisseConfig
): Promise<string> {
  const conversationText = history
    .map(h => `${h.role === 'user' ? 'Cliente' : 'Clarisse'}: ${h.content}`)
    .join('\n')

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 150,
    system: `Você é ${config.name}, assistente comercial. Crie uma mensagem de follow-up curta e natural para retomar uma conversa parada. Use linguagem informal de WhatsApp. Apenas a mensagem, sem explicações.`,
    messages: [{
      role: 'user',
      content: `Conversa anterior:\n${conversationText}\n\nCrie um follow-up natural para retomar a conversa.`,
    }],
  })

  return response.content[0].type === 'text' ? response.content[0].text : 'Oi, ainda está por aí?'
}
