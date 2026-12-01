import express from "express";
import { generateProductDescription } from "../controllers/ai/descriptionController.js";
import { chatWithAi } from "../controllers/ai/chatbotController.js";

const aiRouter = express.Router();

aiRouter.post("/generate-description", generateProductDescription);
aiRouter.post("/chat", chatWithAi);

export default aiRouter;