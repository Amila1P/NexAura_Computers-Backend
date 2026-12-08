# NexAura Computers — Backend API

![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Mongoose%209-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI%20Powered-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Railway](https://img.shields.io/badge/Deployed%20on-Railway-0B0D0E?style=for-the-badge&logo=railway&logoColor=white)

The official RESTful backend API for **NexAura Computers**, a modern PC hardware and laptop e-commerce platform. Built with Node.js, Express 5, and MongoDB Atlas, and supercharged with Google Gemini AI for customer shopping assistance, automated copywriting, and admin business intelligence.

- **Live Frontend:** [https://nexaura-computers.vercel.app/](https://nexaura-computers.vercel.app/)
- **Frontend Repository:** [Amila1P/Nexaura_Computers-frontend](https://github.com/Amila1P/Nexaura_Computers-frontend)

---

## Architecture Overview

This service acts as the central API layer powering the NexAura Computers storefront and admin dashboard:

- **RESTful API & Middleware Pipeline:** Express 5 handles JSON request parsing, CORS, `Cross-Origin-Opener-Policy` headers (`same-origin-allow-popups` for Google OAuth popups), and global JWT extraction via `authenticateUser`.
- **Authentication & RBAC:** Supports email/password login (`bcrypt` hashing + 48-hour `jsonwebtoken` tokens) and Google OAuth2 token verification (`axios` against Google's `userinfo` endpoint). Role-Based Access Control (`isAdmin` and `isBlocked` checks) guards administrative and customer-only resources.
- **MongoDB Atlas Persistence:** Connects via Mongoose with built-in retry logic, configurable timeouts, optional fallback URI support (`MONGO_URI_FALLBACK`), and automatic public DNS fallback (`1.1.1.1`, `8.8.8.8`) when local loopback resolvers block SRV queries. Startup waits for a verified database connection before binding the HTTP server.
- **Google Gemini AI Services:** Integrates `@google/genai` (`utils/geminiService.js`) to power a context-aware shopping assistant (**NexBot**), admin product description generation, and structured sales/inventory analytics.

---

## Core Features

- **Authentication & Role-Based Access Control (RBAC):**
  - User registration, email/password login, profile updates, and password changes.
  - Google OAuth2 sign-in with automatic account provisioning for first-time users.
  - Admin controls to list users, toggle account block status, and promote/demote admin roles (with self-protection guards).
- **Product, Order & Review Management:**
  - Full CRUD for PC hardware products, availability filtering, and featured slideshow management (capped at 5 featured items).
  - Server-side order total calculation, sequential `ORD` ID generation, and paginated order history (scoped per user or global for admins).
  - Verified-buyer product reviews: enforces purchase verification against the `Order` collection and one-review-per-product uniqueness, with average rating aggregation.
- **Store Settings Management:**
  - Publicly readable store profile, shipping thresholds/fees, and payment gateway configuration with admin update and factory-reset endpoints.
- **Google Gemini AI Integration:**
  - **NexBot Shopping Assistant (`/api/ai/chat`):** Multilingual (English, Sinhala, Singlish) assistant grounded in live in-stock inventory and currently viewed product specs, returning structured product card recommendations.
  - **AI Copywriter (`/api/ai/generate-description`):** Generates plain-text product overviews and key feature bullets for admins.
  - **AI Business Analyst (`/api/ai/analytics`):** Aggregates revenue, AOV, category/city breakdowns, low/out-of-stock alerts, and slow-moving inventory (`7d`, `30d`, or all-time), returning structured executive insights and an action plan.
- **Resilient Startup & Cross-Origin Support:**
  - CORS enabled with COOP headers for OAuth popups, plus fault-tolerant MongoDB connection retries before `app.listen()`.

---

## Tech Stack

| Category | Technology | Version (from `package.json`) | Purpose |
| :--- | :--- | :--- | :--- |
| **Runtime & Module System** | Node.js (ES Modules) | `"type": "module"` | Server runtime environment |
| **Web Framework** | Express | `^5.2.1` | REST routing and middleware |
| **Database & ODM** | MongoDB Atlas & Mongoose | `^9.6.3` | Schema modeling and persistence |
| **AI SDK** | `@google/genai` | `^3.6.1` | Google Gemini text & JSON generation |
| **Authentication** | `jsonwebtoken` & `bcrypt` | `^9.0.3` / `^6.0.0` | JWT issuance/verification & password hashing |
| **HTTP Client** | `axios` | `^1.20.0` | Google OAuth2 token validation |
| **Middleware & Config** | `cors` & `dotenv` | `^2.8.6` / `^17.4.2` | Cross-origin requests & `.env` loading |
| **Dev Tooling** | `nodemon` | `^3.1.14` | Auto-reloading server during development |

---

## Folder Structure

```text
NexAura Computer-backend/
├── controllers/
│   ├── ai/
│   │   ├── analystController.js       # Sales & inventory BI + Gemini analysis
│   │   ├── chatbotController.js       # NexBot catalog-aware shopping assistant
│   │   └── descriptionController.js   # Admin AI product copy generator
│   ├── orderController.js             # Order creation, pagination & status updates
│   ├── productController.js           # Product CRUD & featured item limits
│   ├── reviewController.js            # Verified-buyer reviews & admin moderation
│   ├── settingsController.js          # Store config fetch, update & reset
│   └── userController.js              # Auth, Google OAuth, profile & RBAC admin
├── middlewares/
│   └── authentication.js              # Bearer JWT verification middleware
├── models/
│   ├── order.js                       # Order schema & line items
│   ├── product.js                     # Product catalog schema
│   ├── review.js                      # Product review schema (unique user+product)
│   ├── settings.js                    # Store profile, shipping & payment schema
│   └── user.js                        # User account & role flags schema
├── routers/
│   ├── aiRouter.js                    # /api/ai routes
│   ├── orderRouter.js                 # /api/orders routes
│   ├── productRouter.js               # /api/products routes
│   ├── reviewRouter.js                # /api/reviews routes
│   ├── settingsRouter.js              # /api/settings routes
│   └── userRouter.js                  # /api/users routes
├── utils/
│   └── geminiService.js               # GoogleGenAI client wrapper
├── .env.example                       # Environment variable template
├── .gitignore
├── index.js                           # App entry point, DNS/Mongo setup & routes
└── package.json
```

---

## API Endpoints Reference

All protected routes expect an `Authorization: Bearer <token>` header.

### Users & Authentication (`/api/users`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/users` | Public | Register a new customer account (`email`, `password`, `firstName`, `lastName`). |
| `POST` | `/api/users/login` | Public | Authenticate with email/password; returns a 48h JWT and `isAdmin` flag. |
| `POST` | `/api/users/google-login` | Public | Validate Google OAuth2 access token, auto-create user if new, and return JWT. |
| `GET` | `/api/users/me` | User | Retrieve the authenticated user's decoded JWT payload. |
| `PUT` | `/api/users` | User | Update `firstName`, `lastName`, and `profilePicture`; returns a refreshed JWT. |
| `PUT` | `/api/users/password` | User | Update the authenticated user's password (`newPassword`). |
| `GET` | `/api/users` | Admin | List all registered users (passwords excluded), sorted newest first. |
| `PATCH` / `PUT` | `/api/users/:id/block` | Admin | Toggle a user's `isBlocked` status (cannot block own account). |
| `PATCH` / `PUT` | `/api/users/:id/role` | Admin | Toggle a user's `isAdmin` role (cannot remove own admin privileges). |

### Products (`/api/products`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Public / Admin | List available products (admins see unavailable items too). Supports `?featured=true`. |
| `GET` | `/api/products/:productId` | Public / Admin | Get a single product by `productId` (unavailable products require Admin). |
| `POST` | `/api/products` | Admin | Create a new product with a unique `productId`. |
| `PUT` | `/api/products/:productId` | Admin | Update product fields (enforces a maximum of 5 `isFeatured` products). |
| `DELETE` | `/api/products/:productId` | Admin | Delete a product by `productId`. |

### Orders (`/api/orders`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | User | Place a new order; validates product availability and computes total server-side. |
| `GET` | `/api/orders/:pageSize/:pageNumber` | User / Admin | Fetch paginated orders (`pageSize` 1–100). Users see own orders; Admins see all with totals. |
| `PUT` | `/api/orders/:orderId` | User / Admin | Update order `status` and `notes` for a given `orderId`. |

### Reviews (`/api/reviews`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reviews/product/:productId` | Public | Get all reviews, `totalReviews`, and `averageRating` for a product. |
| `GET` | `/api/reviews/can-review/:productId` | User | Check whether the current user is eligible to review (verified buyer, not yet reviewed). |
| `POST` | `/api/reviews/product/:productId` | User | Submit a rating (1–5) and comment (restricted to verified buyers; 1 per user/product). |
| `GET` | `/api/reviews` | Admin | List all reviews across all products, enriched with product name, brand, and image. |
| `DELETE` | `/api/reviews/:id` | Admin | Delete a review by MongoDB `_id`. |

### Store Settings (`/api/settings`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/settings` | Public | Fetch store profile, shipping rates, and payment gateway config (auto-seeds defaults if empty). |
| `PUT` | `/api/settings` | Admin | Update store settings fields. |
| `POST` | `/api/settings/reset` | Admin | Restore store settings to factory defaults. |

### AI Services (`/api/ai`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat` | Public | **NexBot** shopping assistant grounded in in-stock catalog, chat history, and `currentProductId`. |
| `POST` | `/api/ai/generate-description` | Admin | Generate a plain-text product overview and feature bullets using Gemini AI. |
| `POST` | `/api/ai/analytics` | Admin | Compute live sales/inventory metrics (`7d`, `30d`, all-time) and Gemini BI recommendations. |

---

## Data Models Overview

All schemas are defined with Mongoose in `models/`:

- **`User` (`models/user.js`):** Stores `email` (unique), `firstName`, `lastName`, hashed `password`, `isAdmin`, `isBlocked`, `isEmailVerified`, and `profilePicture`.
- **`Product` (`models/product.js`):** Stores `productId` (unique), `name`, `altNames`, `price`, `labelledPrice`, `description`, `images`, `brand`, `model`, `category`, `isAvailable`, `stock`, and `isFeatured`.
- **`Order` (`models/order.js`):** Stores `orderId` (unique, `ORD...`), customer info (`email`, `firstName`, `lastName`, `phone`), shipping address fields, `status` (default `"Pending"`), `notes`, `total`, `date`, and `items` (`productId`, `name`, `price`, `image`, `quantity`).
- **`Review` (`models/review.js`):** Stores `productId`, `userEmail`, `userName`, `rating` (1–5), `comment`, and `timestamps`, with a unique compound index on `{ productId: 1, userEmail: 1 }`.
- **`Settings` (`models/settings.js`):** Stores singleton store configuration including store profile (`storeName`, `tagline`, `currency`, contact info), shipping rates (`standardShippingFee`, `expressShippingFee`, `freeShippingThreshold`), and payment gateway settings (`codEnabled`, `bankTransferEnabled`, `onlineCardEnabled`, `paymentMode`).

---

## Environment Variables

Create a `.env` file in the project root (see `.env.example`). Below are all `process.env` variables referenced in the codebase:

| Variable Name | Required | Description | Example Value |
| :--- | :--- | :--- | :--- |
| `PORT` | No | Port for the Express server (defaults to `3000`). | `3000` |
| `MONGO_URI` | Yes* | Primary MongoDB Atlas connection string (*or provide `MONGO_URI_FALLBACK`). | `mongodb+srv://user:pass@cluster.mongodb.net/nexaura` |
| `MONGO_URI_FALLBACK` | No | Optional secondary MongoDB URI tried if `MONGO_URI` fails. | `mongodb://user:pass@host:27017/nexaura` |
| `MONGO_CONNECT_TIMEOUT_MS` | No | MongoDB connection & server selection timeout in ms (default: `15000`). | `15000` |
| `MONGO_RETRY_COUNT` | No | Number of connection retry attempts per URI (default: `3`). | `3` |
| `MONGO_RETRY_DELAY_MS` | No | Delay in ms between MongoDB retry attempts (default: `2000`). | `2000` |
| `DNS_SERVERS` | No | Comma-separated custom DNS servers for MongoDB SRV lookup. | `1.1.1.1,8.8.8.8` |
| `JWT_SECRET` | Yes | Secret key used to sign and verify 48-hour JWT tokens. | `your_super_secret_jwt_key_here` |
| `GEMINI_API_KEY` | Yes (for AI) | Google Gemini API key used by `@google/genai`. | `AIzaSyYourGeminiApiKeyPlaceholder` |

---

## Getting Started (Local Setup)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Amila1P/Nexaura_Computers-backend.git
   cd "NexAura Computer-backend"
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

4. **Run the server:**
   - **Development (with Nodemon auto-reload via `package.json`):**
     ```bash
     npm start
     ```
   - **Production (direct Node execution):**
     ```bash
     node index.js
     ```

   The server will connect to MongoDB first and then listen on `http://localhost:3000` (or your configured `PORT`).

---

## Deployment Notes (Railway)

- **Dynamic `PORT` & Host Binding:** `index.js` reads `Number(process.env.PORT) || 3000` and calls `app.listen(port)` (which binds to all interfaces/`0.0.0.0` by default in Node.js), matching Railway's dynamic port injection.
- **Start Command:** For production on Railway, configure the start command as `node index.js` (since `npm start` currently invokes `nodemon`).
- **CORS & OAuth Headers:** `cors()` is enabled globally alongside `Cross-Origin-Opener-Policy: same-origin-allow-popups` to support Google OAuth popups from the Vercel frontend (`https://nexaura-computers.vercel.app/`). If tightening CORS in production, configure `cors({ origin: process.env.FRONTEND_URL })` and set `FRONTEND_URL` in Railway.
- **MongoDB Atlas Network Access:** Ensure Railway's outbound IPs (or `0.0.0.0/0` in MongoDB Atlas Network Access) are whitelisted, and add `MONGO_URI`, `JWT_SECRET`, and `GEMINI_API_KEY` to Railway's **Variables** tab.

---

## Author & License

- **Author:** [Amila1P](https://github.com/Amila1P)
