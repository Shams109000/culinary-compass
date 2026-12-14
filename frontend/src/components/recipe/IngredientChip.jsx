import React from 'react';
import { Check, Plus, AlertCircle } from 'lucide-react';

const IngredientChip = ({
  name,
  quantity,
  unit,
  inPantry = false,
  pantryQuantity,
  pantryUnit,
  onAddClick,
}) => {
  return (
    <div
      className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 p-3 rounded-xl border transition ${
        inPantry
          ? 'bg-emerald-50/70 border-emerald-200/90 text-emerald-950'
          : 'bg-amber-50/60 border-amber-200/80 text-amber-950'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
            inPantry
              ? 'bg-emerald-600 text-white'
              : 'bg-amber-500 text-white'
          }`}
        >
          {inPantry ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold capitalize break-words">{name}</p>
          <p className="text-xs opacity-75 break-words">
            Requires: {quantity} {unit}
            {inPantry && pantryQuantity !== null && (
              <span className="ml-1 text-emerald-700 font-medium">
                (In fridge: {pantryQuantity} {pantryUnit})
              </span>
            )}
          </p>
        </div>
      </div>

      {!inPantry && onAddClick && (
        <button
          type="button"
          onClick={onAddClick}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-200/60 hover:bg-amber-200 text-amber-900 flex items-center gap-1 transition active:scale-95 shrink-0"
          title="Add to shopping list"
        >
          <Plus className="w-3 h-3" />
          <span>Need this</span>
        </button>
      )}
    </div>
  );
};

export default IngredientChip;
