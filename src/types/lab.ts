export type LiquidId =
  | 'eau'
  | 'huile'
  | 'ethanol'
  | 'eau_salee'
  | 'glycerine'
  | 'sirop';

export interface LiquidConfig {
  id: LiquidId;
  name: string;
  shortName: string;
  density: number; // g/mL
  colorTop: string;
  colorBody: string;
  colorStroke: string;
  swatchColor: string;
  chartColor: string;
  meniscusDepth: number; // px curvature for realistic meniscus
  description: string;
}

export interface MeasurementEntry {
  id: string;
  liquidId: LiquidId;
  volumeMl: number;
  displayedMassG: number;
  trueLiquidMassG: number;
  wasTaredProperly: boolean;
  timestamp: number;
}

export type WorksheetSlotId = 'eau-10' | 'eau-50' | 'huile-10' | 'huile-50';

export interface WorksheetRecord {
  value: string;
  verified: 'correct' | 'untared' | 'mismatch' | null;
  recordedMassG: number | null;
}

export type WorksheetState = Record<WorksheetSlotId, WorksheetRecord>;
