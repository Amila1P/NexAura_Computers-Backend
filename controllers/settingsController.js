import Settings, { DEFAULT_STORE_SETTINGS } from "../models/settings.js";
import isAdmin from "./userController.js";

/**
 * Fetch store settings (Public)
 * GET /api/settings
 */
export async function getSettings(req, res) {
    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings(DEFAULT_STORE_SETTINGS);
            await settings.save();
        }
        return res.status(200).json(settings);
    } catch (error) {
        console.error("Error fetching store settings:", error);
        return res.status(500).json({
            message: "Failed to fetch store settings",
            error: error.message
        });
    }
}

/**
 * Update store settings (Admin only)
 * PUT /api/settings
 */
export async function updateSettings(req, res) {
    if (!isAdmin(req)) {
        return res.status(403).json({
            message: "Access Denied. Admins Only."
        });
    }

    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings({ ...DEFAULT_STORE_SETTINGS, ...req.body });
        } else {
            const allowedFields = Object.keys(DEFAULT_STORE_SETTINGS);
            for (const field of allowedFields) {
                if (req.body[field] !== undefined) {
                    settings[field] = req.body[field];
                }
            }
        }

        await settings.save();
        return res.status(200).json({
            message: "Store settings updated successfully",
            settings
        });
    } catch (error) {
        console.error("Error updating store settings:", error);
        return res.status(500).json({
            message: "Failed to update store settings",
            error: error.message
        });
    }
}

/**
 * Reset store settings back to factory defaults (Admin only)
 * POST /api/settings/reset
 */
export async function resetSettings(req, res) {
    if (!isAdmin(req)) {
        return res.status(403).json({
            message: "Access Denied. Admins Only."
        });
    }

    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings(DEFAULT_STORE_SETTINGS);
        } else {
            Object.assign(settings, DEFAULT_STORE_SETTINGS);
        }

        await settings.save();
        return res.status(200).json({
            message: "Store settings restored to factory defaults",
            settings
        });
    } catch (error) {
        console.error("Error resetting store settings:", error);
        return res.status(500).json({
            message: "Failed to reset store settings",
            error: error.message
        });
    }
}

