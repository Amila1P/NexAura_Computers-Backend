import { generateText } from "../../utils/geminiService.js";
import Product from "../../models/product.js";

export async function chatWithAi(req, res) {
    try {
        const { message, history = [] } = req.body;

        if (!message || message.trim() === "") {
            return res.status(400).json({ message: "Message is required." });
        }

        // Get necessary details of the product
        const products = await Product.find({ stock: { $gt: 0 } })
            .select("productId name brand category price labeledPrice stock images description")
            .limit(60)
            .lean();

        // Create catalog text
        const productCatalog = products
            .map((p) => {
                const id = p.productId || p._id;
                const shortDesc = p.description ? p.description.slice(0, 120) : "";
                return `- ID: ${id} | Name: ${p.name} | Brand: ${p.brand || "N/A"} | Category: ${p.category || "N/A"} | Price: LKR ${p.price} | Stock: ${p.stock} | Info: ${shortDesc}`;
            })
            .join("\n");


        const recentHistory = history
            .slice(-6)
            .map((h) => `${h.role === "user" ? "Customer" : "NexBot"}: ${h.text}`)
            .join("\n");

        // System Prompt + Live Store Context + History
        const prompt = `
You are "NexBot", the friendly, knowledgeable AI Shopping Assistant for "NexAura Computers", a PC and tech hardware store in Sri Lanka.

STORE PRODUCT CATALOG (IN-STOCK ONLY):
${productCatalog || "No products currently listed."}

CONVERSATION HISTORY:
${recentHistory || "No previous messages."}

CUSTOMER MESSAGE:
"${message}"

RULES:
1. Reply in the same language the customer uses (English, Sinhala, or Singlish).
2. ONLY recommend products that exist in the STORE PRODUCT CATALOG above. Never invent products or fake prices.
3. Keep replies concise, helpful, and friendly (2-4 sentences max unless comparing items).
4. Always return ONLY valid JSON in this exact structure (no markdown code fences):
{
  "reply": "Your helpful response text here",
  "recommendedIds": ["ID1", "ID2"]
}
5. Include up to 3 relevant product IDs in "recommendedIds" ONLY when recommending specific products. Otherwise return an empty array [].
        `.trim();

        const rawResponse = await generateText(prompt);

        // 4. Gemini response parse to JSON
        let replyText = rawResponse || "Sorry, I couldn't process that right now.";
        let recommendedIds = [];

        try {
            const cleaned = rawResponse
                .replace(/^```json\s*/i, "")
                .replace(/^```\s*/i, "")
                .replace(/```$/i, "")
                .trim();

            const parsed = JSON.parse(cleaned);
            if (parsed.reply) replyText = parsed.reply;
            if (Array.isArray(parsed.recommendedIds)) {
                recommendedIds = parsed.recommendedIds;
            }
        } catch {
            replyText = rawResponse.trim();
        }

        // Filter product cards
        const recommendedProducts = products
            .filter((p) => {
                const id = String(p.productId || p._id);
                return recommendedIds.map(String).includes(id);
            })
            .slice(0, 3)
            .map((p) => ({
                id: p.productId || p._id,
                name: p.name,
                price: p.price,
                image: Array.isArray(p.images) ? p.images[0] : "",
                category: p.category,
            }));

        return res.status(200).json({
            reply: replyText,
            products: recommendedProducts,
        });
    } catch (error) {
        console.error("AI Chatbot Error:", error);

        if (error.status === 429) {
            return res.status(429).json({
                message: "NexBot is receiving too many requests. Please wait a few seconds.",
            });
        }

        if (error.status === 503) {
            return res.status(503).json({
                message: "AI service is busy right now. Please try again in a moment.",
            });
        }

        return res.status(500).json({
            message: "Failed to get a response from NexBot.",
        });
    }
}