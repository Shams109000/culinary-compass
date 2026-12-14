import React from 'react';
import { Routes, Route } from 'react-router-dom';

// Layouts
import MainLayout from './layouts/MainLayout';
import KitchenLayout from './layouts/KitchenLayout';

// Common Route Guards
import ProtectedRoute from './components/common/ProtectedRoute';
import AdminRoute from './components/common/AdminRoute';

// Public Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ExplorePage from './pages/ExplorePage';
import RecipeDetailsPage from './pages/RecipeDetailsPage';
import CommunityPage from './pages/CommunityPage';

// Authenticated Pages
import DashboardPage from './pages/DashboardPage';
import MyKitchenPage from './pages/MyKitchenPage';
import FridgePage from './pages/FridgePage';
import ShoppingListPage from './pages/ShoppingListPage';
import MyRecipesPage from './pages/MyRecipesPage';
import FavouriteRecipesPage from './pages/FavouriteRecipesPage';
import CreateRecipePage from './pages/CreateRecipePage';
import EditRecipePage from './pages/EditRecipePage';
import ProfilePage from './pages/ProfilePage';

// Admin Pages
import AdminDashboardPage from './pages/AdminDashboardPage';

// Not Found
import NotFoundPage from './pages/NotFoundPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        {/* Public Routes */}
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="recipe/:id" element={<RecipeDetailsPage />} />
        <Route path="community" element={<CommunityPage />} />

        {/* Authenticated Dashboard */}
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Authenticated My Kitchen with nested sub-tabs */}
        <Route
          path="my-kitchen"
          element={
            <ProtectedRoute>
              <KitchenLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<MyKitchenPage />} />
          <Route path="fridge" element={<FridgePage />} />
          <Route path="shopping-list" element={<ShoppingListPage />} />
        </Route>

        {/* Authenticated Personal Recipes & Profile */}
        <Route
          path="my-recipes"
          element={
            <ProtectedRoute>
              <MyRecipesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="favourites"
          element={
            <ProtectedRoute>
              <FavouriteRecipesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="create-recipe"
          element={
            <ProtectedRoute>
              <CreateRecipePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="edit-recipe/:id"
          element={
            <ProtectedRoute>
              <EditRecipePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="admin"
          element={
            <AdminRoute>
              <AdminDashboardPage />
            </AdminRoute>
          }
        />

        {/* 404 Catch-all */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
