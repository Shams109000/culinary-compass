import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useKitchen } from '../../context/KitchenContext';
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
} from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { pantryCount, shoppingCount } = useKitchen();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors duration-200 py-1.5 px-3 rounded-lg ${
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
            className="flex items-center gap-2.5 group focus:outline-none"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-culinary-500 to-culinary-700 flex items-center justify-center text-white shadow-sm shadow-culinary-500/20 group-hover:scale-105 transition-transform duration-200">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-navy-900 block leading-tight">
                CULINARY <span className="text-culinary-600">COMPASS</span>
              </span>
              <span className="text-[10px] font-medium tracking-wider text-slate-500 uppercase block -mt-0.5">
                Smart Pantry & Recipes
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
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
                <NavLink to="/dashboard" className={navLinkClass}>
                  Dashboard
                </NavLink>
              </>
            )}
          </nav>

          {/* Desktop Right CTA / User controls */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {/* Quick Add Recipe button */}
                <Link
                  to="/create-recipe"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                  title="Create Recipe"
                >
                  <PlusCircle className="w-4 h-4 text-culinary-600" />
                  <span>Create Recipe</span>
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
                    <span className="text-sm font-medium text-slate-700 max-w-[100px] truncate">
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

          {/* Mobile menu hamburger button */}
          <div className="md:hidden flex items-center gap-2">
            {isAuthenticated && (
              <Link
                to="/my-kitchen/shopping-list"
                className="relative p-2 text-slate-600"
              >
                <ShoppingBag className="w-5 h-5" />
                {shoppingCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {shoppingCount}
                  </span>
                )}
              </Link>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-6 space-y-2 animate-in slide-in-from-top-2 duration-150">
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
      )}
    </header>
  );
};

export default Navbar;
