// Supabase Edge Function named "suggest".
// It runs on Supabase's servers, so your OpenAI key stays secret
// and never appears in the web page.
// The key is read from a Supabase secret called OPENAI_API_KEY.

const OPENAI_MODEL = "gpt-6-luna"; // cheap, fast OpenAI model

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    // 1. Make sure the request comes from someone who is logged in.
    const auth = req.headers.get("Authorization") ?? "";
    const apikey = req.headers.get("apikey") ?? "";
    const userCheck = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
      headers: { Authorization: auth, apikey },
    });
    if (!userCheck.ok) return reply({ error: "Please log in first." }, 401);

    // 2. Read the person's current to-dos and today's date sent by the page.
    const { todos = [], today = "" } = await req.json().catch(() => ({}));
    const list = (Array.isArray(todos) ? todos : [])
      .slice(0, 50)
      .map((t: unknown) => `- ${String(t).slice(0, 200)}`)
      .join("\n") || "(the list is empty)";

    // 3. Ask OpenAI for suggestions.
    const key = Deno.env.get("OPENAI_API_KEY");
    if (!key) return reply({ error: "The OPENAI_API_KEY secret is missing in Supabase." }, 500);

    const ai = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You suggest small, practical things a person could do today. " +
              "Reply with exactly 5 suggestions, one per line, each under 12 words, " +
              "no numbering, no bullets, no extra text.",
          },
          {
            role: "user",
            content: `Today is ${String(today).slice(0, 40)}.\nMy current to-do list:\n${list}\n\nSuggest 5 more things I should do today that fit with this list.`,
          },
        ],
      }),
    });

    const data = await ai.json();
    if (!ai.ok) {
      return reply({ error: data?.error?.message ?? "OpenAI request failed." }, 502);
    }

    const text: string = data.choices?.[0]?.message?.content ?? "";
    const suggestions = text
      .split("\n")
      .map((s) => s.replace(/^[-*\d.)\s]+/, "").trim())
      .filter(Boolean)
      .slice(0, 5);

    return reply({ suggestions });
  } catch (err) {
    return reply({ error: String(err) }, 500);
  }
});
