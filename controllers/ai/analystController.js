import { generateText } from "../../utils/geminiService.js";
import Product from "../../models/product.js";
import Order from "../../models/order.js";
import isAdmin from "../../controllers/userController.js";

export async function generateAdminAnalytics(req, res) {
    try {
        if (!isAdmin(req)) {
            res.status(403).json({
                message: "Access Denied, Admin privileges required."
            })
            return
        }

        const { timeframe = "30d" } = req.body || {};

        // 1. Date filter
        let dateFilter = {};
        const now = new Date();
        if (timeframe === "7d") {
            const past = new Date(now);
            past.setDate(now.getDate() - 7);
            dateFilter = { date: { $gte: past } };
        } else if (timeframe === "30d") {
            const past = new Date(now);
            past.setDate(now.getDate() - 30);
            dateFilter = { date: { $gte: past } };
        }

        // 2. Get Products and Orders from MongoDB
        const [products, orders] = await Promise.all([
            Product.find()
                .select("productId name brand category price stock")
                .lean(),
            Order.find(dateFilter).lean(),
        ]);

        // 3. Calculation (Inventory)
        const outOfStockItems = products
            .filter((p) => (p.stock ?? 0) <= 0)
            .map((p) => ({
                id: p.productId || String(p._id),
                name: p.name,
                category: p.category || "General",
                stock: p.stock ?? 0,
            }));

        const lowStockItems = products
            .filter((p) => (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 5)
            .sort((a, b) => a.stock - b.stock)
            .map((p) => ({
                id: p.productId || String(p._id),
                name: p.name,
                category: p.category || "General",
                stock: p.stock,
                price: p.price,
            }));

        // 4. Calculation (Sales & Order) 
        let totalRevenue = 0;
        const statusCounts = {};
        const productSalesMap = {};
        const categoryRevenueMap = {};
        const citySalesMap = {};

        const productLookup = new Map();
        for (const p of products) {
            if (p.productId) productLookup.set(String(p.productId), p);
            productLookup.set(String(p._id), p);
        }

        for (const order of orders) {
            const status = String(order.status || "pending").toLowerCase();
            statusCounts[status] = (statusCounts[status] || 0) + 1;

            const isCancelled = status === "cancelled" || status === "canceled";
            const orderTotal = Number(order.total ?? order.totalAmount ?? 0);

            if (!isCancelled) {
                totalRevenue += orderTotal;

                const cityName = (order.city || "Unspecified").trim();

                if (!citySalesMap[cityName]) {
                    citySalesMap[cityName] = { city: cityName, orders: 0, revenue: 0 };
                }
                citySalesMap[cityName].orders += 1;
                citySalesMap[cityName].revenue += orderTotal;
            }

            const lineItems =
                order.items || order.billItems || order.products || [];

            if (!isCancelled && Array.isArray(lineItems)) {
                for (const item of lineItems) {
                    const itemId = String(
                        item.productId || item._id || item.name || "unknown"
                    );
                    const qty = Number(item.quantity ?? item.qty ?? 1);
                    const matchedProd = productLookup.get(itemId);
                    const unitPrice = Number(
                        item.price ?? matchedProd?.price ?? 0
                    );
                    const itemName =
                        item.name ||
                        item.productName ||
                        matchedProd?.name ||
                        "Unknown Item";
                    const itemCategory =
                        matchedProd?.category || item.category || "Other";

                    if (!productSalesMap[itemId]) {
                        productSalesMap[itemId] = {
                            id: itemId,
                            name: itemName,
                            category: itemCategory,
                            unitsSold: 0,
                            revenue: 0,
                            currentStock: matchedProd?.stock ?? null,
                        };
                    }

                    productSalesMap[itemId].unitsSold += qty;
                    productSalesMap[itemId].revenue += unitPrice * qty;

                    categoryRevenueMap[itemCategory] =
                        (categoryRevenueMap[itemCategory] || 0) +
                        unitPrice * qty;
                }
            }
        }

        const topSellingProducts = Object.values(productSalesMap)
            .sort((a, b) => b.unitsSold - a.unitsSold)
            .slice(0, 6);

        // Slow-moving stock
        const soldIds = new Set(Object.keys(productSalesMap));
        const slowMovingItems = products
            .filter(
                (p) =>
                    (p.stock ?? 0) >= 5 &&
                    !soldIds.has(String(p.productId || p._id)) &&
                    !soldIds.has(String(p._id))
            )
            .sort((a, b) => b.stock * b.price - a.stock * a.price)
            .slice(0, 5)
            .map((p) => ({
                id: p.productId || String(p._id),
                name: p.name,
                category: p.category || "General",
                stock: p.stock,
                tiedUpValueLKR: p.stock * p.price,
            }));

        const validOrdersCount = orders.filter((o) => {
            const st = String(o.status || "").toLowerCase();
            return st !== "cancelled" && st !== "canceled";
        }).length;

        const averageOrderValue =
            validOrdersCount > 0 ? Math.round(totalRevenue / validOrdersCount) : 0;

        const metricsSummary = {
            timeframe,
            totalProducts: products.length,
            totalOrders: orders.length,
            validOrders: validOrdersCount,
            totalRevenueLKR: Math.round(totalRevenue),
            averageOrderValueLKR: averageOrderValue,
            orderStatusBreakdown: statusCounts,
            outOfStockCount: outOfStockItems.length,
            lowStockCount: lowStockItems.length,
            outOfStockItems: outOfStockItems.slice(0, 8),
            lowStockItems: lowStockItems.slice(0, 8),
            topSellingProducts,
            slowMovingItems,
            categoryRevenueLKR: categoryRevenueMap,
        };

        // 5. Gemini AI Business Analyst Prompt
        const prompt = `
You are an expert e-commerce Business Intelligence & Inventory Analyst for "NexAura Computers", a PC hardware and laptop retail store in Sri Lanka (currency: LKR).

Analyze the LIVE STORE METRICS JSON below and provide clear, practical, data-backed recommendations for the store admin.

LIVE STORE METRICS (${timeframe}):
${JSON.stringify(metricsSummary, null, 2)}

RULES:
1. Base EVERY number, product name, and claim strictly on the LIVE STORE METRICS JSON above. Never invent figures or fake products.
2. If orders are low or zero for this timeframe, focus on inventory health, stock value, and actionable ways to kick-start sales for existing stock.
3. Keep recommendations sharp, specific, and tailored to a Sri Lankan PC hardware store (e.g., PC bundles, restocking fast sellers, clearance discounts for high tied-up capital).
4. Return ONLY valid JSON in this exact format (no markdown code fences, no extra text):
{
  "executiveSummary": "2-3 concise sentences summarizing overall sales momentum and inventory health.",
  "healthStatus": "healthy" | "attention" | "critical",
  "restockAlerts": [
    {
      "productName": "Exact product name from data",
      "urgency": "high" | "medium",
      "reason": "Short reason based on current stock and sales velocity"
    }
  ],
  "salesInsights": [
    {
      "title": "Short insight headline",
      "detail": "1-2 sentence data-backed insight or merchandising opportunity"
    }
  ],
  "actionPlan": [
    {
      "priority": "high" | "medium" | "low",
      "action": "Specific action admin should take this week"
    }
  ]
}
5. Limit restockAlerts to max 4 items, salesInsights to max 3 items, and actionPlan to 3 items.
        `.trim();

        const rawResponse = await generateText(prompt);

        let analysis = null;
        try {
            const cleaned = rawResponse
                .replace(/^```json\s*/i, "")
                .replace(/^```\s*/i, "")
                .replace(/```$/i, "")
                .trim();

            analysis = JSON.parse(cleaned);
        } catch {
            analysis = {
                executiveSummary:
                    rawResponse?.trim() ||
                    "Analysis generated, but could not be parsed into structured cards.",
                healthStatus: "attention",
                restockAlerts: [],
                salesInsights: [],
                actionPlan: [],
            };
        }


        const categoryBreakdown = Object.entries(categoryRevenueMap)
            .map(([category, revenue]) => ({
                category,
                revenue: Math.round(revenue),
            }))
            .sort((a, b) => b.revenue - a.revenue);

        const topCities = Object.values(citySalesMap)
            .map((c) => ({ ...c, revenue: Math.round(c.revenue) }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 6);

        return res.status(200).json({
            generatedAt: new Date().toISOString(),
            metrics: {
                timeframe: metricsSummary.timeframe,
                totalProducts: metricsSummary.totalProducts,
                totalRevenueLKR: metricsSummary.totalRevenueLKR,
                totalOrders: metricsSummary.totalOrders,
                validOrders: metricsSummary.validOrders,
                averageOrderValueLKR: metricsSummary.averageOrderValueLKR,
                lowStockCount: metricsSummary.lowStockCount,
                outOfStockCount: metricsSummary.outOfStockCount,
                pendingOrders: statusCounts.pending || 0,
            },
            tables: {
                topSellingProducts,
                lowStockItems: lowStockItems.slice(0, 10),
                outOfStockItems: outOfStockItems.slice(0, 10),
                slowMovingItems,
                categoryBreakdown,
                topCities,
            },
            analysis,
        });
    } catch (error) {
        console.error("AI Admin Analyst Error:", error);

        if (error.status === 429) {
            return res.status(429).json({
                message: "AI quota limit reached. Please wait a few seconds and retry.",
            });
        }

        if (error.status === 503) {
            return res.status(503).json({
                message: "AI service is temporarily busy. Please try again in a moment.",
            });
        }

        return res.status(500).json({
            message: "Failed to generate AI sales and inventory analysis.",
        });
    }
}