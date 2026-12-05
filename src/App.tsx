import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { LabBench } from './components/LabBench';
import { ProtocolRibbon } from './components/ProtocolRibbon';
import { WorksheetPanel } from './components/WorksheetPanel';
import {
  CYLINDER_EMPTY_MASS_G,
  CYLINDER_MAX_VOLUME_ML,
  INITIAL_WORKSHEET,
  LIQUIDS,
  formatFr,
  parseFrNumber,
} from './data/liquids';
import {
  LiquidId,
  MeasurementEntry,
  WorksheetSlotId,
  WorksheetState,
} from './types/lab';

const SLOT_TARGETS: Record<
  WorksheetSlotId,
  { liquidId: LiquidId; volumeMl: number }
> = {
  'eau-10': { liquidId: 'eau', volumeMl: 10 },
  'eau-50': { liquidId: 'eau', volumeMl: 50 },
  'huile-10': { liquidId: 'huile', volumeMl: 10 },
  'huile-50': { liquidId: 'huile', volumeMl: 50 },
};

export default function App() {
  const [selectedLiquid, setSelectedLiquid] = useState<LiquidId>('huile');
  const [scaleOn, setScaleOn] = useState<boolean>(false);
  const [cylinderOnScale, setCylinderOnScale] = useState<boolean>(false);
  const [tareOffsetG, setTareOffsetG] = useState<number>(0);
  const [volumeMl, setVolumeMl] = useState<number>(0);
  const [measurements, setMeasurements] = useState<MeasurementEntry[]>([]);
  const [worksheet, setWorksheet] = useState<WorksheetState>(INITIAL_WORKSHEET);
  const [tareWarning, setTareWarning] = useState<string | null>(null);
  const [liquidNotice, setLiquidNotice] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const enteredNativeFsRef = useRef<boolean>(false);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        if (document.documentElement.requestFullscreen) {
          document.documentElement
            .requestFullscreen()
            .then(() => {
              enteredNativeFsRef.current = true;
            })
            .catch(() => {
              enteredNativeFsRef.current = false;
            });
        }
      } else if (document.fullscreenElement && document.exitFullscreen) {
        enteredNativeFsRef.current = false;
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          enteredNativeFsRef.current = false;
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    const handleFsChange = () => {
      if (!document.fullscreenElement && enteredNativeFsRef.current) {
        enteredNativeFsRef.current = false;
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, [isFullscreen]);

  const liquid = LIQUIDS[selectedLiquid];
  const trueLiquidMassG = Number((volumeMl * liquid.density).toFixed(2));
  const rawLoadG = cylinderOnScale ? CYLINDER_EMPTY_MASS_G + trueLiquidMassG : 0;
  const displayedMassG = scaleOn
    ? Number((rawLoadG - tareOffsetG).toFixed(1))
    : null;

  const isProperlyTared =
    scaleOn && Math.abs(tareOffsetG - CYLINDER_EMPTY_MASS_G) < 0.05;

  const hasRecordedCurrent = measurements.some(
    (m) =>
      m.liquidId === selectedLiquid &&
      Math.abs(m.volumeMl - volumeMl) < 0.05 &&
      m.wasTaredProperly
  );

  useEffect(() => {
    if (!liquidNotice) return;
    const timer = window.setTimeout(() => setLiquidNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [liquidNotice]);

  const handleToggleScale = useCallback(() => {
    setScaleOn((prev) => {
      const next = !prev;
      if (!next) {
        setTareOffsetG(0);
      }
      return next;
    });
    setTareWarning(null);
  }, []);

  const handleToggleCylinder = useCallback(() => {
    setCylinderOnScale((prev) => !prev);
    setTareWarning(null);
  }, []);

  const handleTare = useCallback(() => {
    if (!scaleOn) return;
    setTareOffsetG(rawLoadG);
    setTareWarning(null);
  }, [scaleOn, rawLoadG]);

  const handleSelectLiquid = useCallback(
    (id: LiquidId) => {
      if (id === selectedLiquid) return;
      if (volumeMl > 0) {
        setVolumeMl(0);
        setLiquidNotice(
          `Éprouvette vidée et rincée pour étudier : ${LIQUIDS[id].name}.`
        );
      } else {
        setLiquidNotice(null);
      }
      setSelectedLiquid(id);
      setTareWarning(null);
    },
    [selectedLiquid, volumeMl]
  );

  const handleChangeVolume = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(CYLINDER_MAX_VOLUME_ML, nextVol));
    setVolumeMl(Math.round(clamped * 2) / 2);
    setLiquidNotice(null);
    setTareWarning(null);
  }, []);

  const handlePourDelta = useCallback((delta: number) => {
    setVolumeMl((prev) => {
      const next = Math.max(0, Math.min(CYLINDER_MAX_VOLUME_ML, prev + delta));
      return Math.round(next * 2) / 2;
    });
    setLiquidNotice(null);
    setTareWarning(null);
  }, []);

  const handleEmptyCylinder = useCallback(() => {
    setVolumeMl(0);
    setTareWarning(null);
  }, []);

  const upsertMeasurement = useCallback((entry: MeasurementEntry) => {
    setMeasurements((prev) => {
      const idx = prev.findIndex(
        (m) =>
          m.liquidId === entry.liquidId &&
          Math.abs(m.volumeMl - entry.volumeMl) < 0.05 &&
          m.wasTaredProperly === entry.wasTaredProperly
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = entry;
        return copy;
      }
      return [entry, ...prev];
    });
  }, []);

  const handleRecordCurrent = useCallback(() => {
    if (!scaleOn || !cylinderOnScale || volumeMl <= 0 || displayedMassG === null) {
      return;
    }

    const expectedTrueMass = Number((volumeMl * liquid.density).toFixed(1));
    const properlyTared = Math.abs(displayedMassG - expectedTrueMass) < 0.15;

    const entry: MeasurementEntry = {
      id: `${selectedLiquid}-${volumeMl}-${Date.now()}`,
      liquidId: selectedLiquid,
      volumeMl,
      displayedMassG,
      trueLiquidMassG: expectedTrueMass,
      wasTaredProperly: properlyTared,
      timestamp: Date.now(),
    };

    upsertMeasurement(entry);

    if (!properlyTared) {
      if (Math.abs(tareOffsetG) < 0.05) {
        setTareWarning(
          `Attention : la balance n'a pas été tarée. La valeur relevée (${formatFr(displayedMassG, 1)} g) inclut les 58,7 g de l'éprouvette vide. Retirez le liquide ou videz l'éprouvette, puis cliquez sur « Tarer ».`
        );
      } else {
        setTareWarning(
          `Attention : la tare (${formatFr(tareOffsetG, 1)} g) ne correspond pas à l'éprouvette vide (58,7 g). Videz l'éprouvette, placez-la sur la balance et cliquez sur « Tarer ».`
        );
      }
      return;
    }

    setTareWarning(null);

    // Sync into Eau / Huile worksheet if matching 10 mL or 50 mL
    const matchSlot = (Object.keys(SLOT_TARGETS) as WorksheetSlotId[]).find(
      (key) => {
        const target = SLOT_TARGETS[key];
        return (
          target.liquidId === selectedLiquid &&
          Math.abs(target.volumeMl - volumeMl) < 0.05
        );
      }
    );

    if (matchSlot) {
      setWorksheet((prev) => ({
        ...prev,
        [matchSlot]: {
          value: formatFr(displayedMassG, 1),
          verified: 'correct',
          recordedMassG: displayedMassG,
        },
      }));
    }
  }, [
    scaleOn,
    cylinderOnScale,
    volumeMl,
    displayedMassG,
    liquid.density,
    selectedLiquid,
    tareOffsetG,
    upsertMeasurement,
  ]);

  const handleUpdateSlot = useCallback(
    (slotId: WorksheetSlotId, rawValue: string) => {
      setWorksheet((prev) => ({
        ...prev,
        [slotId]: {
          ...prev[slotId],
          value: rawValue,
          verified: null,
        },
      }));
    },
    []
  );

  const handleVerifySlot = useCallback(
    (slotId: WorksheetSlotId) => {
      const target = SLOT_TARGETS[slotId];
      const expected = Number(
        (target.volumeMl * LIQUIDS[target.liquidId].density).toFixed(1)
      );

      setWorksheet((prev) => {
        const current = prev[slotId];
        const parsed = parseFrNumber(current.value);
        if (parsed === null) {
          return {
            ...prev,
            [slotId]: { ...current, verified: null, recordedMassG: null },
          };
        }

        if (Math.abs(parsed - expected) <= 0.15) {
          upsertMeasurement({
            id: `${target.liquidId}-${target.volumeMl}-manual`,
            liquidId: target.liquidId,
            volumeMl: target.volumeMl,
            displayedMassG: expected,
            trueLiquidMassG: expected,
            wasTaredProperly: true,
            timestamp: Date.now(),
          });
          return {
            ...prev,
            [slotId]: {
              value: formatFr(parsed, 1),
              verified: 'correct',
              recordedMassG: parsed,
            },
          };
        }

        if (Math.abs(parsed - (expected + CYLINDER_EMPTY_MASS_G)) <= 0.25) {
          return {
            ...prev,
            [slotId]: {
              ...current,
              verified: 'untared',
              recordedMassG: parsed,
            },
          };
        }

        return {
          ...prev,
          [slotId]: {
            ...current,
            verified: 'mismatch',
            recordedMassG: parsed,
          },
        };
      });
    },
    [upsertMeasurement]
  );

  const handleDeleteMeasurement = useCallback((id: string) => {
    setMeasurements((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleClearMeasurements = useCallback(() => {
    setMeasurements([]);
  }, []);

  const handleReset = useCallback(() => {
    setSelectedLiquid('huile');
    setScaleOn(false);
    setCylinderOnScale(false);
    setTareOffsetG(0);
    setVolumeMl(0);
    setMeasurements([]);
    setWorksheet(INITIAL_WORKSHEET);
    setTareWarning(null);
    setLiquidNotice(null);
  }, []);

  return (
    <div
      className={`flex flex-col bg-slate-50 text-slate-900 ${
        isFullscreen ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'
      }`}
    >
      <Header
        onReset={handleReset}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      <main
        className={
          isFullscreen
            ? 'flex-1 min-h-0 w-full px-3 sm:px-4 py-2 flex flex-col gap-2'
            : 'flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-6 space-y-6'
        }
      >
        <ProtocolRibbon
          scaleOn={scaleOn}
          cylinderOnScale={cylinderOnScale}
          isProperlyTared={isProperlyTared}
          volumeMl={volumeMl}
          hasRecordedCurrent={hasRecordedCurrent}
          compact={isFullscreen}
        />

        <div
          className={
            isFullscreen
              ? 'flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
          }
        >
          <div
            className={
              isFullscreen
                ? 'lg:col-span-8 min-h-0 flex flex-col'
                : 'lg:col-span-7 space-y-6'
            }
          >
            <LabBench
              selectedLiquid={selectedLiquid}
              onSelectLiquid={handleSelectLiquid}
              scaleOn={scaleOn}
              onToggleScale={handleToggleScale}
              cylinderOnScale={cylinderOnScale}
              onToggleCylinder={handleToggleCylinder}
              tareOffsetG={tareOffsetG}
              onTare={handleTare}
              volumeMl={volumeMl}
              onChangeVolume={handleChangeVolume}
              onPourDelta={handlePourDelta}
              onEmptyCylinder={handleEmptyCylinder}
              displayedMassG={displayedMassG}
              isProperlyTared={isProperlyTared}
              onRecordCurrent={handleRecordCurrent}
              liquidNotice={liquidNotice}
              isFullscreen={isFullscreen}
            />
          </div>

          <div
            className={
              isFullscreen
                ? 'lg:col-span-4 min-h-0 flex flex-col'
                : 'lg:col-span-5 space-y-6'
            }
          >
            <WorksheetPanel
              worksheet={worksheet}
              onUpdateSlot={handleUpdateSlot}
              onVerifySlot={handleVerifySlot}
              measurements={measurements}
              onDeleteMeasurement={handleDeleteMeasurement}
              onClearMeasurements={handleClearMeasurements}
              tareWarning={tareWarning}
              onDismissWarning={() => setTareWarning(null)}
              compact={isFullscreen}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white shrink-0">
        <div
          className={`${
            isFullscreen ? 'w-full py-1.5' : 'max-w-[1380px] mx-auto py-4'
          } px-4 sm:px-6 text-center text-xs text-slate-500`}
        >
          Application réalisée à des fins éducatives avec Google AI Studio (modèle Gemini). Conception et développement : Benjamin Marchetti.
        </div>
      </footer>
    </div>
  );
}
