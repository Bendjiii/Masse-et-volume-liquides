import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Droplets,
  Eye,
  EyeOff,
  Power,
  RotateCcw,
  Scale,
} from 'lucide-react';
import {
  CYLINDER_MAX_VOLUME_ML,
  LIQUIDS,
  LIQUID_ORDER,
  formatFr,
} from '../data/liquids';
import { LiquidId } from '../types/lab';
import { Tooltip } from './Tooltip';

const LIQUID_TIPS: Record<LiquidId, string> = {
  eau: 'Eau pure : liquide incolore de référence. Observez le ménisque concave.',
  huile: 'Huile : liquide jaune doré. Comparez sa masse avec celle de l’eau.',
  ethanol: 'Éthanol : alcool léger et fluide.',
  eau_salee: 'Eau salée : eau chargée en sel dissous.',
  glycerine: 'Glycérine : liquide épais et visqueux.',
  sirop: 'Sirop de grenadine : liquide sucré dense.',
};

interface LabBenchProps {
  selectedLiquid: LiquidId;
  onSelectLiquid: (id: LiquidId) => void;
  scaleOn: boolean;
  onToggleScale: () => void;
  cylinderOnScale: boolean;
  onToggleCylinder: () => void;
  tareOffsetG: number;
  onTare: () => void;
  volumeMl: number;
  onChangeVolume: (nextVol: number) => void;
  onPourDelta: (delta: number) => void;
  onEmptyCylinder: () => void;
  displayedMassG: number | null;
  isProperlyTared: boolean;
  onRecordCurrent: () => void;
  liquidNotice: string | null;
  isFullscreen: boolean;
}

const TICKS_2ML = Array.from({ length: 51 }, (_, i) => i * 2);

