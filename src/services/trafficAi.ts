import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeTrafficFrame(base64Image: string) {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    You are a professional traffic safety inspector. Analyze the provided image from a traffic camera.
    Identify:
    1. Current traffic rules being observed (e.g., stopping at red light, staying in lane).
    2. Any potential traffic rule violations (e.g., illegal turn, speeding, pedestrian crossing violation).
    3. Objects detected: vehicles, pedestrians, traffic lights, signs.
    
    Provide the response in a structured JSON format:
    {
      "status": "safe" | "warning" | "violation",
      "detections": [
        { "object": "string", "action": "string", "isViolation": boolean, "description": "string" }
      ],
      "summary": "string"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(",")[1],
            },
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error analyzing frame:", error);
    return null;
  }
}
