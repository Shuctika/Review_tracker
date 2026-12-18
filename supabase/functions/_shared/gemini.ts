// supabase/functions/_shared/gemini.ts
// Helpers shared by both Edge Functions.

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/** Models often overshoot word limits, so the cap is enforced in code too. */
export function limitWords(text: string, max: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= max) return text.trim();

  const cut = words.slice(0, max).join(" ");
  const lastEnd = Math.max(
    cut.lastIndexOf(". "),
    cut.lastIndexOf("! "),
    cut.lastIndexOf("? "),
  );
  if (lastEnd > cut.length * 0.5) return cut.slice(0, lastEnd + 1);
  return cut.replace(/[,;:\s]+$/, "") + "…";
}

/** Calls Gemini and returns the parsed JSON object. Retries once on 429/503. */
export async function callGeminiJson(
  systemPrompt: string,
  prompt: string,
  responseSchema: unknown,
): Promise<Record<string, unknown>> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  const model = Deno.env.get("GEMINI_MODEL");
  if (!apiKey || !model) {
    throw new Error("GEMINI_API_KEY or GEMINI_MODEL secret is not set.");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  let lastError = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
          responseSchema,
        },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text: string =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? "")
          .join("") ?? "";
      return JSON.parse(text);
    }

    lastError = `Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`;
    if (res.status !== 429 && res.status !== 503) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(lastError);
}