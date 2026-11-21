import express from "express";
import {
    getProductReviews,
    checkReviewEligibility,
    createReview,
    getAllReviews,
    deleteReview
} from "../controllers/reviewController.js";

const reviewRouter = express.Router();

// Public: Get all reviews and stats for a specific product
reviewRouter.get("/product/:productId", getProductReviews);

// Protected: Check if current user can review this product
reviewRouter.get("/can-review/:productId", checkReviewEligibility);

// Protected: Submit a review for this product (verified buyers only)
reviewRouter.post("/product/:productId", createReview);

// Admin-only: Get all reviews across all products
reviewRouter.get("/", getAllReviews);

// Admin-only: Delete a review by ID
reviewRouter.delete("/:id", deleteReview);

export default reviewRouter;

