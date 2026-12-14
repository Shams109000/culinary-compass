import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useKitchen } from '../../context/KitchenContext';
import { useToast } from '../../context/ToastContext';
import {
  Compass,
  Refrigerator,
  ShoppingBag,
  ChefHat,
  User,
  ShieldAlert,
  LogOut,
  Menu,
  X,
  PlusCircle,
  LayoutDashboard,
  Heart,
} from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { pantryCount, shoppingCount } = useKitchen();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const handleLogout = () => {
    try {
      const didLogout = logout();
      if (!didLogout) {
        showToast('Unable to log out. Please try again.', 'error');
        return;
      }
      setUserDropdownOpen(false);
      setMobileMenuOpen(false);
      showToast('You have been logged out successfully.', 'success');
      navigate('/login');
    } catch (err) {
      console.error('Logout failed:', err);
      showToast('Unable to log out. Please try again.', 'error');
    }
  };

  const navLinkClass = ({ isActive }) =>
    `text-xs xl:text-sm font-medium whitespace-nowrap transition-colors duration-200 py-1.5 px-2 xl:px-3 rounded-lg ${
      isActive
        ? 'text-culinary-700 bg-culinary-50 font-semibold'
        : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100/70'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `flex items-center gap-3 text-base font-medium py-2.5 px-3 rounded-xl ${
      isActive
        ? 'text-culinary-700 bg-culinary-50 font-semibold'
        : 'text-slate-600 hover:bg-slate-50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 lg:shrink-0 group focus:outline-none"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-culinary-500 to-culinary-700 flex items-center justify-center text-white shadow-sm shadow-culinary-500/20 shrink-0 group-hover:scale-105 transition-transform duration-200">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] sm:text-lg lg:text-base xl:text-lg font-extrabold tracking-tight text-navy-900 block leading-tight truncate lg:overflow-visible">
                CULINARY <span className="text-culinary-600">COMPASS</span>
              </span>
              <span className="text-[9px] sm:text-[10px] font-medium tracking-wider text-slate-500 uppercase block -mt-0.5 truncate lg:overflow-visible">
                Smart Pantry & Recipes
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/explore" className={navLinkClass}>
              Explore
            </NavLink>
            <NavLink to="/community" className={navLinkClass}>
              Community
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to="/my-kitchen" className={navLinkClass}>
                  <span className="flex items-center gap-1.5">
                    <Refrigerator className="w-4 h-4 text-culinary-600" />
                    My Kitchen
                    {pantryCount > 0 && (
                      <span className="ml-1 bg-culinary-100 text-culinary-800 text-xs px-1.5 py-0.2 rounded-full font-bold">
                        {pantryCount}
                      </span>
                    )}
                  </span>
                </NavLink>
                <NavLink to="/favourites" className={navLinkClass}>
                  <span className="flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-rose-500" />
                    Favourites
                  </span>
                </NavLink>
                <NavLink to="/dashboard" className={navLinkClass}>
                  Dashboard
                </NavLink>
              </>
            )}
          </nav>

          {/* Desktop Right CTA / User controls */}
          <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
            {isAuthenticated ? (
              <>
                {/* Quick Add Recipe button */}
                <Link
                  to="/create-recipe"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 xl:px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap transition"
                  title="Create Recipe"
                >
                  <PlusCircle className="w-4 h-4 text-culinary-600" />
                  <span className="hidden xl:inline">Create Recipe</span>
                  <span className="xl:hidden">Create</span>
                </Link>

                {/* Quick Shopping list pill */}
                <Link
                  to="/my-kitchen/shopping-list"
                  className="relative p-2 rounded-lg text-slate-600 hover:text-navy-900 hover:bg-slate-100 transition"
                  title="Shopping List"
                >
                  <ShoppingBag className="w-5 h-5" />
                  {shoppingCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {shoppingCount}
                    </span>
                  )}
                </Link>

                {/* User Profile dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 py-1 px-2 rounded-xl hover:bg-slate-100 transition border border-transparent focus:border-slate-300"
                  >
                    <div className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                      {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="hidden xl:inline text-sm font-medium text-slate-700 max-w-[100px] truncate">
                      {user?.name?.split(' ')[0]}
                    </span>
                  </button>

                  {userDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="text-sm font-semibold text-navy-900 truncate">{user?.name}</p>
                        <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                        {isAdmin && (
                          <span className="inline-block mt-1 text-[10px] font-bold tracking-wide uppercase px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">
                            Admin
                          </span>
                        )}
                      </div>

                      <Link
                        to="/dashboard"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <LayoutDashboard className="w-4 h-4 text-slate-400" />
                        Dashboard
                      </Link>

                      <Link
                        to="/my-recipes"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <ChefHat className="w-4 h-4 text-slate-400" />
                        My Recipes
                      </Link>

                      <Link
                        to="/favourites"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <Heart className="w-4 h-4 text-rose-500" />
                        Favourite Recipes
                      </Link>

                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <User className="w-4 h-4 text-slate-400" />
                        Profile Settings
                      </Link>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-amber-700 hover:bg-amber-50"
                        >
                          <ShieldAlert className="w-4 h-4 text-amber-600" />
                          Admin Console
                        </Link>
                      )}

                      <div className="border-t border-slate-100 my-1"></div>

                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-left"
                      >
                        <LogOut className="w-4 h-4 text-red-500" />
                        Sign out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 hover:text-navy-900 px-3 py-2 rounded-lg hover:bg-slate-100 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center text-sm font-semibold text-white bg-culinary-600 hover:bg-culinary-700 px-4 py-2 rounded-xl shadow-sm transition active:scale-95"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile & Tablet menu hamburger button */}
          <div className="lg:hidden flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isAuthenticated && (
              <Link
                to="/my-kitchen/shopping-list"
                className="relative p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition"
                aria-label="Shopping List"
              >
                <ShoppingBag className="w-5 h-5" />
                {shoppingCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-amber-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {shoppingCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="lg:hidden overflow-hidden border-b border-slate-200 bg-white"
          >
            <div className="px-4 pt-2 pb-6 space-y-1.5 max-h-[calc(100vh-4rem)] overflow-y-auto">
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                Home
              </NavLink>
              <NavLink
                to="/explore"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                Explore Recipes
              </NavLink>
              <NavLink
                to="/community"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                Community
              </NavLink>

              {isAuthenticated ? (
                <>
                  <div className="border-t border-slate-100 pt-2 my-2"></div>
                  <NavLink
                    to="/my-kitchen"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    <Refrigerator className="w-5 h-5 text-culinary-600" />
                    <span>My Kitchen ({pantryCount} items)</span>
                  </NavLink>
                  <NavLink
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    <LayoutDashboard className="w-5 h-5 text-slate-500" />
                    <span>Dashboard</span>
                  </NavLink>
                  <NavLink
                    to="/create-recipe"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    <PlusCircle className="w-5 h-5 text-culinary-600" />
                    <span>Create Recipe</span>
                  </NavLink>
                  <NavLink
                    to="/my-recipes"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    <ChefHat className="w-5 h-5 text-slate-500" />
                    <span>My Recipes</span>
                  </NavLink>
                  <NavLink
                    to="/favourites"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    <Heart className="w-5 h-5 text-rose-500" />
                    <span>Favourite Recipes</span>
                  </NavLink>
                  <NavLink
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className={mobileNavLinkClass}
                  >
                    <User className="w-5 h-5 text-slate-500" />
                    <span>Profile</span>
                  </NavLink>
                  {isAdmin && (
                    <NavLink
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className={mobileNavLinkClass}
                    >
                      <ShieldAlert className="w-5 h-5 text-amber-600" />
                      <span className="text-amber-700 font-medium">Admin Console</span>
                    </NavLink>
                  )}
                  <div className="border-t border-slate-100 pt-2 my-2"></div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 text-base font-medium py-2.5 px-3 rounded-xl text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <div className="pt-4 flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-xl bg-culinary-600 font-semibold text-white hover:bg-culinary-700 shadow-sm"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
