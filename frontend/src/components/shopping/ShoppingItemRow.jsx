import React from 'react';
import { Check, Trash2 } from 'lucide-react';

const ShoppingItemRow = ({ item, onToggle, onDelete }) => {
  return (
    <div
      className={`bg-white rounded-2xl border p-4 shadow-soft flex items-center justify-between gap-3 transition ${
        item.completed
          ? 'bg-slate-50/60 border-slate-200/60 opacity-60'
          : 'border-slate-200/90 hover:border-slate-300'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Custom Round Checkbox */}
        <button
          type="button"
          onClick={() => onToggle(item._id, !item.completed)}
          aria-label={item.completed ? `Mark ${item.ingredient} as pending` : `Mark ${item.ingredient} as purchased`}
          className={`w-7 h-7 sm:w-6 sm:h-6 rounded-full border flex items-center justify-center shrink-0 transition active:scale-90 ${
            item.completed
              ? 'bg-culinary-600 border-culinary-600 text-white'
              : 'border-slate-300 hover:border-culinary-500 bg-white'
          }`}
        >
          {item.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </button>

        <div className="min-w-0 flex-1">
          <span
            className={`text-sm font-semibold capitalize block break-words ${
              item.completed ? 'line-through text-slate-400' : 'text-navy-900'
            }`}
          >
            {item.ingredient}
          </span>
          <span className="text-xs text-slate-500">
            Quantity: {item.quantity} {item.unit}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDelete(item._id)}
        className="p-2.5 sm:p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition shrink-0"
        title="Delete item"
        aria-label={`Delete ${item.ingredient}`}
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
};

export default ShoppingItemRow;
