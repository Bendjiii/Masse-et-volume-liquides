import React from 'react';
import { Check } from 'lucide-react';
import { Tooltip } from './Tooltip';

interface ProtocolRibbonProps {
  scaleOn: boolean;
  cylinderOnScale: boolean;
  isProperlyTared: boolean;
  volumeMl: number;
  hasRecordedCurrent: boolean;
  compact?: boolean;
}

export const ProtocolRibbon: React.FC<ProtocolRibbonProps> = ({
  scaleOn,
  cylinderOnScale,
  isProperlyTared,
  volumeMl,
  hasRecordedCurrent,
  compact = false,
}) => {
  const step1Done = scaleOn;
  const step2Done = scaleOn && cylinderOnScale;
  const step3Done = scaleOn && cylinderOnScale && isProperlyTared;
  const step4Done = step3Done && volumeMl > 0;
  const step5Done = step4Done && hasRecordedCurrent;

  const activeStep = !step1Done
    ? 1
    : !step2Done
      ? 2
      : !step3Done
        ? 3
        : !step4Done
          ? 4
          : 5;

  const steps = [
    {
      num: 1,
      title: 'Allumer la balance.',
      tip: "Appuyez sur le bouton ON/OFF de la balance ou sur « 1. Allumer la balance ».",
      done: step1Done,
      highlightOrange: false,
    },
    {
      num: 2,
      title: "Placer l'éprouvette graduée sur la balance.",
      tip: "Cliquez sur l'éprouvette vide (58,7 g) pour la poser au centre du plateau.",
      done: step2Done,
      highlightOrange: false,
    },
    {
      num: 3,
      title: 'Tarer la balance.',
      tip: "Appuyez sur TARE pour remettre l'affichage à 0,0 g sans tenir compte du poids de l'éprouvette.",
      done: step3Done,
      highlightOrange: true,
    },
    {
      num: 4,
      title: "Verser le volume du liquide à étudier dans l'éprouvette graduée.",
      tip: "Choisissez le liquide, versez le volume voulu puis lisez la graduation au bas du ménisque.",
      done: step4Done,
      highlightOrange: false,
    },
    {
      num: 5,
      title: 'Relever la masse.',
      tip: "Lisez la masse en grammes sur l'écran LCD et cliquez sur « 5. Relever la masse ».",
      done: step5Done,
      highlightOrange: false,
    },
  ];

  return (
    <section
      id="protocole"
      aria-label="Protocole expérimental"
      className={`bg-white border border-slate-200 rounded-xl ${
        compact ? 'p-2 shrink-0' : 'p-4 sm:p-5'
      }`}
    >
      {!compact && (
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Protocole expérimental en 5 étapes
          </h2>
          <span className="text-xs text-slate-500">
            Étape actuelle : {activeStep} sur 5
          </span>
        </div>
      )}

      <ol
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 ${
          compact ? 'gap-2' : 'gap-3'
        }`}
      >
        {steps.map((step) => {
          const isActive = activeStep === step.num && !step.done;
          return (
            <li key={step.num} className="flex">
              <Tooltip content={step.tip} position="bottom" className="w-full">
                <div
                  tabIndex={0}
                  className={`w-full flex items-center gap-2 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                    compact ? 'px-2 py-1.5' : 'items-start p-2.5 gap-2.5'
                  } ${
                    step.done
                      ? 'bg-emerald-50/70 border-emerald-200 text-slate-800'
                      : isActive
                        ? step.highlightOrange
                          ? 'bg-amber-50 border-amber-300 text-slate-900'
                          : 'bg-sky-50/70 border-sky-300 text-slate-900'
                        : 'bg-slate-50/60 border-slate-200 text-slate-600'
                  }`}
                >
                  <span
                    className={`rounded-full flex items-center justify-center font-bold shrink-0 ${
                      compact ? 'w-5 h-5 text-[11px]' : 'mt-0.5 w-6 h-6 text-xs'
                    } ${
                      step.done
                        ? 'bg-emerald-700 text-white'
                        : isActive
                          ? step.highlightOrange
                            ? 'bg-amber-600 text-white'
                            : 'bg-sky-700 text-white'
                          : 'bg-emerald-700/15 text-emerald-800'
                    }`}
                  >
                    {step.done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : step.num}
                  </span>
                  <span
                    className={`font-medium ${
                      compact
                        ? 'text-[11px] leading-tight'
                        : 'text-xs sm:text-[13px] leading-snug'
                    }`}
                  >
                    {step.highlightOrange ? (
                      <>
                        <span className="font-bold text-amber-600">Tarer</span> la balance.
                      </>
                    ) : (
                      step.title
                    )}
                  </span>
                </div>
              </Tooltip>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
