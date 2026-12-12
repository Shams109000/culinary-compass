# 🍽️ Culinary Compass
### Smart Pantry & Recipe Discovery System

Culinary Compass is a MERN-stack web application designed to help users manage their pantry ingredients, discover recipes, and plan meals efficiently. It helps users decide what to cook based on the ingredients they already have.

Its key feature, **"Cook from My Fridge"**, analyzes available pantry ingredients and suggests suitable recipes while identifying missing ingredients.

## ✨ Features

- **User Authentication:** Secure user registration and login.
- **Smart Pantry Management:** Add, update, delete, and manage available ingredients.
- **Recipe Discovery:** Browse and explore different recipes.
- **Cook from My Fridge:** Discover recipes based on ingredients available in your pantry.
- **Missing Ingredients:** Identify ingredients required to prepare a selected recipe.
- **Shopping List:** Add and manage missing ingredients for shopping.
- **Recipe Management:** View recipe details, ingredients, and preparation instructions.
- **Role-Based Access:** Manage user permissions and access based on roles.

## 🛠️ Tech Stack

**Frontend**
- React.js
- JavaScript
- HTML5 & CSS3
- Bootstrap / Material UI

**Backend**
- Node.js
- Express.js
- RESTful APIs
- JWT Authentication

**Database**
- MongoDB
- MongoDB Atlas
- Mongoose

**Development Tools**
- Git & GitHub
- VS Code
- Postman

## 📂 Project Structure

```text
culinary-compass/
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── ...
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── utils/
│   ├── package.json
│   └── ...
│
└── README.md
```

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd culinary-compass
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory and configure your environment variables according to your backend configuration.

Example:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend and backend will run on their respective development ports.

*Note: Adjust environment variable names and commands according to your actual project configuration.*

## 🚀 Core Functionality

### Cook from My Fridge

The system compares the ingredients available in the user's pantry with the ingredients required by different recipes.

It helps users:
- Find recipes using available ingredients.
- Identify missing ingredients.
- Reduce unnecessary food purchases.
- Prepare meals more efficiently.

### Smart Shopping List

Users can add missing ingredients to their shopping list and manage the items they need to purchase.

## 🎯 Project Objective

The primary objective of Culinary Compass is to reduce food waste, simplify meal planning, and make better use of available pantry ingredients through an intelligent recipe discovery system.

## 🔮 Future Enhancements

- Mobile OTP verification.
- Personalized recipe recommendations.
- Recipe ratings and reviews.
- Ingredient expiry notifications.
- Advanced nutritional information.
- AI-powered recipe suggestions.

## 👨‍💻 Author

**MD Shams Alam Ansari**

- GitHub: [Shams109000](https://github.com/Shams109000)
- Portfolio: [Visit Portfolio](https://shams109000.github.io/portfolio/)

---

⭐ If you find this project interesting, consider giving the repository a star!
