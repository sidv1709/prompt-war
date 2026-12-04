import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CelestialLoader } from "./components/CelestialIcons";
import { StageArrival } from "./components/StageArrival";
import { StarfieldShell, type NavStageFlags } from "./components/StarfieldShell";
import { PATHWAY_NAMES } from "./data/pathwayNames";
import {
  abortAllAIRequests,
  clearAICache,
  fetchExperienceScenario,
  fetchIntersections,
  fetchNextInterests,
  fetchReflection,
  fetchRoadmap,
  isAbortError,
} from "./services/api";
import {
  STAGE_ORDER,
  clearSavedJourney,
  createInitialJourneyState,
  loadSavedJourney,
  saveJourney,
} from "./services/storage";
import type {
  CareerIntersection,
  ExperienceFeedback,
  ExperienceType,
  JourneyStage,
  PolarisJourneyState,
  StartingStateId,
  UncertaintyAction,
} from "./types/polaris";

const StageUnderstand = lazy(() =>
  import("./components/StageUnderstand").then((m) => ({
    default: m.StageUnderstand,
  }))
);
const StageConstellation = lazy(() =>
  import("./components/StageConstellation").then((m) => ({
    default: m.StageConstellation,
  }))
);
const StageIntersection = lazy(() =>
  import("./components/StageIntersection").then((m) => ({
    default: m.StageIntersection,
  }))
);
const StageExperience = lazy(() =>
  import("./components/StageExperience").then((m) => ({
    default: m.StageExperience,
  }))
);
const StageReflection = lazy(() =>
  import("./components/StageReflection").then((m) => ({
    default: m.StageReflection,
  }))
);
const StagePathways = lazy(() =>
  import("./components/StagePathways").then((m) => ({
    default: m.StagePathways,
  }))
);
const StageTrajectory = lazy(() =>
  import("./components/StageTrajectory").then((m) => ({
    default: m.StageTrajectory,
  }))
);

type RequestSlot =
  | "constellation"
  | "intersection"
  | "experience"
  | "reflection"
  | "trajectory";

const ALL_SLOTS: RequestSlot[] = [
  "constellation",
  "intersection",
  "experience",
  "reflection",
  "trajectory",
];

const SAVE_DEBOUNCE_MS = 250;

function resolvePathwayName(pathwayId?: string): string {
  if (pathwayId && pathwayId in PATHWAY_NAMES) {
    return PATHWAY_NAMES[pathwayId as keyof typeof PATHWAY_NAMES];
  }
  return "Flexible Class 11–12 Exploration";
}

function computeNextStaleOnRoundEdit(
  prevStale: PolarisJourneyState["stale"],
  round: 1 | 2 | 3
): PolarisJourneyState["stale"] {
  return {
    ...(prevStale ?? {}),
    ...(round === 1 ? { round2: true, round3: true } : {}),
    ...(round === 2 ? { round3: true } : {}),
    intersections: true,
    reflection: true,
    roadmap: true,
  };
}

