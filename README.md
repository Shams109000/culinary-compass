# 🍽️ Culinary Compass
### Smart Pantry & Recipe Discovery System

**Culinary Compass** is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) web application designed to help users track kitchen pantry ingredients, reduce food waste through batch-based expiry tracking, discover recipes from what is already in their fridge, and export shopping lists effortlessly.

**Live Application:** [https://backend-steel-theta-51.vercel.app](https://backend-steel-theta-51.vercel.app)  
**Repository:** [https://github.com/Shams109000/culinary-compass](https://github.com/Shams109000/culinary-compass)

---

## ✨ Key Features

- **Authentication & Email OTP Security**
  - JWT-based authentication with `bcryptjs` password hashing and protected React routes.
  - 6-digit Email OTP verification for **Signup** and **Forgot Password / Reset Password** using **Nodemailer** + **Brevo SMTP**, with hashed OTP storage, 5-minute expiry, 60-second resend cooldown, attempt caps, and rate limiting.
  - Password visibility toggle, profile management, and role-based access (`user` / `admin`).
- **Smart Batch-Based Pantry Management (`My Kitchen`)**
  - Add, edit, adjust, consume, and clear pantry ingredients (`Remove All` confirmation modal).
  - Intelligent batch merging (`same ingredient + same day + same expiry date + same unit` merges quantity; different day/expiry/unit creates a separate batch).
  - Category- and storage-aware default expiry suggestions with manual override support and expiring-soon indicators.
- **Cook from My Fridge & Recipe Discovery**
  - Normalized ingredient matching compares your pantry against recipes, showing matching ingredients, missing ingredients, and match percentage sorted by relevance.
  - Explore & Community pages with keyword search, category filtering, popularity/likes sorting, and pagination.
  - Save/unsave recipes on a dedicated **Favourites** page and like/unlike community recipes.
- **Recipe Authoring & Direct Cloudinary Image Upload**
  - Create, edit, and delete personal recipes (`public` or `private` visibility).
  - Signed direct-to-Cloudinary image upload (`jpg`, `jpeg`, `png`, `webp`, up to 5 MB) with automatic local disk fallback in development, image URL support, and default SVG fallback.
- **Smart Shopping List & PDF Export**
  - One-click batch addition of missing recipe ingredients without unnecessary duplicates.
  - Check off purchased items, clear completed items, and download a formatted printable checklist PDF (**jsPDF + jsPDF-AutoTable**).
- **Toast Notifications & Responsive UI**
  - Consistent top-right toast notifications (**React Toastify**) across auth, pantry, recipes, favourites, and shopping list actions.
  - Mobile-first responsive design with Framer Motion micro-interactions.
- **Admin Console**
  - Admin-only dashboard (`/admin`) for platform stats, user overview, recipe moderation, and toggling global visibility.
- **Unified Single-Origin Environment Config**
  - Works seamlessly in local split dev (`Vite :5173` → `Express :5000`), combined local Express (`localhost:5000`), and single-project Vercel deployment (`/api/runtime-config.js`) driven by `NODE_ENV`.

---

## 🛠️ Tech Stack

**Frontend**
- React 18 & Vite 5
- React Router v6
- Tailwind CSS & Framer Motion
- Axios (centralized client with JWT & runtime config resolution)
- Lucide React, React Toastify, jsPDF & jsPDF-AutoTable

**Backend**
- Node.js & Express.js
- MongoDB Atlas & Mongoose ODM
- JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`
- Nodemailer (Brevo SMTP), Cloudinary SDK, Multer
- Strict environment-separated CORS & centralized error handling

**Deployment**
- Single-project **Vercel** deployment (`@vercel/node` serverless API + `@vercel/static-build` CDN for `dist/`)

---

## 📂 Project Structure

```text
culinary-compass/
├── backend/
│   ├── api/
│   │   └── index.js                 # Vercel serverless entry point
│   ├── config/
│   │   ├── cloudinary.js            # Signed upload & cleanup helpers
│   │   ├── db.js                    # MongoDB connection manager
│   │   └── expiryConfig.js          # Category/storage shelf-life defaults
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── pantryController.js
│   │   ├── recipeController.js
│   │   └── shoppingListController.js
│   ├── middleware/
│   │   ├── adminMiddleware.js
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── rateLimitMiddleware.js
│   │   └── uploadMiddleware.js
│   ├── models/
│   │   ├── OtpVerification.js
│   │   ├── Pantry.js
│   │   ├── Recipe.js
│   │   ├── ShoppingList.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── pantryRoutes.js
│   │   ├── recipeRoutes.js
│   │   └── shoppingListRoutes.js
│   ├── scripts/
│   │   └── buildFrontend.js         # Builds frontend & syncs to backend/dist
│   ├── services/
│   │   ├── emailService.js          # Brevo SMTP / Nodemailer mailer
│   │   ├── matchingService.js       # Cook from My Fridge matcher
│   │   └── pantryBatchService.js    # Batch creation & deduction logic
│   ├── utils/
│   │   ├── fileCleanup.js
│   │   ├── generateToken.js
│   │   ├── otpHelpers.js
│   │   ├── regexHelpers.js
│   │   ├── seedData.js
│   │   └── seedRunner.js
│   ├── app.js
│   ├── server.js
│   ├── vercel.json
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/              # admin, auth, common, kitchen, recipe, shopping
│   │   ├── context/                 # AuthContext, KitchenContext, ToastContext
│   │   ├── layouts/                 # MainLayout, KitchenLayout
│   │   ├── pages/                   # Public, protected, and admin pages
│   │   ├── services/                # api.js (central Axios + runtime config)
│   │   ├── utils/                   # expirySuggestions, recipeImages, shoppingListPdf
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## ⚙️ Local Setup & Running

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Shams109000/culinary-compass.git
cd culinary-compass

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Backend Environment (`backend/.env`)

Copy [backend/.env.example](backend/.env.example) to `backend/.env` and fill in your credentials:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
FRONTEND_URL=https://your-deployed-domain.vercel.app

# Cloudinary (optional locally; required for production recipe image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Brevo SMTP (required for signup & forgot-password email OTP)
BREVO_SMTP_HOST=smtp-relay.brevo.com
BREVO_SMTP_PORT=587
BREVO_SMTP_USER=your_brevo_smtp_login
BREVO_SMTP_KEY=your_brevo_smtp_key
EMAIL_FROM=your_verified_sender@example.com
EMAIL_FROM_NAME=Culinary Compass

# Optional initial admin seed credentials (required if seeding an empty DB in production)
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=change_this_password
```

*(No `frontend/.env` file is required — `frontend/src/services/api.js` automatically targets `http://localhost:5000/api` in `vite dev` and uses `/api` via `/api/runtime-config.js` when served by Express or Vercel.)*

### 3. Run in Development Mode (Separate Vite + Express)

Start backend (`backend/`):
```bash
npm run dev
```

Start frontend (`frontend/`):
```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`

### 4. Build & Run Combined Production Mode Locally

From `backend/`:
```bash
npm run build
npm start
```

Express serves the built React app and API together at `http://localhost:5000`.

### 5. Optional Database Seeding

From `backend/`:
```bash
npm run seed
```

---

## ☁️ Vercel Deployment (Single Project)

The repository deploys both frontend and backend from `backend/` using [backend/vercel.json](backend/vercel.json):
- `@vercel/node` serves Express routes under `/api/*` and `/uploads/*` via `backend/api/index.js`.
- `@vercel/static-build` runs `npm run vercel-build` (`scripts/buildFrontend.js`) and serves `backend/dist` directly from Vercel's CDN.

**Required Vercel Environment Variables:**
- `NODE_ENV=production`
- `MONGO_URI`
- `JWT_SECRET`
- `FRONTEND_URL` *(e.g. `https://backend-steel-theta-51.vercel.app`)*
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `BREVO_SMTP_USER`, `BREVO_SMTP_KEY`, `EMAIL_FROM` *(optional: `BREVO_SMTP_HOST`, `BREVO_SMTP_PORT`, `EMAIL_FROM_NAME`, `OTP_SECRET`)*

*(In Vercel Project Settings, enable **Include files outside the Root Directory** when Root Directory is set to `backend` so `scripts/buildFrontend.js` can build `../frontend`.)*

---

## 🔌 API Overview

| Group | Base Path | Key Endpoints |
|---|---|---|
| **System** | `/api` | `GET /health`, `GET /runtime-config.js` |
| **Auth & OTP** | `/api/auth` | `POST /signup`, `POST /verify-signup-otp`, `POST /resend-signup-otp`, `POST /login`, `GET /me`, `PUT /profile`, `POST /forgot-password`, `POST /verify-forgot-password-otp`, `POST /resend-forgot-password-otp`, `POST /reset-password` |
| **Recipes** | `/api/recipes` | `GET /`, `POST /`, `GET /from-fridge`, `GET /my`, `GET /favorites`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST/DELETE /:id/like`, `POST/DELETE /:id/favorite`, `GET /upload-signature`, `POST /upload-image` |
| **Pantry** | `/api/pantry` | `GET /`, `POST /`, `DELETE /` (clear all), `PUT /:id`, `DELETE /:id`, `PATCH /:id/adjust`, `POST /consume`, `POST /consume-recipe`, `GET /expiring`, `GET /expiry-config` |
| **Shopping List** | `/api/shopping-list` | `GET /`, `POST /`, `POST /batch`, `PUT /:id`, `DELETE /:id`, `DELETE /completed/clear` |
| **Admin** | `/api/admin` | `GET /stats`, `GET /users`, `GET /recipes`, `DELETE /recipes/:id`, `PATCH /recipes/:id/toggle-global` |

---

## 👨‍💻 Author

**MD Shams Alam Ansari**

- GitHub: [Shams109000](https://github.com/Shams109000)
- Portfolio: [Visit Portfolio](https://shams109000.github.io/portfolio/)

---

⭐ If you find this project useful, consider giving the repository a star!
