import React from 'react';
import { Plus, Minus, Trash2, Edit2, Calendar, AlertTriangle } from 'lucide-react';

const PantryItemRow = ({ item, onAdjust, onDelete, onEdit }) => {
  const getExpiryBadge = () => {
    if (!item.expiryDate) return null;

    if (item.expiryStatus === 'expired') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
          <AlertTriangle className="w-3 h-3" />
          Expired
        </span>
      );
    }

    if (item.expiryStatus === 'expiring-soon') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 animate-pulse">
          <AlertTriangle className="w-3 h-3" />
          Expiring in {item.daysLeft} {item.daysLeft === 1 ? 'day' : 'days'}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
        <Calendar className="w-3 h-3 text-slate-400" />
        {item.daysLeft} days left
      </span>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 transition">
      {/* Left Details */}
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-culinary-50 text-culinary-700 flex items-center justify-center font-bold text-sm shrink-0 uppercase">
          {item.ingredient.slice(0, 2)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-base font-bold text-navy-900 capitalize break-words">
              {item.ingredient}
            </h4>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              {item.category}
            </span>
            {getExpiryBadge()}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Current Stock: <span className="font-semibold text-slate-700">{item.quantity} {item.unit}</span>
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
        {/* Quick Quantity Counter */}
        <div className="flex items-center bg-slate-50 rounded-xl border border-slate-200/80 p-1">
          <button
            type="button"
            onClick={() => onAdjust(item._id, -1)}
            className="p-1.5 sm:p-1 rounded-lg hover:bg-white text-slate-600 hover:text-navy-900 transition"
            title="Decrease by 1"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-2.5 text-xs font-bold text-navy-900 min-w-[28px] text-center">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => onAdjust(item._id, 1)}
            className="p-1.5 sm:p-1 rounded-lg hover:bg-white text-slate-600 hover:text-navy-900 transition"
            title="Increase by 1"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {/* Edit */}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="p-2.5 sm:p-2 rounded-xl text-slate-400 hover:text-culinary-600 hover:bg-culinary-50 transition"
              title="Edit ingredient"
              aria-label={`Edit ${item.ingredient}`}
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}

          {/* Delete */}
          <button
            type="button"
            onClick={() => onDelete(item._id)}
            className="p-2.5 sm:p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
            title="Remove from kitchen"
            aria-label={`Delete ${item.ingredient}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PantryItemRow;