export function App() {
  const [savedSnapshot, setSavedSnapshot] = useState<PolarisJourneyState | null>(
    () => loadSavedJourney()
  );
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [journey, setJourney] = useState<PolarisJourneyState>(() =>
    createInitialJourneyState()
  );

  const [displayedStage, setDisplayedStage] = useState<JourneyStage>(
    () => journey.currentStage
  );
  const [isStageExiting, setIsStageExiting] = useState(false);
  const [hasPlayedArrivalIntro, setHasPlayedArrivalIntro] = useState(false);

  const [loadingStage, setLoadingStage] = useState<JourneyStage | null>(null);
  const [stageError, setStageError] = useState<string | null>(null);
  const [fallbackReasons, setFallbackReasons] = useState<
    Partial<Record<string, string>>
  >({});

  const latestJourneyRef = useRef(journey);
  latestJourneyRef.current = journey;
  const isDemoModeRef = useRef(isDemoMode);
  isDemoModeRef.current = isDemoMode;
  const activeTopicHintRef = useRef<string | undefined>(undefined);
  const saveTimerRef = useRef<number | null>(null);
  const sessionEpochRef = useRef(0);
  const slotEpochRef = useRef<Record<RequestSlot, number>>({
    constellation: 0,
    intersection: 0,
    experience: 0,
    reflection: 0,
    trajectory: 0,
  });
  const controllersRef = useRef<Partial<Record<RequestSlot, AbortController>>>(
    {}
  );

  const cancelPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  const flushSaveNow = useCallback(() => {
    cancelPendingSave();
    const current = latestJourneyRef.current;
    if (!isDemoModeRef.current && current.highestStageIndex > 0) {
      saveJourney(current);
    }
  }, [cancelPendingSave]);

  const invalidateSlots = useCallback((slots: RequestSlot[]) => {
    for (const slot of slots) {
      slotEpochRef.current[slot] += 1;
      const controller = controllersRef.current[slot];
      if (controller) {
        controller.abort();
        delete controllersRef.current[slot];
      }
    }
    setLoadingStage((curr) =>
      curr && slots.includes(curr as RequestSlot) ? null : curr
    );
  }, []);

  const abortAllPending = useCallback(() => {
    sessionEpochRef.current += 1;
    invalidateSlots(ALL_SLOTS);
    abortAllAIRequests();
    setLoadingStage(null);
  }, [invalidateSlots]);

  const beginSlotRequest = useCallback(
    (slot: RequestSlot): { signal: AbortSignal; epoch: number } => {
      invalidateSlots([slot]);
      const epoch = slotEpochRef.current[slot];
      const controller = new AbortController();
      controllersRef.current[slot] = controller;
      return { signal: controller.signal, epoch };
    },
    [invalidateSlots]
  );

  // Debounce localStorage persistence to avoid blocking synchronous serialization per keystroke
  useEffect(() => {
    if (isDemoMode || journey.highestStageIndex <= 0) {
      return;
    }
    cancelPendingSave();
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      saveJourney(latestJourneyRef.current);
    }, SAVE_DEBOUNCE_MS);

    return () => {
      cancelPendingSave();
    };
  }, [journey, isDemoMode, cancelPendingSave]);

  // Flush immediately on stage changes and pagehide/unmount
  useEffect(() => {
    if (!isDemoMode && journey.highestStageIndex > 0) {
      flushSaveNow();
    }
  }, [journey.currentStage, isDemoMode, journey.highestStageIndex, flushSaveNow]);

  useEffect(() => {
    const handlePageHide = () => {
      flushSaveNow();
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      flushSaveNow();
      abortAllPending();
    };
  }, [flushSaveNow, abortAllPending]);

  useEffect(() => {
    if (journey.currentStage === displayedStage) {
      setIsStageExiting(false);
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    if (reducedMotion) {
      if (displayedStage === "arrival") {
        setHasPlayedArrivalIntro(true);
      }
      setDisplayedStage(journey.currentStage);
      setIsStageExiting(false);
      window.scrollTo?.({ top: 0 });
      return;
    }

    setIsStageExiting(true);
    const timer = window.setTimeout(() => {
      if (displayedStage === "arrival") {
        setHasPlayedArrivalIntro(true);
      }
      setDisplayedStage(journey.currentStage);
      setIsStageExiting(false);
      window.scrollTo?.({ top: 0, behavior: "auto" });
    }, 240);

    return () => window.clearTimeout(timer);
  }, [journey.currentStage, displayedStage]);

  const navigateToStage = useCallback(
    (stage: JourneyStage) => {
      setStageError(null);
      if (stage === "arrival" && !isDemoModeRef.current) {
        flushSaveNow();
        setSavedSnapshot(loadSavedJourney());
      }
      setJourney((prev) => {
        const idx = STAGE_ORDER.indexOf(stage);
        const nextHighest = Math.max(prev.highestStageIndex, idx);
        if (
          prev.currentStage === stage &&
          prev.highestStageIndex === nextHighest
        ) {
          return prev;
        }
        return {
          ...prev,
          currentStage: stage,
          highestStageIndex: nextHighest,
        };
      });
    },
    [flushSaveNow]
  );

  const loadRoundOptions = useCallback(
    async (
      targetRound: 2 | 3,
      nextState: PolarisJourneyState,
      forceRefresh = false
    ) => {
      const { signal, epoch } = beginSlotRequest("constellation");
      setLoadingStage("constellation");
      setStageError(null);
      try {
        const res = await fetchNextInterests(nextState, targetRound, {
          signal,
          forceRefresh,
        });
        if (signal.aborted || slotEpochRef.current.constellation !== epoch) {
          return;
        }

        setFallbackReasons((prev) => ({
          ...prev,
          [`round-${targetRound}`]: res.fallbackReason,
        }));
        setJourney((prev) => {
          const preservedSelected = prev.rounds[targetRound].selected.filter(
            (item) => res.data.options.includes(item)
          );
          const nextStale = {
            ...(prev.stale ?? {}),
            ...(targetRound === 2 ? { round2: false } : { round3: false }),
          };
          return {
            ...prev,
            constellationRound: targetRound,
            stale: nextStale,
            rounds: {
              ...prev.rounds,
              [targetRound]: {
                ...prev.rounds[targetRound],
                promptLabel: res.data.promptLabel,
                options: res.data.options,
                selected: preservedSelected,
                source: res.source,
              },
            },
          };
        });
      } catch (err) {
        if (
          isAbortError(err) ||
          signal.aborted ||
          slotEpochRef.current.constellation !== epoch
        ) {
          return;
        }
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to load curiosity sparks right now."
        );
      } finally {
        if (
          controllersRef.current.constellation?.signal === signal &&
          slotEpochRef.current.constellation === epoch
        ) {
          delete controllersRef.current.constellation;
          setLoadingStage((curr) => (curr === "constellation" ? null : curr));
        }
      }
    },
    [beginSlotRequest]
  );

  const loadIntersections = useCallback(
    async (stateSnapshot: PolarisJourneyState, forceRefresh = false) => {
      const { signal, epoch } = beginSlotRequest("intersection");
      setLoadingStage("intersection");
      setStageError(null);
      try {
        const res = await fetchIntersections(stateSnapshot, {
          signal,
          forceRefresh,
        });
        if (signal.aborted || slotEpochRef.current.intersection !== epoch) {
          return;
        }

        setFallbackReasons((prev) => ({
          ...prev,
          intersection: res.fallbackReason,
        }));
        setJourney((prev) => ({
          ...prev,
          intersections: res.data,
          intersectionsSource: res.source,
          stale: {
            ...(prev.stale ?? {}),
            intersections: false,
          },
        }));
      } catch (err) {
        if (
          isAbortError(err) ||
          signal.aborted ||
          slotEpochRef.current.intersection !== epoch
        ) {
          return;
        }
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to load career intersections right now."
        );
      } finally {
        if (
          controllersRef.current.intersection?.signal === signal &&
          slotEpochRef.current.intersection === epoch
        ) {
          delete controllersRef.current.intersection;
          setLoadingStage((curr) => (curr === "intersection" ? null : curr));
        }
      }
    },
    [beginSlotRequest]
  );

  const loadExperience = useCallback(
    async (
      stateSnapshot: PolarisJourneyState,
      type: ExperienceType,
      topicHint?: string,
      forceRefresh = false
    ) => {
      const resolvedTopic = topicHint?.trim() || activeTopicHintRef.current;
      if (topicHint?.trim()) {
        activeTopicHintRef.current = topicHint.trim();
      }
      navigateToStage("experience");
      const { signal, epoch } = beginSlotRequest("experience");
      setLoadingStage("experience");
      setStageError(null);
      try {
        const res = await fetchExperienceScenario(
          stateSnapshot,
          type,
          resolvedTopic,
          { signal, forceRefresh }
        );
        if (signal.aborted || slotEpochRef.current.experience !== epoch) {
          return;
        }

        setFallbackReasons((prev) => ({
          ...prev,
          experience: res.fallbackReason,
        }));
        setJourney((prev) => ({
          ...prev,
          currentExperience: res.data,
          experienceSource: res.source,
        }));
      } catch (err) {
        if (
          isAbortError(err) ||
          signal.aborted ||
          slotEpochRef.current.experience !== epoch
        ) {
          return;
        }
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to load this simulation right now."
        );
      } finally {
        if (
          controllersRef.current.experience?.signal === signal &&
          slotEpochRef.current.experience === epoch
        ) {
          delete controllersRef.current.experience;
          setLoadingStage((curr) => (curr === "experience" ? null : curr));
        }
      }
    },
    [beginSlotRequest, navigateToStage]
  );

  const loadReflection = useCallback(
    async (stateSnapshot: PolarisJourneyState, forceRefresh = false) => {
      navigateToStage("reflection");
      const { signal, epoch } = beginSlotRequest("reflection");
      setLoadingStage("reflection");
      setStageError(null);
      try {
        const res = await fetchReflection(stateSnapshot, {
          signal,
          forceRefresh,
        });
        if (signal.aborted || slotEpochRef.current.reflection !== epoch) {
          return;
        }

        setFallbackReasons((prev) => ({
          ...prev,
          reflection: res.fallbackReason,
        }));
        setJourney((prev) => {
          const directionStillExists =
            prev.preferredDirectionTitle &&
            res.data.directions.some(
              (d) => d.title === prev.preferredDirectionTitle
            );
          const nextPreferred = directionStillExists
            ? prev.preferredDirectionTitle
            : res.data.directions[0]?.title;
          return {
            ...prev,
            reflection: res.data,
            reflectionSource: res.source,
            preferredDirectionTitle: nextPreferred,
            stale: {
              ...(prev.stale ?? {}),
              reflection: false,
              roadmap:
                prev.roadmap && nextPreferred !== prev.roadmap.directionTitle
                  ? true
                  : prev.stale?.roadmap,
            },
          };
        });
      } catch (err) {
        if (
          isAbortError(err) ||
          signal.aborted ||
          slotEpochRef.current.reflection !== epoch
        ) {
          return;
        }
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to build your reflection right now."
        );
      } finally {
        if (
          controllersRef.current.reflection?.signal === signal &&
          slotEpochRef.current.reflection === epoch
        ) {
          delete controllersRef.current.reflection;
          setLoadingStage((curr) => (curr === "reflection" ? null : curr));
        }
      }
    },
    [beginSlotRequest, navigateToStage]
  );

  const loadRoadmap = useCallback(
    async (
      stateSnapshot: PolarisJourneyState,
      revisionNote?: string,
      forceRefresh = false
    ) => {
      const pathwayName = resolvePathwayName(stateSnapshot.selectedPathwayId);
      const directionTitle =
        stateSnapshot.preferredDirectionTitle ??
        stateSnapshot.reflection?.directions[0]?.title;

      navigateToStage("trajectory");
      const { signal, epoch } = beginSlotRequest("trajectory");
      setLoadingStage("trajectory");
      setStageError(null);
      try {
        const res = await fetchRoadmap(
          stateSnapshot,
          directionTitle,
          pathwayName,
          revisionNote,
          { signal, forceRefresh: forceRefresh || Boolean(revisionNote) }
        );
        if (signal.aborted || slotEpochRef.current.trajectory !== epoch) {
          return;
        }

        setFallbackReasons((prev) => ({
          ...prev,
          trajectory: res.fallbackReason,
        }));
        setJourney((prev) => ({
          ...prev,
          roadmap: res.data,
          roadmapSource: res.source,
          sidebarUnlocked: true,
          stale: {
            ...(prev.stale ?? {}),
            roadmap: false,
          },
        }));
      } catch (err) {
        if (
          isAbortError(err) ||
          signal.aborted ||
          slotEpochRef.current.trajectory !== epoch
        ) {
          return;
        }
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to build your roadmap right now."
        );
      } finally {
        if (
          controllersRef.current.trajectory?.signal === signal &&
          slotEpochRef.current.trajectory === epoch
        ) {
          delete controllersRef.current.trajectory;
          setLoadingStage((curr) => (curr === "trajectory" ? null : curr));
        }
      }
    },
    [beginSlotRequest, navigateToStage]
  );

  const handleStartNew = useCallback(() => {
    abortAllPending();
    cancelPendingSave();
    clearSavedJourney();
    setSavedSnapshot(null);
    setIsDemoMode(false);
    setStageError(null);
    setFallbackReasons({});
    const fresh = createInitialJourneyState();
    fresh.currentStage = "understand";
    fresh.highestStageIndex = STAGE_ORDER.indexOf("understand");
    latestJourneyRef.current = fresh;
    setJourney(fresh);
  }, [abortAllPending, cancelPendingSave]);

  const handleContinueSaved = useCallback(() => {
    if (!savedSnapshot) return;
    abortAllPending();
    setIsDemoMode(false);
    setStageError(null);
    latestJourneyRef.current = savedSnapshot;
    setJourney(savedSnapshot);
  }, [savedSnapshot, abortAllPending]);

  const handleEnterDemo = useCallback(async () => {
    abortAllPending();
    cancelPendingSave();
    const myEpoch = sessionEpochRef.current;
    const { DEMO_JOURNEY_STATE } = await import("./data/demoJourney");
    if (sessionEpochRef.current !== myEpoch) {
      return;
    }
    setIsDemoMode(true);
    setStageError(null);
    setFallbackReasons({});
    const demoCopy = { ...DEMO_JOURNEY_STATE };
    latestJourneyRef.current = demoCopy;
    setJourney(demoCopy);
  }, [abortAllPending, cancelPendingSave]);

  const handleExitDemo = useCallback(() => {
    abortAllPending();
    setIsDemoMode(false);
    setStageError(null);
    setFallbackReasons({});
    const restored =
      loadSavedJourney() ?? savedSnapshot ?? createInitialJourneyState();
    setSavedSnapshot(loadSavedJourney());
    latestJourneyRef.current = restored;
    setJourney(restored);
  }, [savedSnapshot, abortAllPending]);

  const handleResetJourney = useCallback(() => {
    abortAllPending();
    cancelPendingSave();
    clearSavedJourney();
    clearAICache();
    setSavedSnapshot(null);
    setIsDemoMode(false);
    setStageError(null);
    setFallbackReasons({});
    setHasPlayedArrivalIntro(false);
    activeTopicHintRef.current = undefined;
    const fresh = createInitialJourneyState();
    latestJourneyRef.current = fresh;
    setJourney(fresh);
  }, [abortAllPending, cancelPendingSave]);

  const handleSelectStartingState = useCallback(
    (startingState: StartingStateId) => {
      setJourney((prev) => ({ ...prev, startingState }));
    },
    []
  );

  const handleChangeOptionalInterest = useCallback(
    (optionalInterest: string) => {
      setJourney((prev) => ({ ...prev, optionalInterest }));
    },
    []
  );

  const handleBackToArrival = useCallback(() => {
    navigateToStage("arrival");
  }, [navigateToStage]);

  const handleContinueToConstellation = useCallback(() => {
    navigateToStage("constellation");
  }, [navigateToStage]);

  const handleToggleInterest = useCallback(
    (round: 1 | 2 | 3, interest: string) => {
      invalidateSlots(
        round < 3
          ? ["constellation", "intersection", "reflection", "trajectory"]
          : ["intersection", "reflection", "trajectory"]
      );
      setJourney((prev) => {
        const current = prev.rounds[round];
        const exists = current.selected.includes(interest);
        const nextSelected = exists
          ? current.selected.filter((item) => item !== interest)
          : [...current.selected, interest];
        const next: PolarisJourneyState = {
          ...prev,
          stale: computeNextStaleOnRoundEdit(prev.stale, round),
          rounds: {
            ...prev.rounds,
            [round]: {
              ...current,
              selected: nextSelected,
            },
          },
        };
        latestJourneyRef.current = next;
        return next;
      });
    },
    [invalidateSlots]
  );

  const handleAddCustomInterest = useCallback(
    (round: 1 | 2 | 3, interest: string) => {
      invalidateSlots(
        round < 3
          ? ["constellation", "intersection", "reflection", "trajectory"]
          : ["intersection", "reflection", "trajectory"]
      );
      setJourney((prev) => {
        const current = prev.rounds[round];
        const nextOptions = current.options.includes(interest)
          ? current.options
          : [interest, ...current.options];
        const nextSelected = current.selected.includes(interest)
          ? current.selected
          : [...current.selected, interest];
        const next: PolarisJourneyState = {
          ...prev,
          stale: computeNextStaleOnRoundEdit(prev.stale, round),
          rounds: {
            ...prev.rounds,
            [round]: {
              ...current,
              options: nextOptions,
              selected: nextSelected,
            },
          },
        };
        latestJourneyRef.current = next;
        return next;
      });
    },
    [invalidateSlots]
  );

  const handleUncertaintyAction = useCallback(
    async (round: 1 | 2 | 3, action: UncertaintyAction) => {
      invalidateSlots(
        round < 3
          ? ["constellation", "intersection", "reflection", "trajectory"]
          : ["intersection", "reflection", "trajectory"]
      );
      const updated: PolarisJourneyState = {
        ...latestJourneyRef.current,
        stale: computeNextStaleOnRoundEdit(
          latestJourneyRef.current.stale,
          round
        ),
        rounds: {
          ...latestJourneyRef.current.rounds,
          [round]: {
            ...latestJourneyRef.current.rounds[round],
            uncertaintyAction: action,
          },
        },
      };
      latestJourneyRef.current = updated;
      setJourney(updated);

      if (round < 3) {
        const nextRound = (round + 1) as 2 | 3;
        await loadRoundOptions(nextRound, updated, true);
      } else {
        navigateToStage("intersection");
        await loadIntersections(updated, true);
      }
    },
    [invalidateSlots, loadRoundOptions, loadIntersections, navigateToStage]
  );

  const handleSwitchRound = useCallback((r: 1 | 2 | 3) => {
    setJourney((prev) => ({ ...prev, constellationRound: r }));
  }, []);

  const handleConstellationBack = useCallback(() => {
    if (latestJourneyRef.current.constellationRound > 1) {
      setJourney((prev) => ({
        ...prev,
        constellationRound: (prev.constellationRound - 1) as 1 | 2,
      }));
    } else {
      invalidateSlots(["constellation"]);
      navigateToStage("understand");
    }
  }, [invalidateSlots, navigateToStage]);

  const handleRetryRound = useCallback(() => {
    const r = latestJourneyRef.current.constellationRound;
    if (r === 2 || r === 3) {
      void loadRoundOptions(r, latestJourneyRef.current, true);
    }
  }, [loadRoundOptions]);

  const handleConstellationNext = useCallback(async () => {
    const current = latestJourneyRef.current;
    const r = current.constellationRound;
    if (r < 3) {
      const nextRound = (r + 1) as 2 | 3;
      const needsRegen =
        nextRound === 2
          ? current.rounds[2].options.length === 0 ||
            Boolean(current.stale?.round2)
          : current.rounds[3].options.length === 0 ||
            Boolean(current.stale?.round3);

      if (
        needsRegen &&
        (!isDemoModeRef.current ||
          current.stale?.round2 ||
          current.stale?.round3)
      ) {
        await loadRoundOptions(nextRound, current);
      } else {
        setJourney((prev) => ({ ...prev, constellationRound: nextRound }));
      }
      return;
    }

    navigateToStage("intersection");
    if (current.intersections.length === 0 || current.stale?.intersections) {
      await loadIntersections(current);
    }
  }, [loadRoundOptions, loadIntersections, navigateToStage]);

  const handleNavigate = useCallback(
    (stage: JourneyStage) => {
      const current = latestJourneyRef.current;
      navigateToStage(stage);
      if (
        stage === "intersection" &&
        (current.intersections.length === 0 || current.stale?.intersections)
      ) {
        void loadIntersections(current);
      } else if (stage === "experience" && !current.currentExperience) {
        const selectedInt =
          current.intersections.find(
            (i) => i.id === current.selectedIntersectionId
          ) ?? current.intersections[0];
        void loadExperience(
          current,
          selectedInt?.suggestedExperienceType ?? "design-planning",
          selectedInt?.suggestedExperienceTopic ??
            current.preferredDirectionTitle
        );
      } else if (
        stage === "reflection" &&
        (!current.reflection || current.stale?.reflection)
      ) {
        void loadReflection(current);
      } else if (
        stage === "trajectory" &&
        (!current.roadmap || current.stale?.roadmap)
      ) {
        void loadRoadmap(current);
      }
    },
    [
      navigateToStage,
      loadIntersections,
      loadExperience,
      loadReflection,
      loadRoadmap,
    ]
  );

  const handleEditConstellation = useCallback(() => {
    navigateToStage("constellation");
  }, [navigateToStage]);

  const handleExploreAnotherDirection = useCallback(() => {
    const current = latestJourneyRef.current;
    if (current.reflection || current.highestStageIndex >= 5) {
      handleNavigate("reflection");
    } else if (current.intersections.length > 0) {
      handleNavigate("intersection");
    }
  }, [handleNavigate]);

  const handleSelectIntersection = useCallback((id: string) => {
    setJourney((prev) => ({ ...prev, selectedIntersectionId: id }));
  }, []);

  const handleLaunchExperience = useCallback(
    (item: CareerIntersection) => {
      const snapshot = {
        ...latestJourneyRef.current,
        selectedIntersectionId: item.id,
      };
      latestJourneyRef.current = snapshot;
      setJourney((prev) => ({
        ...prev,
        selectedIntersectionId: item.id,
      }));
      void loadExperience(
        snapshot,
        item.suggestedExperienceType,
        item.suggestedExperienceTopic || item.fieldName
      );
    },
    [loadExperience]
  );

  const handleRegenerateIntersections = useCallback(() => {
    void loadIntersections(latestJourneyRef.current, true);
  }, [loadIntersections]);

  const handleBackToConstellation = useCallback(() => {
    navigateToStage("constellation");
  }, [navigateToStage]);

  const handleSkipToReflection = useCallback(() => {
    void loadReflection(latestJourneyRef.current);
  }, [loadReflection]);

  const handleSwitchExperienceType = useCallback(
    (type: ExperienceType) => {
      const current = latestJourneyRef.current;
      const activeInt =
        current.intersections.find(
          (i) => i.id === current.selectedIntersectionId
        ) ?? current.intersections[0];
      void loadExperience(
        current,
        type,
        activeTopicHintRef.current ??
          activeInt?.suggestedExperienceTopic ??
          current.preferredDirectionTitle,
        Boolean(stageError)
      );
    },
    [loadExperience, stageError]
  );

  const handleBackToIntersection = useCallback(() => {
    navigateToStage("intersection");
  }, [navigateToStage]);

  const handleContinueToReflection = useCallback(() => {
    void loadReflection(latestJourneyRef.current);
  }, [loadReflection]);

  const handleSubmitExperienceFeedback = useCallback(
    (feedback: ExperienceFeedback) => {
      invalidateSlots(["reflection", "trajectory"]);
      const filtered = latestJourneyRef.current.experiencesCompleted.filter(
        (item) => item.experienceId !== feedback.experienceId
      );
      const shouldMarkReflectionStale = Boolean(
        latestJourneyRef.current.reflection
      );
      const nextState: PolarisJourneyState = {
        ...latestJourneyRef.current,
        experiencesCompleted: [...filtered, feedback],
        stale: {
          ...(latestJourneyRef.current.stale ?? {}),
          ...(shouldMarkReflectionStale
            ? { reflection: true, roadmap: true }
            : {}),
        },
      };
      latestJourneyRef.current = nextState;
      setJourney((prev) => {
        const prevFiltered = prev.experiencesCompleted.filter(
          (item) => item.experienceId !== feedback.experienceId
        );
        return {
          ...prev,
          experiencesCompleted: [...prevFiltered, feedback],
          stale: {
            ...(prev.stale ?? {}),
            ...(prev.reflection ? { reflection: true, roadmap: true } : {}),
          },
        };
      });
    },
    [invalidateSlots]
  );

  const handleSelectDirection = useCallback(
    (title: string) => {
      invalidateSlots(["trajectory"]);
      const roadmapOutdated = Boolean(
        latestJourneyRef.current.roadmap &&
          title !== latestJourneyRef.current.roadmap.directionTitle
      );
      latestJourneyRef.current = {
        ...latestJourneyRef.current,
        preferredDirectionTitle: title,
        stale: {
          ...(latestJourneyRef.current.stale ?? {}),
          roadmap: roadmapOutdated,
        },
      };
      setJourney((prev) => ({
        ...prev,
        preferredDirectionTitle: title,
        stale: {
          ...(prev.stale ?? {}),
          roadmap: Boolean(
            prev.roadmap && title !== prev.roadmap.directionTitle
          ),
        },
      }));
    },
    [invalidateSlots]
  );

  const handleTryReflectionExperience = useCallback(
    (type: ExperienceType, topicHint: string) => {
      void loadExperience(latestJourneyRef.current, type, topicHint);
    },
    [loadExperience]
  );

  const handleRegenerateReflection = useCallback(() => {
    void loadReflection(latestJourneyRef.current, true);
  }, [loadReflection]);

  const handleBackToExperience = useCallback(() => {
    navigateToStage("experience");
  }, [navigateToStage]);

  const handleContinueToPathways = useCallback(() => {
    navigateToStage("pathways");
  }, [navigateToStage]);

  const handleSelectPathway = useCallback(
    (id: string) => {
      invalidateSlots(["trajectory"]);
      const nextName = resolvePathwayName(id);
      const roadmapOutdated = Boolean(
        latestJourneyRef.current.roadmap &&
          nextName !== latestJourneyRef.current.roadmap.pathwayName
      );
      latestJourneyRef.current = {
        ...latestJourneyRef.current,
        selectedPathwayId: id,
        stale: {
          ...(latestJourneyRef.current.stale ?? {}),
          roadmap: roadmapOutdated || latestJourneyRef.current.stale?.roadmap,
        },
      };
      setJourney((prev) => ({
        ...prev,
        selectedPathwayId: id,
        stale: {
          ...(prev.stale ?? {}),
          roadmap:
            Boolean(prev.roadmap && nextName !== prev.roadmap.pathwayName) ||
            prev.stale?.roadmap,
        },
      }));
    },
    [invalidateSlots]
  );

  const handleChangeComparedPathways = useCallback(
    (comparedPathwayIds: [string, string]) => {
      latestJourneyRef.current = {
        ...latestJourneyRef.current,
        comparedPathwayIds,
      };
      setJourney((prev) => ({ ...prev, comparedPathwayIds }));
    },
    []
  );

  const handleBackToReflection = useCallback(() => {
    navigateToStage("reflection");
  }, [navigateToStage]);

  const handleBuildRoadmap = useCallback(() => {
    void loadRoadmap(latestJourneyRef.current);
  }, [loadRoadmap]);

  const handleReviseRoadmap = useCallback(
    (note: string) => {
      void loadRoadmap(latestJourneyRef.current, note, true);
    },
    [loadRoadmap]
  );

  const handleBackToPathways = useCallback(() => {
    navigateToStage("pathways");
  }, [navigateToStage]);

  const handleToggleRoadmapTask = useCallback((taskId: string) => {
    setJourney((prev) => {
      if (!prev.roadmap) return prev;
      return {
        ...prev,
        roadmap: {
          ...prev.roadmap,
          weeklyPlan: prev.roadmap.weeklyPlan.map((task) =>
            task.id === taskId ? { ...task, completed: !task.completed } : task
          ),
        },
      };
    });
  }, []);

  const hasSavedProgress = Boolean(
    savedSnapshot && savedSnapshot.highestStageIndex > 0
  );

  const hasRound1Progress =
    journey.rounds[1].selected.length > 0 ||
    Boolean(journey.rounds[1].uncertaintyAction);
  const hasRound2Progress =
    journey.rounds[2].selected.length > 0 ||
    Boolean(journey.rounds[2].uncertaintyAction);
  const hasRound3Progress =
    journey.rounds[3].selected.length > 0 ||
    Boolean(journey.rounds[3].uncertaintyAction);
  const hasConstellationCompleted =
    (hasRound1Progress && hasRound2Progress && hasRound3Progress) ||
    journey.intersections.length > 0;

  const unlockedStages = useMemo<NavStageFlags>(
    () => ({
      understand:
        journey.highestStageIndex >= 1 || Boolean(journey.startingState),
      constellation:
        journey.highestStageIndex >= 2 ||
        Boolean(journey.startingState) ||
        hasRound1Progress,
      intersection:
        journey.intersections.length > 0 ||
        (hasConstellationCompleted && journey.highestStageIndex >= 3),
      experience:
        Boolean(journey.currentExperience) ||
        journey.experiencesCompleted.length > 0 ||
        (journey.intersections.length > 0 && journey.highestStageIndex >= 3),
      reflection:
        Boolean(journey.reflection) ||
        (journey.intersections.length > 0 && journey.highestStageIndex >= 5),
      pathways: Boolean(journey.reflection) && journey.highestStageIndex >= 5,
      trajectory:
        Boolean(journey.roadmap) ||
        (Boolean(journey.reflection) && journey.highestStageIndex >= 6),
    }),
    [
      journey.highestStageIndex,
      journey.startingState,
      hasRound1Progress,
      journey.intersections.length,
      hasConstellationCompleted,
      journey.currentExperience,
      journey.experiencesCompleted.length,
      journey.reflection,
      journey.roadmap,
    ]
  );

  const completedStages = useMemo<NavStageFlags>(
    () => ({
      understand:
        Boolean(journey.startingState) || journey.highestStageIndex > 1,
      constellation: hasConstellationCompleted,
      intersection:
        journey.intersections.length > 0 && !journey.stale?.intersections,
      experience: journey.experiencesCompleted.some(
        (e) => e.completed || e.skipped
      ),
      reflection: Boolean(journey.reflection) && !journey.stale?.reflection,
      pathways:
        Boolean(journey.selectedPathwayId) && !journey.stale?.reflection,
      trajectory: Boolean(journey.roadmap) && !journey.stale?.roadmap,
    }),
    [
      journey.startingState,
      journey.highestStageIndex,
      hasConstellationCompleted,
      journey.intersections.length,
      journey.stale?.intersections,
      journey.stale?.reflection,
      journey.stale?.roadmap,
      journey.experiencesCompleted,
      journey.reflection,
      journey.selectedPathwayId,
      journey.roadmap,
    ]
  );

  const staleStages = useMemo<NavStageFlags>(
    () => ({
      intersection: Boolean(
        journey.stale?.intersections && journey.intersections.length > 0
      ),
      reflection: Boolean(journey.stale?.reflection && journey.reflection),
      pathways: Boolean(
        journey.stale?.reflection && journey.highestStageIndex >= 6
      ),
      trajectory: Boolean(
        (journey.stale?.roadmap || journey.stale?.reflection) && journey.roadmap
      ),
    }),
    [
      journey.stale?.intersections,
      journey.stale?.reflection,
      journey.stale?.roadmap,
      journey.intersections.length,
      journey.reflection,
      journey.highestStageIndex,
      journey.roadmap,
    ]
  );

  const canExploreAnotherDirection = Boolean(
    journey.reflection || journey.intersections.length > 0
  );

  const studentInterests = useMemo(
    () => [
      ...journey.rounds[1].selected,
      ...journey.rounds[2].selected,
      ...journey.rounds[3].selected,
    ],
    [
      journey.rounds[1].selected,
      journey.rounds[2].selected,
      journey.rounds[3].selected,
    ]
  );

  const exploredIntersections = useMemo(
    () => journey.intersections.map((i) => i.fieldName),
    [journey.intersections]
  );

  const completedExperienceCount = useMemo(
    () => journey.experiencesCompleted.filter((e) => e.completed).length,
    [journey.experiencesCompleted]
  );

  return (
    <StarfieldShell
      currentStage={displayedStage}
      sidebarUnlocked={Boolean(journey.sidebarUnlocked)}
      unlockedStages={unlockedStages}
      completedStages={completedStages}
      staleStages={staleStages}
      canExploreAnotherDirection={canExploreAnotherDirection}
      isDemoMode={isDemoMode}
      animateStarfieldIntro={!hasPlayedArrivalIntro}
      isTransitioning={isStageExiting}
      onNavigate={handleNavigate}
      onEditConstellation={handleEditConstellation}
      onExploreAnotherDirection={handleExploreAnotherDirection}
      onExitDemo={handleExitDemo}
      onResetJourney={handleResetJourney}
    >
      {displayedStage === "arrival" && (
        <StageArrival
          hasSavedProgress={hasSavedProgress}
          playFullIntro={!hasPlayedArrivalIntro}
          onStartNew={handleStartNew}
          onContinueSaved={handleContinueSaved}
          onEnterDemo={handleEnterDemo}
        />
      )}

      {displayedStage !== "arrival" && (
        <Suspense fallback={<CelestialLoader label="Illuminating stage..." />}>
          {displayedStage === "understand" && (
            <StageUnderstand
              startingState={journey.startingState}
              optionalInterest={journey.optionalInterest}
              onSelectStartingState={handleSelectStartingState}
              onChangeOptionalInterest={handleChangeOptionalInterest}
              onBack={handleBackToArrival}
              onContinue={handleContinueToConstellation}
            />
          )}

          {displayedStage === "constellation" && (
            <StageConstellation
              currentRound={journey.constellationRound}
              rounds={journey.rounds}
              loadingRound={loadingStage === "constellation"}
              errorMessage={stageError}
              fallbackReason={
                fallbackReasons[`round-${journey.constellationRound}`]
              }
              onToggleInterest={handleToggleInterest}
              onAddCustomInterest={handleAddCustomInterest}
              onUncertaintyAction={handleUncertaintyAction}
              onSwitchRound={handleSwitchRound}
              onNextStep={handleConstellationNext}
              onBack={handleConstellationBack}
              onRetryRound={handleRetryRound}
            />
          )}

          {displayedStage === "intersection" && (
            <StageIntersection
              intersections={journey.intersections}
              source={journey.intersectionsSource}
              fallbackReason={fallbackReasons.intersection}
              selectedIntersectionId={journey.selectedIntersectionId}
              loading={loadingStage === "intersection"}
              errorMessage={stageError}
              onSelectIntersection={handleSelectIntersection}
              onLaunchExperience={handleLaunchExperience}
              onRegenerate={handleRegenerateIntersections}
              onBack={handleBackToConstellation}
              onSkipToReflection={handleSkipToReflection}
            />
          )}

          {displayedStage === "experience" && (
            <StageExperience
              scenario={journey.currentExperience}
              source={journey.experienceSource}
              fallbackReason={fallbackReasons.experience}
              loading={loadingStage === "experience"}
              errorMessage={stageError}
              completedCount={completedExperienceCount}
              onSwitchType={handleSwitchExperienceType}
              onSubmitFeedback={handleSubmitExperienceFeedback}
              onBack={handleBackToIntersection}
              onContinueToReflection={handleContinueToReflection}
            />
          )}

          {displayedStage === "reflection" && (
            <StageReflection
              reflection={journey.reflection}
              source={journey.reflectionSource}
              fallbackReason={fallbackReasons.reflection}
              preferredDirectionTitle={journey.preferredDirectionTitle}
              studentInterests={studentInterests}
              optionalInterest={journey.optionalInterest}
              exploredIntersections={exploredIntersections}
              experiencesCompleted={journey.experiencesCompleted}
              loading={loadingStage === "reflection"}
              errorMessage={stageError}
              onSelectDirection={handleSelectDirection}
              onTryExperience={handleTryReflectionExperience}
              onRegenerate={handleRegenerateReflection}
              onBack={handleBackToExperience}
              onContinueToPathways={handleContinueToPathways}
            />
          )}

          {displayedStage === "pathways" && (
            <>
              {journey.stale?.reflection && (
                <div className="banner-notice" role="status">
                  <span>
                    Your curiosity constellation changed since your last
                    reflection.
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={handleRegenerateReflection}
                  >
                    Refresh Reflection
                  </button>
                </div>
              )}
              <StagePathways
                preferredDirectionTitle={journey.preferredDirectionTitle}
                selectedPathwayId={journey.selectedPathwayId}
                comparedPathwayIds={journey.comparedPathwayIds}
                onSelectPathway={handleSelectPathway}
                onChangeCompared={handleChangeComparedPathways}
                onBack={handleBackToReflection}
                onBuildRoadmap={handleBuildRoadmap}
              />
            </>
          )}

          {displayedStage === "trajectory" && (
            <StageTrajectory
              roadmap={journey.roadmap}
              source={journey.roadmapSource}
              fallbackReason={fallbackReasons.trajectory}
              loading={loadingStage === "trajectory"}
              errorMessage={stageError}
              onToggleTask={handleToggleRoadmapTask}
              onReviseRoadmap={handleReviseRoadmap}
              onExploreAnotherDirection={handleExploreAnotherDirection}
              onBack={handleBackToPathways}
            />
          )}
        </Suspense>
      )}
    </StarfieldShell>
  );
}

export default App;
