// Qualquer API compatível com OpenAI: OpenAI, Gemini, Ollama, LM Studio, vLLM
export const llmOn = () => Boolean(process.env.LLM_BASE_URL);

export const apimHeaders = (): Record<string, string> =>
  process.env.APIM_SUBSCRIPTION_KEY ? { 'Ocp-Apim-Subscription-Key': process.env.APIM_SUBSCRIPTION_KEY } : {};

export async function llm(system: string, user: string, model = process.env.LLM_MODEL ?? 'llama3.1'): Promise<string> {
  const res = await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.LLM_API_KEY ?? 'local'}`, ...apimHeaders() },
    body: JSON.stringify({ model, temperature: 0, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const data: any = await res.json();
  return data.choices[0].message.content.trim();
}
