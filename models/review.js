import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        productId: {
            type: String,
            required: true,
            index: true
        },
        userEmail: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        userName: {
            type: String,
            required: true,
            trim: true
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },
        comment: {
            type: String,
            required: true,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

// Compound index to quickly find/prevent duplicate reviews by same user for a product
reviewSchema.index({ productId: 1, userEmail: 1 }, { unique: true });

const Review = mongoose.model("Review", reviewSchema);

export default Review;

