import { generateText } from "../../utils/geminiService.js";
import isAdmin from "../../controllers/userController.js";

export async function generateProductDescription(req, res) {

    if (!isAdmin(req)) {
        res.status(403).json({
            message: "Access Denied, Admins Only"
        })
        return
    }

    try {
        const { name, category, brand, price, altNames } = req.body;

        if (!name || name.trim() === "") {
            return res.status(400).json({
                message: "Product name is required to generate a description.",
            });
        }

        const prompt = `
You are a professional e-commerce copywriter for "NexAura Computers", a modern PC and tech hardware store.
Write a clear, engaging, sales-ready product description for the following product:

- Product Name: ${name}
- Brand: ${brand || "N/A"}
- Category: ${category || "Computer Hardware / Tech"}
- Alternative Names / Keywords: ${Array.isArray(altNames) ? altNames.join(", ") : altNames || "N/A"}
- Price (LKR): ${price || "N/A"}

Rules:
1. Write a short, compelling 2-3 sentence overview paragraph.
2. Follow it with 4 to 5 concise key feature bullet points using "-" as the bullet symbol.
3. Do NOT use Markdown formatting like **bold**, ## headings, or *asterisks* because this text goes directly into a plain textarea.
4. Keep the tone professional, accurate, and appealing to tech buyers.
        `.trim();

        const description = await generateText(prompt);

        return res.status(200).json({
            description: description.trim(),
        });
    } catch (error) {
        console.error("AI Description Error:", error);

        if (error.status === 429) {
            return res.status(429).json({
                message: "AI request limit reached. Please wait a few seconds and try again.",
            });
        }

        return res.status(500).json({
            message: "Failed to generate product description.",
            error: error.message,
        });
    }
}