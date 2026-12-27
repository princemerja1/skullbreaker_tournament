import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    // Auth: require admin session
    const userClient = await createClient();
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const svc = createServiceClient();
    const { data: adminRole } = await svc.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
    if (!adminRole) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const name = searchParams.get("name") || "";
    const game = searchParams.get("game") || "";
    const description = searchParams.get("description") || "";

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        title: `Announcing the ${name} Tournament!`,
        content: `Get ready, players! CHARUSAT SPOURAL Esports is proud to announce the launch of ${name}. Registrations are now open for this epic ${game} showdown. Read on for all details and sign up today!`
      });
    }

    const prompt = `You are a professional esports journalist writing for CHARUSAT SPOURAL Esports. 
Write a short, engaging, hype-filled news article announcing the launch of our brand new tournament.

Tournament Name: ${name}
Game: ${game}
Description: ${description}

Output format:
Return JSON only with two keys:
"title": "A short, catchy, action-packed esports announcement headline celebrating the launch of this tournament"
"content": "A 3-paragraph news article. Hype up the tournament launch, describe the tournament format/competition, and invite teams to register. Keep it under 250 words, professional yet exciting."

Do not wrap in markdown code blocks. Do not explain. Return raw JSON.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      throw new Error(`Groq request failed: ${await response.text()}`);
    }

    const data = await response.json();
    const resultText = data?.choices?.[0]?.message?.content;
    const { title, content } = JSON.parse(resultText);

    return NextResponse.json({
      title: title || `Announcing the ${name} Tournament!`,
      content: content || ""
    });

  } catch (error: any) {
    console.error("Generate News Launch Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
