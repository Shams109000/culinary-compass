import React, { useState } from 'react';
import {
  Plus,
  Minus,
  Trash2,
  Edit2,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Utensils,
  Layers,
} from 'lucide-react';
import { formatCalendarDate } from '../../utils/expirySuggestions';

const getStatusBadgeClasses = (expiryStatus) => {
  if (expiryStatus === 'expired') {
    return {
      pill: 'bg-rose-100 text-rose-800 border-rose-200',
      dot: 'bg-rose-500',
      Icon: AlertTriangle,
    };
  }
  if (expiryStatus === 'expiring-soon') {
    return {
      pill: 'bg-amber-100 text-amber-900 border-amber-200',
      dot: 'bg-amber-500',
      Icon: AlertTriangle,
    };
  }
  return {
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
  };
};

const STORAGE_LABELS = {
  refrigerated: 'Fridge',
  frozen: 'Frozen',
  room_temp: 'Room Temp',
};

const PantryGroupCard = ({
  group,
  onAdjustBatch,
  onEditBatch,
  onDeleteBatch,
  onConsumeIngredient,
}) => {
  const [expanded, setExpanded] = useState(
    group.totalBatches > 1 || group.worstStatus !== 'fresh'
  );

  const headerStyle = getStatusBadgeClasses(group.worstStatus);
  const HeaderIcon = headerStyle.Icon;

  const formattedTotal = group.totalsByUnit
    .map((t) => `${t.totalQuantity} ${t.unit}`)
    .join(' • ');

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft overflow-hidden transition hover:border-slate-300">
      {/* Ingredient Group Header */}
      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-culinary-50 text-culinary-700 flex items-center justify-center font-bold text-sm shrink-0 uppercase">
            {group.ingredient.slice(0, 2)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-base font-bold text-navy-900 capitalize break-words">
                {group.ingredient}
              </h4>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {group.category}
              </span>
              {group.earliestExpiry && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border ${headerStyle.pill}`}
                >
                  <HeaderIcon className="w-3 h-3" />
                  <span>{group.earliestExpiry.expiryLabel}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500">
              <span>
                Total Quantity:{' '}
                <strong className="text-navy-900">{formattedTotal}</strong>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Layers className="w-3 h-3 text-slate-400" />
                {group.totalBatches} {group.totalBatches === 1 ? 'batch' : 'batches'}
              </span>
            </div>
          </div>
        </div>

        {/* Group Actions */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
          {group.batches.length === 1 && onEditBatch && (
            <button
              type="button"
              onClick={() => onEditBatch(group.batches[0])}
              className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-slate-50 hover:bg-culinary-50 text-slate-600 hover:text-culinary-700 border border-slate-200/80 hover:border-culinary-200 text-xs font-semibold transition active:scale-95"
              title={`Edit ${group.ingredient}`}
              aria-label={`Edit ${group.ingredient}`}
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onConsumeIngredient(group)}
            className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-culinary-50 hover:bg-culinary-100 text-culinary-700 border border-culinary-200/80 text-xs font-bold transition active:scale-95"
            title="Consume ingredient (earliest expiry first)"
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Consume</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-3 py-2 sm:py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80 text-xs font-semibold transition"
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Hide Batches' : 'Show Batches'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Individual Batches */}
      {expanded && (
        <div className="bg-slate-50/70 border-t border-slate-100 px-3 sm:px-4 py-3 space-y-2.5">
          {group.batches.map((batch, index) => {
            const style = getStatusBadgeClasses(batch.expiryStatus);
            const StatusIcon = style.Icon;

            return (
              <div
                key={batch._id}
                className="bg-white rounded-xl border border-slate-200/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-navy-900 text-white">
                      Batch {index + 1}
                    </span>

                    <span className="text-xs font-bold text-navy-900">
                      {batch.quantity} {batch.unit}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border ${style.pill}`}
                    >
                      <StatusIcon className="w-3 h-3" />
                      <span>{batch.expiryLabel}</span>
                    </span>

                    {batch.storageType && batch.storageType !== 'refrigerated' && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                        {STORAGE_LABELS[batch.storageType] || batch.storageType}
                      </span>
                    )}

                    {batch.isOpened && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        Opened
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      Added {formatCalendarDate(batch.addedDate)}
                    </span>
                    <span>•</span>
                    <span>
                      Expires{' '}
                      <strong className="text-slate-700">
                        {batch.expiryDateKey
                          ? formatCalendarDate(batch.expiryDateKey)
                          : 'Not set'}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Per-batch controls */}
                <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                  <div className="flex items-center bg-slate-50 rounded-xl border border-slate-200/80 p-0.5">
                    <button
                      type="button"
                      onClick={() => onAdjustBatch(batch._id, -1)}
                      className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-navy-900 transition"
                      title="Decrease batch quantity by 1"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 text-xs font-bold text-navy-900 min-w-[28px] text-center">
                      {batch.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdjustBatch(batch._id, 1)}
                      className="p-1.5 rounded-lg hover:bg-white text-slate-600 hover:text-navy-900 transition"
                      title="Increase batch quantity by 1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditBatch(batch)}
                      className="p-2 rounded-xl text-slate-400 hover:text-culinary-600 hover:bg-culinary-50 transition"
                      title={`Edit Batch ${index + 1}`}
                      aria-label={`Edit ${group.ingredient} Batch ${index + 1}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBatch(batch._id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title={`Delete Batch ${index + 1}`}
                      aria-label={`Delete ${group.ingredient} Batch ${index + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PantryGroupCard;
