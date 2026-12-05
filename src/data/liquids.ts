import { LiquidConfig, LiquidId, WorksheetState } from '../types/lab';

export const CYLINDER_EMPTY_MASS_G = 58.7;
export const CYLINDER_MAX_VOLUME_ML = 100;

export const LIQUIDS: Record<LiquidId, LiquidConfig> = {
  eau: {
    id: 'eau',
    name: 'Eau pure',
    shortName: 'Eau',
    density: 1.0,
    colorTop: 'rgba(125, 211, 252, 0.72)',
    colorBody: 'rgba(56, 189, 248, 0.48)',
    colorStroke: '#0284C7',
    swatchColor: '#38BDF8',
    chartColor: '#0284C7',
    meniscusDepth: 4.5,
    description: 'Masse volumique de référence : 1,00 g/mL (1 kg/L).',
  },
  huile: {
    id: 'huile',
    name: 'Huile',
    shortName: 'Huile',
    density: 0.78,
    colorTop: 'rgba(253, 224, 71, 0.85)',
    colorBody: 'rgba(250, 204, 21, 0.72)',
    colorStroke: '#CA8A04',
    swatchColor: '#EAB308',
    chartColor: '#D97706',
    meniscusDepth: 2.5,
    description: 'Moins dense que l’eau : 0,78 g/mL.',
  },
  ethanol: {
    id: 'ethanol',
    name: 'Éthanol',
    shortName: 'Éthanol',
    density: 0.79,
    colorTop: 'rgba(186, 230, 253, 0.65)',
    colorBody: 'rgba(165, 243, 252, 0.42)',
    colorStroke: '#0891B2',
    swatchColor: '#22D3EE',
    chartColor: '#0891B2',
    meniscusDepth: 3.5,
    description: 'Alcool léger très volatil : 0,79 g/mL.',
  },
  eau_salee: {
    id: 'eau_salee',
    name: 'Eau salée',
    shortName: 'Eau salée',
    density: 1.2,
    colorTop: 'rgba(94, 234, 212, 0.72)',
    colorBody: 'rgba(45, 212, 191, 0.50)',
    colorStroke: '#0F766E',
    swatchColor: '#14B8A6',
    chartColor: '#0D9488',
    meniscusDepth: 4.5,
    description: 'Solution aqueuse saturée en sel : 1,20 g/mL.',
  },
  glycerine: {
    id: 'glycerine',
    name: 'Glycérine',
    shortName: 'Glycérine',
    density: 1.26,
    colorTop: 'rgba(253, 230, 138, 0.78)',
    colorBody: 'rgba(245, 158, 11, 0.35)',
    colorStroke: '#B45309',
    swatchColor: '#F59E0B',
    chartColor: '#92400E',
    meniscusDepth: 5.0,
    description: 'Liquide visqueux et dense : 1,26 g/mL.',
  },
  sirop: {
    id: 'sirop',
    name: 'Sirop',
    shortName: 'Sirop',
    density: 1.32,
    colorTop: 'rgba(251, 113, 133, 0.85)',
    colorBody: 'rgba(225, 29, 72, 0.68)',
    colorStroke: '#BE123C',
    swatchColor: '#E11D48',
    chartColor: '#BE123C',
    meniscusDepth: 4.8,
    description: 'Solution très sucrée et dense : 1,32 g/mL.',
  },
};

export const LIQUID_ORDER: LiquidId[] = [
  'eau',
  'huile',
  'ethanol',
  'eau_salee',
  'glycerine',
  'sirop',
];

export const INITIAL_WORKSHEET: WorksheetState = {
  'eau-10': { value: '', verified: null, recordedMassG: null },
  'eau-50': { value: '', verified: null, recordedMassG: null },
  'huile-10': { value: '', verified: null, recordedMassG: null },
  'huile-50': { value: '', verified: null, recordedMassG: null },
};

export function formatFr(value: number, decimals = 1): string {
  return value.toFixed(decimals).replace('.', ',');
}

export function parseFrNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.').replace(/[^\d.-]/g, '');
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}
