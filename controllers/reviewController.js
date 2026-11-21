import Review from "../models/review.js";
import Order from "../models/order.js";
import Product from "../models/product.js";
import isAdmin from "./userController.js";


export async function getProductReviews(req, res) {
    try {
        const { productId } = req.params;

        if (!productId) {
            return res.status(400).json({ message: "Product ID is required" });
        }

        const reviews = await Review.find({ productId }).sort({ createdAt: -1 });

        const totalReviews = reviews.length;
        const averageRating = totalReviews > 0
            ? Number((reviews.reduce((acc, curr) => acc + curr.rating, 0) / totalReviews).toFixed(1))
            : 0;

        return res.status(200).json({
            productId,
            totalReviews,
            averageRating,
            reviews
        });
    } catch (error) {
        console.error("Error fetching product reviews:", error);
        return res.status(500).json({
            message: "Failed to fetch product reviews",
            error: error.message
        });
    }
}


export async function checkReviewEligibility(req, res) {
    try {
        const { productId } = req.params;

        if (!req.user || !req.user.email) {
            return res.status(200).json({
                canReview: false,
                hasReviewed: false,
                reason: "not_authenticated"
            });
        }

        const userEmail = req.user.email.toLowerCase().trim();

        // 1. Check if the user has already submitted a review for this product
        const existingReview = await Review.findOne({
            productId,
            userEmail
        });

        if (existingReview) {
            return res.status(200).json({
                canReview: false,
                hasReviewed: true,
                reason: "already_reviewed"
            });
        }

        // 2. Check if the user has purchased this product in any order
        const userEmailRegex = new RegExp(`^${userEmail}$`, "i");
        const hasPurchased = await Order.exists({
            email: { $regex: userEmailRegex },
            "items.productId": productId
        });

        if (!hasPurchased) {
            return res.status(200).json({
                canReview: false,
                hasReviewed: false,
                reason: "not_purchased"
            });
        }

        return res.status(200).json({
            canReview: true,
            hasReviewed: false,
            reason: "eligible"
        });
    } catch (error) {
        console.error("Error checking review eligibility:", error);
        return res.status(500).json({
            message: "Failed to check review eligibility",
            error: error.message
        });
    }
}


export async function createReview(req, res) {
    try {
        const { productId } = req.params;
        const { rating, comment } = req.body;

        if (!req.user || !req.user.email) {
            return res.status(401).json({
                message: "Authentication required to submit a review"
            });
        }

        const userEmail = req.user.email.toLowerCase().trim();

        // 1. Validate product existence
        const product = await Product.findOne({ productId });
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }

        // 2. Validate input fields
        const numRating = Number(rating);
        if (isNaN(numRating) || numRating < 1 || numRating > 5) {
            return res.status(400).json({
                message: "Rating must be an integer between 1 and 5"
            });
        }

        if (!comment || typeof comment !== "string" || !comment.trim()) {
            return res.status(400).json({
                message: "A review comment is required"
            });
        }

        // 3. Prevent duplicate reviews
        const existingReview = await Review.findOne({
            productId,
            userEmail
        });

        if (existingReview) {
            return res.status(400).json({
                message: "You have already submitted a review for this product"
            });
        }

        // 4. Strict Verified Buyer check against Order collection
        const userEmailRegex = new RegExp(`^${userEmail}$`, "i");
        const hasPurchased = await Order.exists({
            email: { $regex: userEmailRegex },
            "items.productId": productId
        });

        if (!hasPurchased) {
            return res.status(403).json({
                message: "Only verified buyers who have purchased this product can leave a review"
            });
        }

        // 5. Construct user display name
        const displayName = (req.user.firstName || req.user.lastName)
            ? `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim()
            : req.user.email.split("@")[0];

        // 6. Save the new review
        const newReview = new Review({
            productId,
            userEmail,
            userName: displayName,
            rating: Math.round(numRating),
            comment: comment.trim()
        });

        await newReview.save();

        return res.status(201).json({
            message: "Review submitted successfully",
            review: newReview
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                message: "You have already reviewed this product"
            });
        }
        console.error("Error creating review:", error);
        return res.status(500).json({
            message: "Failed to submit review",
            error: error.message
        });
    }
}


export async function getAllReviews(req, res) {
    if (!isAdmin(req)) {
        return res.status(403).json({
            message: "Access Denied, Admins Only"
        });
    }

    try {
        const reviews = await Review.find().sort({ createdAt: -1 }).lean();

        // Attach corresponding product name for convenient admin display
        const productIds = [...new Set(reviews.map((r) => r.productId))];
        const products = await Product.find({ productId: { $in: productIds } })
            .select("productId name brand images")
            .lean();

        const productMap = {};
        products.forEach((p) => {
            productMap[p.productId] = {
                name: p.name,
                brand: p.brand || "",
                image: (p.images && p.images[0]) || ""
            };
        });

        const enrichedReviews = reviews.map((r) => ({
            ...r,
            productName: productMap[r.productId]?.name || `Product #${r.productId}`,
            productBrand: productMap[r.productId]?.brand || "",
            productImage: productMap[r.productId]?.image || ""
        }));

        return res.status(200).json(enrichedReviews);
    } catch (error) {
        console.error("Error fetching all reviews:", error);
        return res.status(500).json({
            message: "Failed to fetch reviews",
            error: error.message
        });
    }
}


export async function deleteReview(req, res) {
    if (!isAdmin(req)) {
        return res.status(403).json({
            message: "Access Denied, Admins Only"
        });
    }

    try {
        const { id } = req.params;
        const deletedReview = await Review.findByIdAndDelete(id);

        if (!deletedReview) {
            return res.status(404).json({
                message: "Review not found"
            });
        }

        return res.status(200).json({
            message: "Review deleted successfully"
        });
    } catch (error) {
        console.error("Error deleting review:", error);
        return res.status(500).json({
            message: "Failed to delete review",
            error: error.message
        });
    }
}

