
import { GoogleGenAI } from "@google/genai";

export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request) {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  try {
    const { messages } = await req.json();

    // Fix: Use process.env.API_KEY directly during initialization
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

    // Fix: Use gemini-3-flash-preview for basic text tasks like this chatbot
    const responseStream = await ai.models.generateContentStream({
      model: 'gemini-3-flash-preview',
      contents: messages.map((m: any) => ({
        role: m.role,
        parts: [{ text: m.text }]
      })),
      config: {
        systemInstruction: "Du bist der digitale Assistent von 'Kirschs Gartenbau' aus Kuppenheim. Das Team besteht aus Elia, Philipp, Jonas und Luca. Das Konzept ist Gartenpflege auf Spendenbasis für Praxiserfahrung. Sei seriös, freundlich und verweise für Termine auf das Kontaktformular.",
        temperature: 0.7,
      }
    });

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of responseStream) {
            // Fix: Use chunk.text property directly (not a method)
            if (chunk.text) {
              controller.enqueue(encoder.encode(chunk.text));
            }
          }
        } catch (e) { 
          console.error('Streaming error:', e); 
        } finally { 
          controller.close(); 
        }
      },
    });

    return new Response(stream, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
