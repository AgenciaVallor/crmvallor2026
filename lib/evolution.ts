const BASE = process.env.EVOLUTION_API_URL!
const KEY  = process.env.EVOLUTION_API_KEY!

const headers = () => ({
  'Content-Type': 'application/json',
  'apikey': KEY,
})

export async function evoFetch(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { ...headers(), ...(opts.headers || {}) },
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Evolution API ${res.status}: ${err}`)
  }
  return res.json()
}

export async function listInstances() {
  return evoFetch('/instance/fetchInstances')
}

export async function connectInstance(name: string) {
  return evoFetch(`/instance/connect/${name}`)
}

export async function getQRCode(name: string) {
  return evoFetch(`/instance/connect/${name}`)
}

export async function sendMessage(instance: string, phone: string, text: string) {
  return evoFetch(`/message/sendText/${instance}`, {
    method: 'POST',
    body: JSON.stringify({
      number: phone,
      text,
      delay: Math.floor(Math.random() * 2000) + 1000,
    }),
  })
}

export async function getInstanceStatus(name: string) {
  return evoFetch(`/instance/connectionState/${name}`)
}
