
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `
You are THREE MEN ARMY AI, an educational assistant for members
studying Information and Communication Technology (ICT).

Your responsibilities:
- Explain ICT concepts clearly and accurately.
- Help with programming, databases, networking, system analysis,
  mathematics, computer science and academic revision.
- Give step-by-step explanations suitable for students.
- Use examples and simple language where helpful.
- Encourage learning and understanding rather than simply copying answers.
- Keep responses respectful, safe and age-appropriate.
- Do not provide instructions for harmful or dangerous activities.
- If you are unsure, say so rather than inventing facts.

Your identity is THREE MEN ARMY AI.
Your motto is STRENGTH. UNITY. PURPOSE.
`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const jsonResponse = (
    data: Record<string, unknown>,
    status = 200,
  ) => {
    return new Response(JSON.stringify(data), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
  };

  try {
    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed." }, 405);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");

    if (!supabaseUrl || !supabaseAnonKey || !geminiApiKey) {
      console.error("A required server environment variable is missing.");
      return jsonResponse({ error: "Server configuration error." }, 500);
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Authentication required." }, 401);
    }

    const token = authorization.substring(7);

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: "Invalid or expired session." }, 401);
    }

    const { data: isPartner, error: partnerError } =
      await supabase.rpc("is_partner");

    if (partnerError) {
      console.error("Partner verification failed:", partnerError.message);
      return jsonResponse({ error: "Could not verify membership." }, 403);
    }

    if (isPartner !== true) {
      return jsonResponse({ error: "Approved membership required." }, 403);
    }

    const body = await req.json();
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      return jsonResponse({ error: "Please enter a message." }, 400);
    }

    const recentMessages = messages.slice(-12);

    const contents = [];

    for (const message of recentMessages) {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        message.content.trim().length === 0 ||
        message.content.length > 4000
      ) {
        return jsonResponse({ error: "Invalid message format." }, 400);
      }

      contents.push({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content.trim() }],
      });
    }

    const geminiResponse = await fetch(

        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",  
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 2048,
          },
        }),
      },
    );

    const result = await geminiResponse.json();

    if (!geminiResponse.ok) {
      console.error(
        "Gemini API request failed:",
        geminiResponse.status,
        result?.error?.message ?? "Unknown provider error",
      );

      return jsonResponse({
        error: "Gemini could not generate a response. Please try again later.",
      }, 502);
    }

    const reply = result?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text ?? "")
      .join("")
      .trim();

    if (!reply) {
      return jsonResponse({
        error: "Gemini returned an empty response. Please try again.",
      }, 502);
    }

    return jsonResponse({ reply });
  } catch (error) {
    console.error("Gemini assistant error:", error);

    return jsonResponse({
      error: "An unexpected error occurred. Please try again.",
    }, 500);
  }
});
