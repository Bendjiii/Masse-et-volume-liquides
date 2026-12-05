import React from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { Tooltip } from './Tooltip';

interface HeaderProps {
  onReset: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onReset,
  isFullscreen,
  onToggleFullscreen,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div
        className={`${
          isFullscreen ? 'w-full h-12' : 'max-w-[1380px] mx-auto h-16'
        } px-4 sm:px-6 flex items-center justify-between gap-8`}
      >
        <div className="flex items-center gap-4 shrink-0">
          <Tooltip
            content={
              isFullscreen
                ? 'Quitter le mode plein écran (Échap).'
                : 'Afficher la paillasse en plein écran.'
            }
            position="bottom"
          >
            <button
              type="button"
              onClick={onToggleFullscreen}
              className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFullscreen
                  ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isFullscreen ? 'Quitter plein écran' : 'Plein écran'}</span>
            </button>
          </Tooltip>

          <a
            href="#paillasse"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Labo Masse &amp; Volume
          </a>
        </div>

        {!isFullscreen && (
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#paillasse"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Paillasse
            </a>
            <a
              href="#protocole"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Protocole
            </a>
            <a
              href="#tableaux"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tableaux
            </a>
          </nav>
        )}

        <div className="flex items-center gap-3 shrink-0">
          <Tooltip
            content="Remet la balance à zéro, vide l'éprouvette et réinitialise les tableaux."
            position="bottom"
          >
            <button
              type="button"
              onClick={onReset}
              className={`${
                isFullscreen ? 'px-3 py-1.5' : 'px-4 py-2'
              } text-xs sm:text-sm font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 transition-colors cursor-pointer whitespace-nowrap shrink-0`}
            >
              Nouvelle expérience
            </button>
          </Tooltip>
        </div>
      </div>
    </header>
  );
};
