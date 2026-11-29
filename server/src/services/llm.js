import 'dotenv/config'

const sleep = ms => new Promise(r => setTimeout(r, ms))

let activeConfig = null

async function discoverActiveModel(apiKey) {
  const versions = ['v1beta', 'v1']
  for (const ver of versions) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/${ver}/models?key=${encodeURIComponent(apiKey)}`, {
        headers: { 'x-goog-api-key': apiKey },
        signal: AbortSignal.timeout(8000)
      })
      if (!res.ok) continue
      const data = await res.json()
      const models = data.models || []
      const preferred = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.1-pro-preview', 'gemini-2.5-flash', 'gemini-2.0-flash']
      for (const pref of preferred) {
        const found = models.find(m => m.name === `models/${pref}` || m.name === pref)
        if (found && (found.supportedGenerationMethods || []).includes('generateContent')) {
          console.log(`[LLM Auto-discovery] Selected preferred model: ${pref} on ${ver}`)
          return { model: pref, apiVersion: ver }
        }
      }
      const anyCandidate = models.find(m =>
        (m.supportedGenerationMethods || []).includes('generateContent') &&
        m.name?.includes('gemini')
      )
      if (anyCandidate) {
        const clean = anyCandidate.name.replace(/^models\//, '')
        console.log(`[LLM Auto-discovery] Selected available model: ${clean} on ${ver}`)
        return { model: clean, apiVersion: ver }
      }
    } catch (e) {
      console.error(`[LLM Auto-discovery on ${ver}] error:`, e.message)
    }
  }
  return null
}

function buildRequestBody(model, system, prompt, maxOutputTokens) {
  const generationConfig = {
    responseMimeType: 'application/json',
    temperature: 0.4,
    maxOutputTokens
  }
  // thinkingLevel is supported by Gemini 3.x models; omit on older 2.x fallback models to prevent HTTP 400
  if (model.startsWith('gemini-3')) {
    generationConfig.thinkingConfig = { thinkingLevel: 'low' }
  }
  return JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig
  })
}

function parseJsonResponse(text) {
  try {
    const clean = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
    return JSON.parse(clean)
  } catch {
    const e = new Error('LLM returned invalid JSON')
    e.code = 'llm_json'
    throw e
  }
}

// The only file that knows which LLM provider is used. Swap this to change providers.
export async function generateJSON({ system, prompt, maxOutputTokens = 1024, timeoutMs = 10000 }) {
  const apiKey = (process.env.LLM_API_KEY || '').trim()
  if (!apiKey) {
    const e = new Error('Missing LLM_API_KEY in server/.env')
    e.code = 'llm_no_key'
    throw e
  }

  const configured = process.env.LLM_MODEL ? process.env.LLM_MODEL.trim() : null
  const candidateModels = [
    configured,
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3.1-pro-preview',
    'gemini-2.5-flash',
    'gemini-2.0-flash'
  ].filter((v, i, a) => v && a.indexOf(v) === i)

  let lastError = null
  let apiVersion = activeConfig?.apiVersion || 'v1beta'

  for (const model of candidateModels) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const url = `https://generativelanguage.googleapis.com/${apiVersion}/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`
      let res
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          signal: AbortSignal.timeout(timeoutMs),
          body: buildRequestBody(model, system, prompt, maxOutputTokens)
        })
      } catch (networkErr) {
        console.error(`[LLM Network Error] with ${model}:`, networkErr.message)
        lastError = networkErr.message
        await sleep(800)
        continue
      }

      if (res.ok) {
        activeConfig = { model, apiVersion }
        const data = await res.json()
        const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') ?? ''
        return parseJsonResponse(text)
      }

      const errText = await res.text()
      console.warn(`[LLM Status ${res.status}] ${model} attempt ${attempt + 1}:`, errText.slice(0, 200))
      lastError = `LLM ${res.status}: ${errText.slice(0, 300)}`

      // On 503 / 429 (high demand or rate limit), wait briefly and retry or try next model
      if (res.status === 503 || res.status === 429) {
        if (attempt === 0) {
          await sleep(1200)
          continue
        }
        break
      }

      // On 404 (not found) or 400 (unsupported config/parameter on this model), try next candidate model
      if (res.status === 404 || res.status === 400) {
        break
      }

      // On auth/permission failures (401/403), stop immediately
      const e = new Error(lastError)
      e.code = 'llm_http'
      throw e
    }
  }

  // Fallback to dynamic model discovery if all candidate names failed
  console.log('[LLM] Standard models failed or busy. Attempting dynamic model discovery...')
  const discovered = await discoverActiveModel(apiKey)
  if (discovered) {
    activeConfig = discovered
    const url = `https://generativelanguage.googleapis.com/${discovered.apiVersion}/models/${discovered.model}:generateContent?key=${encodeURIComponent(apiKey)}`
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      signal: AbortSignal.timeout(timeoutMs),
      body: buildRequestBody(discovered.model, system, prompt, maxOutputTokens)
    })
    if (res.ok) {
      const data = await res.json()
      const text = data.candidates?.[0]?.content?.parts?.map(p => p.text).join('') ?? ''
      return parseJsonResponse(text)
    }
  }

  const e = new Error(lastError || 'No available LLM model responded')
  e.code = 'llm_http'
  throw e
}
