import express from "express";
import {
    getSettings,
    updateSettings,
    resetSettings
} from "../controllers/settingsController.js";

const settingsRouter = express.Router();

// Public: Get store settings (auto-creates default if missing)
settingsRouter.get("/", getSettings);

// Admin-only: Update store settings
settingsRouter.put("/", updateSettings);

// Admin-only: Reset store settings to factory defaults
settingsRouter.post("/reset", resetSettings);

export default settingsRouter;

