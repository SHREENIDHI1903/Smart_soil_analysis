// src/app/api/smart-estimate/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const prompt = `
      You are an expert in civil engineering and cost estimation.

      Based on this site data:
      - Location: ${body.location}
      - Soil Type: ${body.soilType}
      - pH: ${body.ph}
      - Moisture: ${body.moisture}
      - Temperature: ${body.temperature} °C
      - Rainfall: ${body.rainfall} mm
      - Sunlight: ${body.sunlight} (UV Index)

      Provide:
      1. Recommended structural safety measures for this type of soil & weather.
      2. Foundation or material suggestions suitable for the location.
      3. A rough cost estimate (e.g., ₹/sq.ft or $/sq.ft) based on regional price trends in ${body.location}.
      4. Design advice for durability and environmental resilience.
    `;

    const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY01}`,
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });

    const json = await aiRes.json();

    const suggestion = json.choices?.[0]?.message?.content;

    if (!suggestion) {
      return NextResponse.json({ error: "AI did not return a valid response" }, { status: 500 });
    }

    return NextResponse.json({ suggestion });
  } catch (err) {
    console.error("Smart Estimation Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
