import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-3xl bg-culinary-50 text-culinary-600 flex items-center justify-center mb-4">
        <Compass className="w-8 h-8" />
      </div>
      <h1 className="text-4xl font-black text-navy-900 tracking-tight mb-2">404</h1>
      <h2 className="text-lg font-bold text-slate-700 mb-2">Recipe or Page Not Found</h2>
      <p className="text-xs text-slate-500 max-w-sm mb-6">
        The culinary destination you are looking for might have been moved or removed from our menu.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white text-xs font-bold shadow-soft transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Home</span>
      </Link>
    </div>
  );
};

export default NotFoundPage;
