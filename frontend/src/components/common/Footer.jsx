import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Heart, Github, Sparkles } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-navy-950 text-slate-400 border-t border-navy-900 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand Col */}
          <div className="sm:col-span-2 md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-culinary-500 flex items-center justify-center text-white">
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                CULINARY <span className="text-culinary-400">COMPASS</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Smart Pantry & Recipe Discovery System. Cook smarter, reduce food waste, and discover delicious recipes with ingredients you already have.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-navy-900 border border-navy-800 text-xs text-culinary-300">
              <Sparkles className="w-3.5 h-3.5 text-culinary-400" />
              <span>Full-Stack MERN Architecture</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/explore" className="hover:text-white transition">
                  Browse Recipes
                </Link>
              </li>
              <li>
                <Link to="/my-kitchen" className="hover:text-white transition">
                  Cook from Fridge
                </Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-white transition">
                  Community Feed
                </Link>
              </li>
              <li>
                <Link to="/my-kitchen/shopping-list" className="hover:text-white transition">
                  Smart Shopping List
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-4">
              Kitchen Hub
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/dashboard" className="hover:text-white transition">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/my-kitchen/fridge" className="hover:text-white transition">
                  Digital Fridge
                </Link>
              </li>
              <li>
                <Link to="/create-recipe" className="hover:text-white transition">
                  Submit a Recipe
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition">
                  Account Settings
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 sm:mt-12 pt-6 sm:pt-8 border-t border-navy-900/80 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs text-slate-500 text-center sm:text-left">
          <p>© {new Date().getFullYear()} Culinary Compass. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Built with modern organic minimalism & full-stack excellence.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
