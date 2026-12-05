import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Trash2 } from 'lucide-react';
import { LIQUIDS, formatFr } from '../data/liquids';
import {
  LiquidId,
  MeasurementEntry,
  WorksheetSlotId,
  WorksheetState,
} from '../types/lab';
import { Tooltip } from './Tooltip';

interface WorksheetPanelProps {
  worksheet: WorksheetState;
  onUpdateSlot: (slotId: WorksheetSlotId, rawValue: string) => void;
  onVerifySlot: (slotId: WorksheetSlotId) => void;
  measurements: MeasurementEntry[];
  onDeleteMeasurement: (id: string) => void;
  onClearMeasurements: () => void;
  tareWarning: string | null;
  onDismissWarning: () => void;
  compact?: boolean;
}

interface TableBlockProps {
  title: string;
  liquidId: LiquidId;
  slots: { slotId: WorksheetSlotId; volumeMl: number }[];
  worksheet: WorksheetState;
  onUpdateSlot: (slotId: WorksheetSlotId, rawValue: string) => void;
  onVerifySlot: (slotId: WorksheetSlotId) => void;
  compact?: boolean;
}

const WorksheetTableBlock: React.FC<TableBlockProps> = ({
  title,
  slots,
  worksheet,
  onUpdateSlot,
  onVerifySlot,
  compact = false,
}) => {
  return (
    <div className="overflow-hidden border border-slate-300 rounded-lg shrink-0">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-sky-100/90 text-slate-900">
            <th
              scope="col"
              className={`border-b border-r border-slate-300 text-center font-bold ${
                compact ? 'w-16 px-2 py-1 text-xs' : 'w-24 px-3 py-2'
              }`}
              rowSpan={1}
            >
              Liquide
            </th>
            <th
              scope="col"
              className={`border-b border-r border-slate-300 text-center font-bold ${
                compact ? 'px-2 py-1 text-xs' : 'px-3 py-2'
              }`}
            >
              Volume (mL)
            </th>
            <th
              scope="col"
              className={`border-b border-slate-300 text-center font-bold ${
                compact ? 'px-2 py-1 text-xs' : 'px-3 py-2'
              }`}
            >
              Masse (g)
            </th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot, index) => {
            const record = worksheet[slot.slotId];
            return (
              <tr key={slot.slotId} className="bg-white">
                {index === 0 && (
                  <th
                    scope="rowgroup"
                    rowSpan={slots.length}
                    className={`bg-sky-100/90 border-r border-slate-300 text-center font-bold text-slate-900 align-middle ${
                      compact ? 'px-2 py-1.5 text-xs' : 'px-3 py-3'
                    }`}
                  >
                    {title}
                  </th>
                )}
                <td
                  className={`border-r border-slate-300 px-2.5 ${
                    compact ? 'py-1' : 'py-2'
                  } ${index === 0 ? 'border-b border-slate-300' : ''}`}
                >
                  <div className="relative flex items-center bg-slate-50 border border-slate-200 rounded px-2.5 py-1">
                    <input
                      type="text"
                      readOnly
                      aria-label={`Volume imposé pour ${title} : ${slot.volumeMl} mL`}
                      value={slot.volumeMl}
                      className="w-full min-w-0 bg-transparent text-right pr-7 font-mono tabular-nums text-sm font-medium text-slate-800 focus:outline-none cursor-default"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-500"
                    >
                      mL
                    </span>
                  </div>
                </td>
                <td
                  className={`px-2.5 ${compact ? 'py-1' : 'py-2'} ${
                    index === 0 ? 'border-b border-slate-300' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`Masse en grammes pour ${slot.volumeMl} mL de ${title}`}
                        placeholder="—"
                        value={record.value}
                        onChange={(e) => onUpdateSlot(slot.slotId, e.target.value)}
                        onBlur={() => {
                          if (record.value.trim()) onVerifySlot(slot.slotId);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') onVerifySlot(slot.slotId);
                        }}
                        className={`w-full min-w-0 pl-2.5 pr-7 py-1 text-right font-mono tabular-nums text-sm rounded border focus:outline-none focus:ring-2 ${
                          record.verified === 'correct'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 focus:ring-emerald-200'
                            : record.verified === 'untared' ||
                                record.verified === 'mismatch'
                              ? 'bg-amber-50 border-amber-300 text-amber-900 focus:ring-amber-200'
                              : 'bg-slate-50 border-slate-200 text-slate-900 focus:ring-sky-200'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold ${
                          record.verified === 'correct'
                            ? 'text-emerald-700'
                            : record.verified === 'untared' ||
                                record.verified === 'mismatch'
                              ? 'text-amber-700'
                              : 'text-slate-500'
                        }`}
                      >
                        g
                      </span>
                    </div>
                    {record.verified === 'correct' && (
                      <Tooltip content="Mesure exacte !" position="left">
                        <span tabIndex={0} className="inline-flex">
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-700 shrink-0"
                            aria-label="Mesure exacte"
                          />
                        </span>
                      </Tooltip>
                    )}
                    {(record.verified === 'untared' ||
                      record.verified === 'mismatch') && (
                      <Tooltip
                        content={
                          record.verified === 'untared'
                            ? "Cette masse inclut les 58,7 g de l'éprouvette vide. Pensez à tarer."
                            : 'Valeur inattendue : vérifiez le volume versé et la tare.'
                        }
                        position="left"
                      >
                        <span tabIndex={0} className="inline-flex">
                          <AlertTriangle
                            className="w-4 h-4 text-amber-600 shrink-0"
                            aria-label="Valeur à vérifier"
                          />
                        </span>
                      </Tooltip>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export const WorksheetPanel: React.FC<WorksheetPanelProps> = ({
  worksheet,
  onUpdateSlot,
  onVerifySlot,
  measurements,
  onDeleteMeasurement,
  onClearMeasurements,
  tareWarning,
  onDismissWarning,
  compact = false,
}) => {
  const hasUntared = Object.values(worksheet).some((r) => r.verified === 'untared');
  const hasMismatch = Object.values(worksheet).some((r) => r.verified === 'mismatch');

  return (
    <section
      id="tableaux"
      aria-label="Tableaux de mesures"
      className={`bg-white border border-slate-200 rounded-xl ${
        compact
          ? 'flex-1 min-h-0 p-3 flex flex-col gap-2.5 overflow-hidden'
          : 'p-4 sm:p-6 space-y-5'
      }`}
    >
      <div className="space-y-1 shrink-0">
        <div className="flex items-center gap-2">
          <h2
            className={`font-bold text-slate-900 ${
              compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
            Tableaux de mesures
          </h2>
          <Tooltip
            content="Saisissez la masse lue en grammes (ex : 7,8) et validez avec Entrée, ou cliquez sur « 5. Relever la masse » sur la paillasse."
            position="bottom"
          >
            <button
              type="button"
              aria-label="Aide sur les tableaux de mesures"
              className="text-slate-400 hover:text-slate-700 transition-colors cursor-help"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
        {!compact && (
          <p className="text-xs sm:text-sm text-slate-600">
            Relevez automatiquement avec le bouton de la paillasse ou saisissez vos valeurs en grammes.
          </p>
        )}
      </div>

      {tareWarning && (
        <div
          role="alert"
          className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start justify-between gap-2 shrink-0"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{tareWarning}</span>
          </div>
          <button
            type="button"
            onClick={onDismissWarning}
            className="text-amber-700 hover:text-amber-900 font-semibold shrink-0 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      <div className={`${compact ? 'space-y-2.5 shrink-0' : 'space-y-4'}`}>
        <WorksheetTableBlock
          title="Eau"
          liquidId="eau"
          slots={[
            { slotId: 'eau-10', volumeMl: 10 },
            { slotId: 'eau-50', volumeMl: 50 },
          ]}
          worksheet={worksheet}
          onUpdateSlot={onUpdateSlot}
          onVerifySlot={onVerifySlot}
          compact={compact}
        />

        <WorksheetTableBlock
          title="Huile"
          liquidId="huile"
          slots={[
            { slotId: 'huile-10', volumeMl: 10 },
            { slotId: 'huile-50', volumeMl: 50 },
          ]}
          worksheet={worksheet}
          onUpdateSlot={onUpdateSlot}
          onVerifySlot={onVerifySlot}
          compact={compact}
        />

        {hasUntared && (
          <p className="text-xs text-amber-800">
            Attention : une valeur inclut la masse de l&apos;éprouvette vide (58,7 g). Tarez la balance avant de verser.
          </p>
        )}
        {hasMismatch && !hasUntared && (
          <p className="text-xs text-amber-800">
            Vérifiez la graduation versée et la tare de la balance pour la cellule signalée.
          </p>
        )}
      </div>

      {/* Extra Measurements Log */}
      <div
        className={`border-t border-slate-200 ${
          compact
            ? 'pt-2.5 flex-1 min-h-0 flex flex-col gap-2'
            : 'pt-4 space-y-3'
        }`}
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <h3 className="text-xs sm:text-sm font-semibold text-slate-900">
            Journal des expériences ({measurements.length})
          </h3>
          {measurements.length > 0 && (
            <button
              type="button"
              onClick={onClearMeasurements}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Effacer le journal
            </button>
          )}
        </div>

        {measurements.length === 0 ? (
          <p className="text-xs text-slate-500 py-3 px-2 text-center border border-dashed border-slate-200 rounded-lg">
            Aucune mesure enregistrée pour l&apos;instant. Cliquez sur « 5. Relever la masse » après avoir versé un liquide.
          </p>
        ) : (
          <div
            className={`overflow-y-auto border border-slate-200 rounded-lg ${
              compact ? 'flex-1 min-h-0' : 'max-h-60'
            }`}
          >
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 sticky top-0">
                <tr className="border-b border-slate-200">
                  <th scope="col" className="px-2.5 py-2 text-left font-semibold">
                    Liquide
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">
                    Volume
                  </th>
                  <th scope="col" className="px-2 py-2 text-right font-semibold">
                    Masse
                  </th>
                  <th scope="col" className="w-8 px-1 py-2">
                    <span className="sr-only">Supprimer</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {measurements.map((m) => {
                  const liq = LIQUIDS[m.liquidId];
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/70">
                      <td className="px-2.5 py-2 font-medium text-slate-800">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: liq.chartColor }}
                            aria-hidden="true"
                          />
                          <span>{liq.shortName}</span>
                        </span>
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums text-slate-700">
                        {formatFr(m.volumeMl, 1)} mL
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatFr(m.displayedMassG, 1)} g
                        {!m.wasTaredProperly && (
                          <span className="text-amber-600 ml-1" title="Balance non tarée">
                            *
                          </span>
                        )}
                      </td>
                      <td className="px-1 py-2 text-center">
                        <Tooltip content="Supprimer cette mesure" position="left">
                          <button
                            type="button"
                            onClick={() => onDeleteMeasurement(m.id)}
                            aria-label={`Supprimer la mesure de ${liq.shortName}`}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </Tooltip>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
