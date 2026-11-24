import mongoose from "mongoose";

export const DEFAULT_STORE_SETTINGS = {
    /* Store Profile */
    storeName: "NexAura Computers",
    tagline: "Unleash Ultimate Computing Performance",
    supportEmail: "support@nexauracomputers.com",
    contactPhone: "+94 11 234 5678",
    storeAddress: "No. 42, Galle Road, Colombo 03, Sri Lanka",
    currency: "LKR",
    logoUrl: "/NexAura Logo.png",

    /* Shipping Rates */
    standardShippingFee: 500,
    expressShippingFee: 1500,
    freeShippingThreshold: 75000,
    estimatedStandardDays: "2 - 4 business days",
    estimatedExpressDays: "24 hours (Same-Day Colombo)",

    /* Payment Gateways */
    codEnabled: true,
    codFee: 0,

    bankTransferEnabled: true,
    bankName: "Commercial Bank of Ceylon",
    accountName: "NexAura Computers (Pvt) Ltd",
    accountNumber: "800192847101",
    branchName: "Kollupitiya Branch",

    onlineCardEnabled: true,
    paymentMode: "sandbox", // 'sandbox' | 'live'
    merchantId: "MERCHANT_NEXA_7894",
    publishableKey: "pk_test_51NexaSampleKeySecureToken9901"
};

const settingsSchema = new mongoose.Schema(
    {
        /* Store Profile */
        storeName: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.storeName,
            trim: true
        },
        tagline: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.tagline,
            trim: true
        },
        supportEmail: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.supportEmail,
            trim: true,
            lowercase: true
        },
        contactPhone: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.contactPhone,
            trim: true
        },
        storeAddress: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.storeAddress,
            trim: true
        },
        currency: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.currency,
            trim: true
        },
        logoUrl: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.logoUrl,
            trim: true
        },

        /* Shipping Rates */
        standardShippingFee: {
            type: Number,
            default: DEFAULT_STORE_SETTINGS.standardShippingFee,
            min: 0
        },
        expressShippingFee: {
            type: Number,
            default: DEFAULT_STORE_SETTINGS.expressShippingFee,
            min: 0
        },
        freeShippingThreshold: {
            type: Number,
            default: DEFAULT_STORE_SETTINGS.freeShippingThreshold,
            min: 0
        },
        estimatedStandardDays: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.estimatedStandardDays,
            trim: true
        },
        estimatedExpressDays: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.estimatedExpressDays,
            trim: true
        },

        /* Payment Gateways */
        codEnabled: {
            type: Boolean,
            default: DEFAULT_STORE_SETTINGS.codEnabled
        },
        codFee: {
            type: Number,
            default: DEFAULT_STORE_SETTINGS.codFee,
            min: 0
        },

        bankTransferEnabled: {
            type: Boolean,
            default: DEFAULT_STORE_SETTINGS.bankTransferEnabled
        },
        bankName: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.bankName,
            trim: true
        },
        accountName: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.accountName,
            trim: true
        },
        accountNumber: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.accountNumber,
            trim: true
        },
        branchName: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.branchName,
            trim: true
        },

        onlineCardEnabled: {
            type: Boolean,
            default: DEFAULT_STORE_SETTINGS.onlineCardEnabled
        },
        paymentMode: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.paymentMode,
            enum: ["sandbox", "live"]
        },
        merchantId: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.merchantId,
            trim: true
        },
        publishableKey: {
            type: String,
            default: DEFAULT_STORE_SETTINGS.publishableKey,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

const Settings = mongoose.model("Settings", settingsSchema);

export default Settings;

