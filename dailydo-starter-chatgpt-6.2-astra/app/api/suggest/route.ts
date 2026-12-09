import OpenAI from "openai";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: "Your session expired. Please log in again." }, { status: 401 });
    }

    const body = await request.json();
    const tasks = Array.isArray(body.tasks)
      ? body.tasks.filter((item: unknown) => typeof item === "string").slice(0, 30)
      : [];

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.responses.create({
      model: "gpt-6.2-astra",
      instructions: "You are a friendly, practical daily planning assistant. Suggest 3 to 5 realistic things this person could do today. Use their unfinished tasks as context, but also suggest helpful breaks or small personal tasks. Be concise, encouraging, and format as a short numbered list. Do not claim to know their calendar or personal circumstances.",
      input: tasks.length
        ? `Here are my unfinished tasks:\n${tasks.map((t: string) => `- ${t}`).join("\n")}\nSuggest what I could do today.`
        : "I have not added any tasks yet. Suggest a few useful, realistic things I could do today."
    });

    return NextResponse.json({ suggestions: response.output_text });
  } catch (error) {
    console.error("Suggestion API error:", error);
    return NextResponse.json({ error: "AI suggestions are temporarily unavailable. Check your API key and billing settings." }, { status: 500 });
  }
}
