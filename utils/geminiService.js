import { GoogleGenAI } from "@google/genai";

export async function generateText(prompt) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is missing in .env file");
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
    });

    return response.text;
}