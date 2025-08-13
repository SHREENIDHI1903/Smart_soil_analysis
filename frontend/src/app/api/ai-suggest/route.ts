import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const prompt = `
      Based on the following soil and environmental data:
      - Soil Type: ${body.soilType}
      - pH: ${body.ph}
      - Moisture: ${body.moisture}
      - Temperature: ${body.temperature}
      - Rainfall: ${body.rainfall}
      - Sunlight (UV Index): ${body.sunlight}

      Suggest the most suitable construction materials and explain your reasoning briefly.
    `;

    const groqRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo", 
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });

    const raw = await groqRes.text();

    if (!groqRes.ok) {
      console.error("API error:", raw); // <-- log raw error from Groq
      return NextResponse.json({ error: "Groq API error", raw }, { status: 500 });
    }

    const json = JSON.parse(raw);
    const reply = json.choices?.[0]?.message?.content;

    return NextResponse.json({ suggestion: reply || "No suggestion generated." });
  } catch (error) {
    console.error("Internal server error:", error);
    return NextResponse.json({ error: "Internal Server Error", detail: error }, { status: 500 });
  }
}
