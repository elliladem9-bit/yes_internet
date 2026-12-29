import { env, isLlmConfigured } from '../../config/env.js';

const callGemini = async ({ systemPrompt, messages, temperature = 0.2, maxTokens = 700 }) => {
  const model = env.LLM_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.LLM_API_KEY)}`;

  const contents = messages.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.LLM_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }

    const data = await res.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text)
        .filter(Boolean)
        .join('')
        .trim() || '';

    if (!text) {
      throw new Error('Gemini API returned empty content');
    }

    return { text, provider: 'gemini', model };
  } finally {
    clearTimeout(timer);
  }
};

const callOpenAICompatible = async ({ systemPrompt, messages, temperature = 0.2, maxTokens = 700 }) => {
  const model = env.LLM_MODEL || 'gpt-4o-mini';
  const url = `${env.LLM_BASE_URL}/chat/completions`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.LLM_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.LLM_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`OpenAI-compatible API HTTP ${res.status}: ${errText.slice(0, 200)}`);
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim() || '';

    if (!text) {
      throw new Error('LLM API returned empty content');
    }

    return { text, provider: 'openai', model };
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Unified backend LLM gateway.
 * Returns null gracefully when API key is missing or provider fails.
 */
export const generateLlmResponse = async ({ systemPrompt, messages, temperature = 0.2, maxTokens = 700 }) => {
  if (!isLlmConfigured()) {
    return {
      ok: false,
      text: null,
      provider: 'none',
      model: '',
      reason: 'LLM_API_KEY_NOT_CONFIGURED',
    };
  }

  try {
    const result =
      env.LLM_PROVIDER === 'openai'
        ? await callOpenAICompatible({ systemPrompt, messages, temperature, maxTokens })
        : await callGemini({ systemPrompt, messages, temperature, maxTokens });

    return {
      ok: true,
      text: result.text,
      provider: result.provider,
      model: result.model,
      reason: null,
    };
  } catch (err) {
    if (env.NODE_ENV !== 'test') {
      console.warn('[LLM Fallback]', err.message);
    }
    return {
      ok: false,
      text: null,
      provider: env.LLM_PROVIDER,
      model: env.LLM_MODEL || '',
      reason: err.message,
    };
  }
};