export const LabBench: React.FC<LabBenchProps> = ({
  selectedLiquid,
  onSelectLiquid,
  scaleOn,
  onToggleScale,
  cylinderOnScale,
  onToggleCylinder,
  tareOffsetG,
  onTare,
  volumeMl,
  onChangeVolume,
  onPourDelta,
  onEmptyCylinder,
  displayedMassG,
  isProperlyTared,
  onRecordCurrent,
  liquidNotice,
  isFullscreen,
}) => {
  const liquid = LIQUIDS[selectedLiquid];
  const [showLoupe, setShowLoupe] = useState(true);
  const [isPouringAnim, setIsPouringAnim] = useState(false);
  const [isHoldingPour, setIsHoldingPour] = useState(false);
  const [svgTip, setSvgTip] = useState<{
    text: string;
    xPct: number;
    yPct: number;
  } | null>(null);

  const pourTimeoutRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const volumeRef = useRef(volumeMl);
  volumeRef.current = volumeMl;
  const exactVolumeRef = useRef(volumeMl);

  useEffect(() => {
    if (!isHoldingPour) {
      exactVolumeRef.current = volumeMl;
    }
  }, [volumeMl, isHoldingPour]);

  const triggerPourAnimation = () => {
    setIsPouringAnim(true);
    if (pourTimeoutRef.current) {
      window.clearTimeout(pourTimeoutRef.current);
    }
    pourTimeoutRef.current = window.setTimeout(() => {
      setIsPouringAnim(false);
    }, 450);
  };

  useEffect(() => {
    return () => {
      if (pourTimeoutRef.current) window.clearTimeout(pourTimeoutRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isHoldingPour) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      return;
    }

    exactVolumeRef.current = volumeRef.current;

    const stopPour = () => setIsHoldingPour(false);
    window.addEventListener('pointerup', stopPour);
    window.addEventListener('pointercancel', stopPour);

    const step = (ts: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = ts;
      }
      const dt = Math.min(0.1, (ts - lastFrameRef.current) / 1000);
      lastFrameRef.current = ts;
      exactVolumeRef.current = Math.min(
        CYLINDER_MAX_VOLUME_ML,
        exactVolumeRef.current + dt * 12
      );
      const rounded = Math.round(exactVolumeRef.current * 2) / 2;
      if (rounded !== volumeRef.current) {
        volumeRef.current = rounded;
        onChangeVolume(rounded);
      }
      if (exactVolumeRef.current < CYLINDER_MAX_VOLUME_ML) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setIsHoldingPour(false);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener('pointerup', stopPour);
      window.removeEventListener('pointercancel', stopPour);
    };
  }, [isHoldingPour, onChangeVolume]);

  const startHoldingPour = () => {
    if (volumeRef.current >= CYLINDER_MAX_VOLUME_ML) return;
    const immediate = Math.min(
      CYLINDER_MAX_VOLUME_ML,
      Math.round((volumeRef.current + 0.5) * 2) / 2
    );
    exactVolumeRef.current = immediate;
    volumeRef.current = immediate;
    onChangeVolume(immediate);
    setIsHoldingPour(true);
  };

  const handleDeltaPour = (delta: number) => {
    if (volumeMl >= CYLINDER_MAX_VOLUME_ML) return;
    triggerPourAnimation();
    onPourDelta(delta);
  };

  const handleTargetPour = (target: number) => {
    if (target > volumeMl) {
      triggerPourAnimation();
    }
    onChangeVolume(target);
  };

  // Cylinder placement coordinates inside SVG viewBox 0..760 x 0..440
  const cylX = cylinderOnScale ? 415 : 135;
  const cylY = cylinderOnScale ? 301.5 : 392;
  const liquidHeight = volumeMl * 2; // 0..100 mL -> 0..200 px
  const meniscusY = -28 - liquidHeight; // local Y inside cylinder
  const meniscusWorldY = cylY + meniscusY;
  const showingStream = isPouringAnim || isHoldingPour;

  // Meniscus path inside cylinder (-19..19)
  const mDepth = volumeMl > 0 ? liquid.meniscusDepth : 0;
  const liquidBodyPath =
    volumeMl > 0
      ? `M -19 -28 L -19 ${meniscusY - mDepth} Q 0 ${meniscusY + mDepth * 0.45} 19 ${meniscusY - mDepth} L 19 -28 Z`
      : '';

  const formattedMass =
    scaleOn && displayedMassG !== null ? `${formatFr(displayedMassG, 1)} g` : '';

  const loupeScale = 2.6;
  const loupeCenterX = 635;
  const loupeCenterY = 148;
  const loupeRadius = 74;

  // Compute loupe internal translation so that meniscusY inside cylinder aligns with loupeCenterY
  const loupeTranslateY = loupeCenterY - meniscusY * loupeScale;
  const loupeTranslateX = loupeCenterX;

  const toSvgTipPos = (svgX: number, svgY: number) => ({
    xPct: (svgX / 760) * 100,
    yPct: ((svgY + 48) / 488) * 100,
  });

  return (
    <section
      id="paillasse"
      aria-label="Paillasse interactive"
      className={
        isFullscreen
          ? 'flex-1 min-h-0 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col'
          : 'bg-white border border-slate-200 rounded-xl overflow-hidden'
      }
    >
      {/* Top Bench Toolbar: Liquid Selector */}
      <div
        className={`border-b border-slate-200 bg-slate-50/70 flex flex-col shrink-0 ${
          isFullscreen ? 'px-3 sm:px-4 py-2 gap-2' : 'px-4 sm:px-6 py-4 gap-3'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1
              className={`font-bold tracking-tight text-slate-900 ${
                isFullscreen ? 'text-base' : 'text-lg sm:text-xl'
              }`}
            >
              Paillasse de mesure
            </h1>
            {!isFullscreen && (
              <p className="text-xs sm:text-sm text-slate-600">
                Sélectionnez un liquide, tarez la balance avec l&apos;éprouvette vide puis versez le volume souhaité.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Tooltip
              content={
                showLoupe
                  ? 'Masquer le zoom optique sur le bas du ménisque.'
                  : 'Afficher le zoom optique pour lire le volume avec précision.'
              }
              position="left"
            >
              <button
                type="button"
                onClick={() => setShowLoupe((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {showLoupe ? (
                  <EyeOff className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                )}
                <span>{showLoupe ? 'Masquer la loupe' : 'Afficher la loupe'}</span>
              </button>
            </Tooltip>
          </div>
        </div>

        {/* Liquid Segmented Selector */}
        <div
          role="radiogroup"
          aria-label="Choix du liquide à étudier"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
        >
          {LIQUID_ORDER.map((id) => {
            const item = LIQUIDS[id];
            const active = id === selectedLiquid;
            return (
              <Tooltip key={id} content={LIQUID_TIPS[id]} position="bottom">
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectLiquid(id)}
                  className={`inline-flex items-center gap-2 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 font-medium ${
                    isFullscreen ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs sm:text-sm'
                  } ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-slate-900/15 shrink-0"
                    style={{ backgroundColor: item.swatchColor }}
                    aria-hidden="true"
                  />
                  <span>{item.shortName}</span>
                </button>
              </Tooltip>
            );
          })}
        </div>

        {liquidNotice && (
          <p className="text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-1">
            {liquidNotice}
          </p>
        )}
      </div>

      {/* Interactive SVG Apparatus Stage + Side Hold-to-Pour Panel */}
      <div
        className={`flex flex-col sm:flex-row items-stretch border-b border-slate-200 lab-grid-paper ${
          isFullscreen ? 'flex-1 min-h-[220px] lg:min-h-0 overflow-hidden' : ''
        }`}
      >
        <div
          className="flex-1 min-w-0 min-h-0 flex items-center justify-center p-1 overflow-hidden"
          style={isFullscreen ? { containerType: 'size' } : undefined}
        >
          <div
            className={isFullscreen ? 'relative' : 'relative w-full aspect-[760/488]'}
            style={
              isFullscreen
                ? {
                    width: 'min(100cqw, calc(100cqh * 760 / 488))',
                    height: 'min(100cqh, calc(100cqw * 488 / 760))',
                  }
                : undefined
            }
          >
            <svg
              viewBox="0 -48 760 488"
              className="w-full h-full block select-none"
              role="img"
              aria-label="Balance électronique et éprouvette graduée de 100 millilitres"
            >
          <defs>
            <linearGradient id="glassBody" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
              <stop offset="22%" stopColor="rgba(226,232,240,0.22)" />
              <stop offset="78%" stopColor="rgba(241,245,249,0.18)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.58)" />
            </linearGradient>

            <linearGradient id="scaleBodyGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>

            <linearGradient id="panMetal" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="50%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>

            <clipPath id="cylinderLiquidClip">
              <rect x="-19" y="-244" width="38" height="216" />
            </clipPath>

            <clipPath id="loupeClip">
              <circle cx={loupeCenterX} cy={loupeCenterY} r={loupeRadius - 2} />
            </clipPath>
          </defs>

          {/* Lab bench tabletop */}
          <rect x="0" y="392" width="760" height="48" fill="#E2E8F0" opacity="0.65" />
          <line x1="0" y1="392" x2="760" y2="392" stroke="#94A3B8" strokeWidth="2" />

          {/* Left Bench Rest Spot for Cylinder */}
          <g transform="translate(135, 392)">
            <ellipse cx="0" cy="4" rx="48" ry="6" fill="#CBD5E1" opacity="0.7" />
            {cylinderOnScale && (
              <g
                onClick={onToggleCylinder}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label="Reposer l'éprouvette sur la paillasse"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleCylinder();
                  }
                }}
              >
                <rect
                  x="-54"
                  y="-28"
                  width="108"
                  height="24"
                  rx="6"
                  fill="rgba(255,255,255,0.85)"
                  stroke="#CBD5E1"
                  strokeDasharray="4 3"
                />
                <text
                  x="0"
                  y="-12"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#475569"
                >
                  Paillasse
                </text>
              </g>
            )}
          </g>

          {/* Digital Scale */}
          <g aria-label="Balance numérique">
            {/* Soft contact shadow */}
            <ellipse cx="415" cy="395" rx="154" ry="7" fill="#94A3B8" opacity="0.35" />

            {/* Weighing Pan (depresses 1.5px when cylinder sits on it) */}
            <motion.g
              animate={{ y: cylinderOnScale ? 1.5 : 0 }}
              transition={{ duration: 0.18 }}
              onMouseEnter={() =>
                setSvgTip({
                  text: 'Plateau de pesée en acier inoxydable.',
                  ...toSvgTipPos(415, 290),
                })
              }
              onMouseLeave={() => setSvgTip(null)}
            >
              <rect
                x="337"
                y="303"
                width="156"
                height="11"
                rx="2"
                fill="#475569"
              />
              <rect
                x="317"
                y="296"
                width="196"
                height="8"
                rx="3"
                fill="url(#panMetal)"
                stroke="#475569"
                strokeWidth="1"
              />
            </motion.g>

            {/* Scale Chassis */}
            <path
              d="M 272 316 Q 272 312 278 312 L 552 312 Q 558 312 558 316 L 566 386 Q 567 392 560 392 L 270 392 Q 263 392 264 386 Z"
              fill="url(#scaleBodyGrad)"
              stroke="#64748B"
              strokeWidth="1.5"
            />
            {/* Front beveled control strip */}
            <rect
              x="276"
              y="322"
              width="278"
              height="60"
              rx="8"
              fill="#F1F5F9"
              stroke="#CBD5E1"
              strokeWidth="1"
            />

            {/* Power Button on Scale */}
            <g
              onClick={onToggleScale}
              onMouseEnter={() =>
                setSvgTip({
                  text: scaleOn
                    ? 'Bouton ON/OFF : cliquer pour éteindre la balance.'
                    : 'Bouton ON/OFF : cliquer pour allumer la balance.',
                  ...toSvgTipPos(304, 332),
                })
              }
              onMouseLeave={() => setSvgTip(null)}
              onFocus={() =>
                setSvgTip({
                  text: 'Bouton ON/OFF : allume ou éteint la balance.',
                  ...toSvgTipPos(304, 332),
                })
              }
              onBlur={() => setSvgTip(null)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={scaleOn ? 'Éteindre la balance' : 'Allumer la balance'}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleScale();
                }
              }}
            >
              <circle
                cx="304"
                cy="352"
                r="14"
                fill={scaleOn ? '#059669' : '#DC2626'}
                stroke={scaleOn ? '#065F46' : '#991B1B'}
                strokeWidth="1.5"
              />
              <path
                d="M 304 345 L 304 351 M 299.5 348 A 6 6 0 1 0 308.5 348"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <text
                x="304"
                y="376"
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#475569"
              >
                ON/OFF
              </text>
            </g>

            {/* TARE Button on Scale */}
            <g
              onClick={onTare}
              onMouseEnter={() =>
                setSvgTip({
                  text: scaleOn
                    ? 'Bouton TARE : remet l’affichage à 0,0 g en ignorant la masse de l’éprouvette.'
                    : 'Allumez d’abord la balance pour pouvoir utiliser le bouton TARE.',
                  ...toSvgTipPos(359, 332),
                })
              }
              onMouseLeave={() => setSvgTip(null)}
              onFocus={() =>
                setSvgTip({
                  text: 'Bouton TARE : remet l’affichage à 0,0 g.',
                  ...toSvgTipPos(359, 332),
                })
              }
              onBlur={() => setSvgTip(null)}
              className={scaleOn ? 'cursor-pointer' : 'cursor-not-allowed opacity-55'}
              role="button"
              tabIndex={0}
              aria-label="Tarer la balance"
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && scaleOn) {
                  e.preventDefault();
                  onTare();
                }
              }}
            >
              <rect
                x="332"
                y="338"
                width="54"
                height="26"
                rx="5"
                fill={scaleOn && cylinderOnScale && !isProperlyTared ? '#EA580C' : '#F59E0B'}
                stroke="#B45309"
                strokeWidth="1.5"
              />
              <text
                x="359"
                y="355"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#FFFFFF"
              >
                TARE
              </text>
              <text
                x="359"
                y="376"
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill="#64748B"
              >
                Remise à 0
              </text>
            </g>

            {/* LCD Screen */}
            <g
              onMouseEnter={() =>
                setSvgTip({
                  text: scaleOn
                    ? 'Écran LCD : affiche la masse mesurée en grammes (g).'
                    : 'Écran LCD éteint : allumez la balance avec le bouton ON/OFF.',
                  ...toSvgTipPos(472, 324),
                })
              }
              onMouseLeave={() => setSvgTip(null)}
            >
              <rect
                x="402"
                y="330"
                width="140"
                height="44"
                rx="6"
                fill={scaleOn ? '#99D2BE' : '#CBD5E1'}
                stroke="#475569"
                strokeWidth="1.5"
              />
              {scaleOn ? (
                <g>
                  {tareOffsetG !== 0 && (
                    <text
                      x="410"
                      y="343"
                      fontSize="9"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#0F3D2E"
                    >
                      TARE
                    </text>
                  )}
                  <text
                    x="532"
                    y="362"
                    textAnchor="end"
                    fontSize="22"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                    fill="#0F172A"
                  >
                    {formattedMass}
                  </text>
                </g>
              ) : (
                <text
                  x="472"
                  y="357"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#64748B"
                >
                  ÉTEINTE
                </text>
              )}
            </g>
          </g>

          {/* Animated Graduated Cylinder (moves smoothly between bench and scale pan) */}
          <motion.g
            initial={false}
            animate={{ x: cylX, y: cylY }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            onClick={onToggleCylinder}
            onMouseEnter={() =>
              setSvgTip({
                text: cylinderOnScale
                  ? 'Éprouvette graduée (100 mL, 58,7 g à vide). Cliquer pour la reposer sur la paillasse.'
                  : 'Éprouvette graduée (100 mL, 58,7 g à vide). Cliquer pour la poser sur la balance.',
                ...toSvgTipPos(cylX, Math.max(-8, cylY - 258)),
              })
            }
            onMouseLeave={() => setSvgTip(null)}
            onFocus={() =>
              setSvgTip({
                text: 'Éprouvette graduée (100 mL) : cliquer pour déplacer.',
                ...toSvgTipPos(cylX, Math.max(-8, cylY - 258)),
              })
            }
            onBlur={() => setSvgTip(null)}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label={
              cylinderOnScale
                ? "Retirer l'éprouvette graduée de la balance"
                : "Placer l'éprouvette graduée sur la balance"
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleCylinder();
              }
            }}
          >
            {/* Base shadow */}
            <ellipse cx="0" cy="0" rx="42" ry="4" fill="#64748B" opacity="0.28" />

            {/* Flared glass foot */}
            <path
              d="M -38 0 L -34 -8 L -21 -12 L -21 -28 L 21 -28 L 21 -12 L 34 -8 L 38 0 Z"
              fill="rgba(226, 232, 240, 0.72)"
              stroke="#64748B"
              strokeWidth="1.4"
            />

            {/* Inner liquid column */}
            <g clipPath="url(#cylinderLiquidClip)">
              {volumeMl > 0 && (
                <>
                  <path d={liquidBodyPath} fill={liquid.colorBody} />
                  {/* Top meniscus highlight ellipse */}
                  <ellipse
                    cx="0"
                    cy={meniscusY - mDepth * 0.45}
                    rx="19"
                    ry={Math.max(2, mDepth)}
                    fill={liquid.colorTop}
                    stroke={liquid.colorStroke}
                    strokeWidth="1.2"
                  />
                </>
              )}
            </g>

            {/* Pouring liquid stream from beaker spout down to liquid surface */}
            {showingStream && (
              <motion.line
                x1="-7"
                y1="-291"
                x2="0"
                y2={meniscusY}
                stroke={liquid.swatchColor}
                strokeWidth="4.2"
                strokeLinecap="round"
                initial={{ opacity: 0.45 }}
                animate={{ opacity: [0.75, 1, 0.75] }}
                transition={{ repeat: Infinity, duration: 0.35 }}
              />
            )}

            {/* Glass cylinder walls */}
            <path
              d="M -21 -28 L -21 -246 L -27 -253 L 24 -253 L 21 -246 L 21 -28 Z"
              fill="url(#glassBody)"
              stroke="#64748B"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Top rim ellipse */}
            <ellipse
              cx="-1"
              cy="-253"
              rx="24"
              ry="3.5"
              fill="rgba(255,255,255,0.45)"
              stroke="#64748B"
              strokeWidth="1.2"
            />

            {/* Specular highlight line on left glass edge */}
            <line
              x1="-15"
              y1="-245"
              x2="-15"
              y2="-30"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Graduations 0..100 mL */}
            <text
              x="0"
              y="-236"
              textAnchor="middle"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="#334155"
            >
              mL
            </text>
            {TICKS_2ML.map((ml) => {
              const ty = -28 - ml * 2;
              const isMajor = ml % 10 === 0;
              const isMid = ml % 10 === 5;
              if (ml === 0) return null;
              return (
                <g key={ml}>
                  <line
                    x1={isMajor ? -2 : isMid ? 3 : 6}
                    y1={ty}
                    x2="17"
                    y2={ty}
                    stroke="#0F172A"
                    strokeWidth={isMajor ? 1.2 : 0.7}
                    opacity={isMajor ? 0.85 : 0.55}
                  />
                  {isMajor && (
                    <text
                      x="-5"
                      y={ty + 3}
                      textAnchor="end"
                      fontSize="8"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#1E293B"
                    >
                      {ml}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Tilted Pouring Beaker when actively pouring */}
            {showingStream && (
              <g transform="translate(38, -276) rotate(-35)">
                <path
                  d="M -22 -36 L -18 14 L 18 14 L 22 -36 Z"
                  fill="rgba(255,255,255,0.88)"
                  stroke="#475569"
                  strokeWidth="1.5"
                />
                <path
                  d="M -18 -10 L -17 12 L 17 12 L 18 -10 Z"
                  fill={liquid.colorBody}
                />
                <path
                  d="M -22 -36 L -28 -39 L -20 -30"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* Hover action hint below cylinder when on bench */}
            {!cylinderOnScale && (
              <text
                x="0"
                y="22"
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="#047857"
              >
                Cliquer pour placer sur la balance
              </text>
            )}
          </motion.g>

          {/* Meniscus Optical Zoom Loupe */}
          {showLoupe && (
            <g
              aria-label="Loupe de lecture du ménisque"
              onMouseEnter={() =>
                setSvgTip({
                  text: 'Loupe ménisque : la ligne rouge indique le niveau exact lu au bas du ménisque.',
                  ...toSvgTipPos(loupeCenterX, loupeCenterY - loupeRadius - 6),
                })
              }
              onMouseLeave={() => setSvgTip(null)}
            >
              {/* Sightline connecting cylinder meniscus to loupe */}
              {volumeMl > 0 && (
                <line
                  x1={cylX + 21}
                  y1={meniscusWorldY}
                  x2={loupeCenterX - loupeRadius}
                  y2={loupeCenterY}
                  stroke="#0284C7"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                  opacity="0.7"
                />
              )}

              {/* Loupe Frame */}
              <circle
                cx={loupeCenterX}
                cy={loupeCenterY}
                r={loupeRadius}
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="3"
              />

              {/* Magnified Interior */}
              <g clipPath="url(#loupeClip)">
                <rect
                  x={loupeCenterX - loupeRadius}
                  y={loupeCenterY - loupeRadius}
                  width={loupeRadius * 2}
                  height={loupeRadius * 2}
                  fill="#F8FAFC"
                />
                <g transform={`translate(${loupeTranslateX}, ${loupeTranslateY}) scale(${loupeScale})`}>
                  {volumeMl > 0 && (
                    <>
                      <path d={liquidBodyPath} fill={liquid.colorBody} />
                      <ellipse
                        cx="0"
                        cy={meniscusY - mDepth * 0.45}
                        rx="19"
                        ry={Math.max(2, mDepth)}
                        fill={liquid.colorTop}
                        stroke={liquid.colorStroke}
                        strokeWidth="0.9"
                      />
                    </>
                  )}
                  <rect
                    x="-21"
                    y="-246"
                    width="42"
                    height="218"
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="1.2"
                  />
                  {TICKS_2ML.map((ml) => {
                    const ty = -28 - ml * 2;
                    const isMajor = ml % 10 === 0;
                    if (ml === 0) return null;
                    return (
                      <g key={`loupe-${ml}`}>
                        <line
                          x1={isMajor ? -2 : 6}
                          y1={ty}
                          x2="17"
                          y2={ty}
                          stroke="#0F172A"
                          strokeWidth={isMajor ? 1 : 0.6}
                        />
                        {isMajor && (
                          <text
                            x="-5"
                            y={ty + 2.6}
                            textAnchor="end"
                            fontSize="7"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                            fill="#0F172A"
                          >
                            {ml}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>

                {/* Eye-level horizontal reading hairline */}
                <line
                  x1={loupeCenterX - loupeRadius}
                  y1={loupeCenterY}
                  x2={loupeCenterX + loupeRadius}
                  y2={loupeCenterY}
                  stroke="#DC2626"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
              </g>

              {/* Loupe Label below circle */}
              <text
                x={loupeCenterX}
                y={loupeCenterY + loupeRadius + 18}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                fill="#0F172A"
              >
                {volumeMl > 0 ? `V = ${formatFr(volumeMl, 1)} mL` : 'Éprouvette vide'}
              </text>
              <text
                x={loupeCenterX}
                y={loupeCenterY + loupeRadius + 33}
                textAnchor="middle"
                fontSize="10.5"
                fill="#64748B"
              >
                Lecture au bas du ménisque
              </text>
            </g>
          )}
        </svg>

        {svgTip && (
          <div
            role="tooltip"
            style={{
              left: `${svgTip.xPct}%`,
              top: `${svgTip.yPct}%`,
            }}
            className="pointer-events-none absolute z-[60] -translate-x-1/2 -translate-y-full w-max max-w-[230px] rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11.5px] font-medium leading-snug text-white shadow-lg"
          >
            {svgTip.text}
            <span
              aria-hidden="true"
              className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-t-slate-900 border-x-transparent border-b-transparent"
            />
          </div>
        )}
          </div>
        </div>

        {/* Side Action Panel right next to the diagram */}
        <aside
          aria-label="Versement continu à côté du schéma"
          className={`shrink-0 border-t sm:border-t-0 sm:border-l border-slate-200/90 bg-white/85 backdrop-blur-xs flex flex-col justify-center ${
            isFullscreen
              ? 'sm:w-44 p-2.5 gap-2'
              : 'sm:w-52 p-3.5 sm:p-4 gap-3'
          }`}
        >
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-medium text-slate-600">
              <span
                className="w-2.5 h-2.5 rounded-full border border-slate-900/15 shrink-0"
                style={{ backgroundColor: liquid.swatchColor }}
                aria-hidden="true"
              />
              <span>{liquid.name}</span>
            </div>
            <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
              {formatFr(volumeMl, 1)} mL
            </div>
          </div>

          <Tooltip
            content="Maintenez ce bouton enfoncé pour verser le liquide en continu tout en observant le ménisque sur le schéma."
            position="left"
            className="w-full"
          >
            <button
              type="button"
              onPointerDown={startHoldingPour}
              onPointerUp={() => setIsHoldingPour(false)}
              onPointerLeave={() => setIsHoldingPour(false)}
              onPointerCancel={() => setIsHoldingPour(false)}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  startHoldingPour();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  setIsHoldingPour(false);
                }
              }}
              disabled={volumeMl >= CYLINDER_MAX_VOLUME_ML}
              className={`w-full inline-flex flex-col items-center justify-center gap-1.5 px-3 py-3.5 text-xs sm:text-sm font-semibold text-white rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed select-none touch-none ${
                isHoldingPour
                  ? 'bg-emerald-700 ring-2 ring-emerald-300'
                  : 'bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500'
              }`}
            >
              <Droplets className="w-5 h-5" aria-hidden="true" />
              <span className="text-center leading-tight">
                {isHoldingPour ? 'Versement en cours…' : 'Maintenir pour verser'}
              </span>
            </button>
          </Tooltip>

          {volumeMl > 0 && (
            <Tooltip
              content="Vide et rince l'éprouvette graduée (retour à 0,0 mL)."
              position="left"
              className="w-full"
            >
              <button
                type="button"
                onClick={onEmptyCylinder}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Vider l&apos;éprouvette</span>
              </button>
            </Tooltip>
          )}
        </aside>
      </div>

      {/* Controls Deck */}
      <div
        className={`bg-white shrink-0 ${
          isFullscreen ? 'p-3 space-y-2.5' : 'p-4 sm:p-6 space-y-5'
        }`}
      >
        {/* Step 1-3 Physical Apparatus Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Tooltip
            content={
              scaleOn
                ? 'Éteint la balance (efface aussi la tare).'
                : "Allume l'écran LCD de la balance électronique."
            }
            position="top"
          >
            <button
              type="button"
              onClick={onToggleScale}
              className={`inline-flex items-center gap-2 font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFullscreen ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
              } ${
                scaleOn
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-emerald-700 text-white border-emerald-700 hover:bg-emerald-800'
              }`}
            >
              <Power className="w-4 h-4" aria-hidden="true" />
              <span>{scaleOn ? 'Éteindre la balance' : '1. Allumer la balance'}</span>
            </button>
          </Tooltip>

          <Tooltip
            content={
              cylinderOnScale
                ? "Repose l'éprouvette graduée sur la paillasse."
                : "Pose l'éprouvette graduée vide (58,7 g) sur le plateau de la balance."
            }
            position="top"
          >
            <button
              type="button"
              onClick={onToggleCylinder}
              className={`inline-flex items-center gap-2 font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFullscreen ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
              } ${
                cylinderOnScale
                  ? 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200'
                  : 'bg-sky-700 text-white border-sky-700 hover:bg-sky-800'
              }`}
            >
              <Scale className="w-4 h-4" aria-hidden="true" />
              <span>
                {cylinderOnScale
                  ? "Retirer l'éprouvette"
                  : "2. Placer l'éprouvette"}
              </span>
            </button>
          </Tooltip>

          <Tooltip
            content="Remet l'afficheur à 0,0 g avec l'éprouvette vide pour ne peser que le liquide."
            position="top"
          >
            <button
              type="button"
              onClick={onTare}
              disabled={!scaleOn}
              className={`inline-flex items-center gap-2 font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                isFullscreen ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
              } ${
                !scaleOn
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : cylinderOnScale && !isProperlyTared
                    ? 'bg-amber-600 text-white border-amber-600 hover:bg-amber-700 cursor-pointer'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 cursor-pointer'
              }`}
            >
              <span>3. Tarer la balance</span>
            </button>
          </Tooltip>

          {volumeMl > 0 && (
            <Tooltip
              content="Vide et rince l'éprouvette graduée (retour à 0,0 mL)."
              position="top"
              className="ml-auto"
            >
              <button
                type="button"
                onClick={onEmptyCylinder}
                className={`inline-flex items-center gap-1.5 font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Vider l&apos;éprouvette</span>
              </button>
            </Tooltip>
          )}
        </div>

        {/* Step 4 Pouring Controls */}
        <div
          className={`border-t border-slate-100 ${
            isFullscreen ? 'pt-2 space-y-2' : 'pt-4 space-y-3'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="volume-slider"
              className="text-xs sm:text-sm font-semibold text-slate-900"
            >
              4. Verser du liquide ({liquid.name})
            </label>
            <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-900">
              Volume versé : {formatFr(volumeMl, 1)} mL
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Tooltip content="Verse directement 10 mL dans l'éprouvette." position="top">
              <button
                type="button"
                onClick={() => handleTargetPour(10)}
                className={`font-semibold text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
                }`}
              >
                Verser 10 mL
              </button>
            </Tooltip>
            <Tooltip content="Verse directement 50 mL dans l'éprouvette." position="top">
              <button
                type="button"
                onClick={() => handleTargetPour(50)}
                className={`font-semibold text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
                }`}
              >
                Verser 50 mL
              </button>
            </Tooltip>

            <span className="h-5 w-px bg-slate-200 mx-1 hidden sm:inline-block" aria-hidden="true" />

            <Tooltip content="Ajoute 1 mL supplémentaire." position="top">
              <button
                type="button"
                onClick={() => handleDeltaPour(1)}
                disabled={volumeMl >= CYLINDER_MAX_VOLUME_ML}
                className={`font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
                }`}
              >
                +1 mL
              </button>
            </Tooltip>
            <Tooltip content="Ajoute 5 mL supplémentaires." position="top">
              <button
                type="button"
                onClick={() => handleDeltaPour(5)}
                disabled={volumeMl >= CYLINDER_MAX_VOLUME_ML}
                className={`font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
                }`}
              >
                +5 mL
              </button>
            </Tooltip>
            <Tooltip content="Ajoute 10 mL supplémentaires." position="top">
              <button
                type="button"
                onClick={() => handleDeltaPour(10)}
                disabled={volumeMl >= CYLINDER_MAX_VOLUME_ML}
                className={`font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
                  isFullscreen ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
                }`}
              >
                +10 mL
              </button>
            </Tooltip>
          </div>

          {/* Fine Slider */}
          <div className="flex items-center gap-3 pt-0.5">
            <span className="font-mono text-xs text-slate-500 w-8">0 mL</span>
            <input
              id="volume-slider"
              type="range"
              min={0}
              max={CYLINDER_MAX_VOLUME_ML}
              step={0.5}
              value={volumeMl}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-700"
            />
            <span className="font-mono text-xs text-slate-500 w-12 text-right">
              100 mL
            </span>
          </div>
        </div>

        {/* Step 5 Capture Bar */}
        <div
          className={`border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 ${
            isFullscreen ? 'pt-2' : 'pt-4 gap-3'
          }`}
        >
          <div className="text-xs sm:text-sm text-slate-600">
            {!scaleOn ? (
              <span>Allumez la balance pour lire la masse affichée.</span>
            ) : !cylinderOnScale ? (
              <span>Placez l&apos;éprouvette sur la balance pour peser son contenu.</span>
            ) : !isProperlyTared ? (
              <span className="text-amber-700 font-medium">
                Pensez à tarer la balance avec l&apos;éprouvette vide (sinon elle inclut 58,7 g).
              </span>
            ) : volumeMl === 0 ? (
              <span>Versez un volume de liquide dans l&apos;éprouvette graduée.</span>
            ) : (
              <span>
                Lecture stable :{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatFr(displayedMassG ?? 0, 1)} g
                </strong>{' '}
                pour{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {formatFr(volumeMl, 1)} mL
                </strong>{' '}
                de {liquid.shortName.toLowerCase()}.
              </span>
            )}
          </div>

          <Tooltip
            content="Enregistre la masse affichée et le volume versé dans les tableaux et le journal."
            position="left"
          >
            <button
              type="button"
              onClick={onRecordCurrent}
              disabled={!scaleOn || !cylinderOnScale || volumeMl <= 0}
              className={`font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
                isFullscreen ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm'
              }`}
            >
              5. Relever la masse
            </button>
          </Tooltip>
        </div>
      </div>
    </section>
  );
};
