import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Sparkles, Refrigerator, ShoppingBag } from 'lucide-react';
import { useKitchen } from '../context/KitchenContext';

const KitchenLayout = () => {
  const { pantryCount, shoppingCount, expiringCount } = useKitchen();

  const tabClass = ({ isActive }) =>
    `flex items-center gap-2 py-3 px-3.5 sm:px-5 border-b-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
      isActive
        ? 'border-culinary-600 text-culinary-700'
        : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
    }`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
      {/* Header Banner */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            My Kitchen Hub
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your digital fridge inventory, discover recipes from your ingredients, and coordinate your grocery list.
          </p>
        </div>

        {/* Quick indicator pills */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="bg-white border border-slate-200/80 px-3.5 py-1.5 rounded-xl shadow-soft flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-culinary-500"></span>
            <span className="text-xs text-slate-500">In Fridge:</span>
            <span className="text-xs font-bold text-navy-900">{pantryCount} items</span>
          </div>

          <div className="bg-white border border-slate-200/80 px-3.5 py-1.5 rounded-xl shadow-soft flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span className="text-xs text-slate-500">To Buy:</span>
            <span className="text-xs font-bold text-navy-900">{shoppingCount} items</span>
          </div>

          {expiringCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-xl shadow-soft flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-600 animate-ping"></span>
              <span className="text-xs font-bold text-amber-900">
                {expiringCount} Expiring Soon
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="border-b border-slate-200 mb-8 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-2 min-w-max">
          <NavLink to="/my-kitchen" end className={tabClass}>
            <Sparkles className="w-4 h-4 text-culinary-600" />
            <span>Cook from My Fridge</span>
          </NavLink>

          <NavLink to="/my-kitchen/fridge" className={tabClass}>
            <Refrigerator className="w-4 h-4 text-sky-600" />
            <span>Digital Fridge ({pantryCount})</span>
          </NavLink>

          <NavLink to="/my-kitchen/shopping-list" className={tabClass}>
            <ShoppingBag className="w-4 h-4 text-amber-600" />
            <span>Shopping List ({shoppingCount})</span>
          </NavLink>
        </div>
      </div>

      {/* Tab Content */}
      <Outlet />
    </div>
  );
};

export default KitchenLayout;
