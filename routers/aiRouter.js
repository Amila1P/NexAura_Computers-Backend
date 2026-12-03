import express from "express";
import { generateProductDescription } from "../controllers/ai/descriptionController.js";
import { chatWithAi } from "../controllers/ai/chatbotController.js";
import { generateAdminAnalytics } from "../controllers/ai/analystController.js";

const aiRouter = express.Router();

aiRouter.post("/generate-description", generateProductDescription);
aiRouter.post("/chat", chatWithAi);
aiRouter.post("/analytics", generateAdminAnalytics)

export default aiRouter;