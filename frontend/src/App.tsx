import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StageArrival } from "./components/StageArrival";
import { StageConstellation } from "./components/StageConstellation";
import { StageExperience } from "./components/StageExperience";
import { StageIntersection } from "./components/StageIntersection";
import { StagePathways } from "./components/StagePathways";
import { StageReflection } from "./components/StageReflection";
import { StageTrajectory } from "./components/StageTrajectory";
import { StageUnderstand } from "./components/StageUnderstand";
import { StarfieldShell, type NavStageFlags } from "./components/StarfieldShell";
import { DEMO_JOURNEY_STATE } from "./data/demoJourney";
import { INDIAN_PATHWAYS } from "./data/pathways";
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

type RequestSlot =
  | "constellation"
  | "intersection"
  | "experience"
  | "reflection"
  | "trajectory";

const SAVE_DEBOUNCE_MS = 250;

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

  const abortSlot = useCallback((slot: RequestSlot) => {
    const controller = controllersRef.current[slot];
    if (controller) {
      controller.abort();
      delete controllersRef.current[slot];
    }
  }, []);

  const abortAllPending = useCallback(() => {
    (Object.keys(controllersRef.current) as RequestSlot[]).forEach((slot) => {
      controllersRef.current[slot]?.abort();
      delete controllersRef.current[slot];
    });
    abortAllAIRequests();
    setLoadingStage(null);
  }, []);

  const beginSlotRequest = useCallback(
    (slot: RequestSlot): AbortSignal => {
      abortSlot(slot);
      const controller = new AbortController();
      controllersRef.current[slot] = controller;
      return controller.signal;
    },
    [abortSlot]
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
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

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

  const navigateToStage = useCallback((stage: JourneyStage) => {
    setStageError(null);
    if (stage === "arrival" && !isDemoModeRef.current) {
      flushSaveNow();
      setSavedSnapshot(loadSavedJourney());
    }
    setJourney((prev) => {
      const idx = STAGE_ORDER.indexOf(stage);
      const nextHighest = Math.max(prev.highestStageIndex, idx);
      if (prev.currentStage === stage && prev.highestStageIndex === nextHighest) {
        return prev;
      }
      return {
        ...prev,
        currentStage: stage,
        highestStageIndex: nextHighest,
      };
    });
  }, [flushSaveNow]);

  const loadRoundOptions = useCallback(
    async (
      targetRound: 2 | 3,
      nextState: PolarisJourneyState,
      forceRefresh = false
    ) => {
      const signal = beginSlotRequest("constellation");
      setLoadingStage("constellation");
      setStageError(null);
      try {
        const res = await fetchNextInterests(nextState, targetRound, {
          signal,
          forceRefresh,
        });
        if (signal.aborted) return;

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
        if (isAbortError(err) || signal.aborted) return;
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to load curiosity sparks right now."
        );
      } finally {
        if (controllersRef.current.constellation?.signal === signal) {
          delete controllersRef.current.constellation;
          setLoadingStage((curr) => (curr === "constellation" ? null : curr));
        }
      }
    },
    [beginSlotRequest]
  );

  const loadIntersections = useCallback(
    async (stateSnapshot: PolarisJourneyState, forceRefresh = false) => {
      const signal = beginSlotRequest("intersection");
      setLoadingStage("intersection");
      setStageError(null);
      try {
        const res = await fetchIntersections(stateSnapshot, {
          signal,
          forceRefresh,
        });
        if (signal.aborted) return;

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
        if (isAbortError(err) || signal.aborted) return;
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to load career intersections right now."
        );
      } finally {
        if (controllersRef.current.intersection?.signal === signal) {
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
      const signal = beginSlotRequest("experience");
      setLoadingStage("experience");
      setStageError(null);
      try {
        const res = await fetchExperienceScenario(
          stateSnapshot,
          type,
          resolvedTopic,
          { signal, forceRefresh }
        );
        if (signal.aborted) return;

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
        if (isAbortError(err) || signal.aborted) return;
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to load this simulation right now."
        );
      } finally {
        if (controllersRef.current.experience?.signal === signal) {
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
      const signal = beginSlotRequest("reflection");
      setLoadingStage("reflection");
      setStageError(null);
      try {
        const res = await fetchReflection(stateSnapshot, {
          signal,
          forceRefresh,
        });
        if (signal.aborted) return;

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
        if (isAbortError(err) || signal.aborted) return;
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to build your reflection right now."
        );
      } finally {
        if (controllersRef.current.reflection?.signal === signal) {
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
      const pathwayObj = INDIAN_PATHWAYS.find(
        (p) => p.id === stateSnapshot.selectedPathwayId
      );
      const pathwayName =
        pathwayObj?.name ?? "Flexible Class 11–12 Exploration";
      const directionTitle =
        stateSnapshot.preferredDirectionTitle ??
        stateSnapshot.reflection?.directions[0]?.title;

      navigateToStage("trajectory");
      const signal = beginSlotRequest("trajectory");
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
        if (signal.aborted) return;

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
        if (isAbortError(err) || signal.aborted) return;
        setStageError(
          err instanceof Error
            ? err.message
            : "Unable to build your roadmap right now."
        );
      } finally {
        if (controllersRef.current.trajectory?.signal === signal) {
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

  const handleEnterDemo = useCallback(() => {
    abortAllPending();
    cancelPendingSave();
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
    const restored = loadSavedJourney() ?? savedSnapshot ?? createInitialJourneyState();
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

  const handleSelectStartingState = useCallback((startingState: StartingStateId) => {
    setJourney((prev) => ({ ...prev, startingState }));
  }, []);

  const handleToggleInterest = useCallback((round: 1 | 2 | 3, interest: string) => {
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
  }, []);

  const handleAddCustomInterest = useCallback(
    (round: 1 | 2 | 3, interest: string) => {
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
    []
  );

  const handleUncertaintyAction = useCallback(
    async (round: 1 | 2 | 3, action: UncertaintyAction) => {
      const updated: PolarisJourneyState = {
        ...latestJourneyRef.current,
        stale: computeNextStaleOnRoundEdit(latestJourneyRef.current.stale, round),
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
    [loadRoundOptions, loadIntersections, navigateToStage]
  );

  const handleConstellationNext = useCallback(async () => {
    const current = latestJourneyRef.current;
    const r = current.constellationRound;
    if (r < 3) {
      const nextRound = (r + 1) as 2 | 3;
      const needsRegen =
        nextRound === 2
          ? current.rounds[2].options.length === 0 || Boolean(current.stale?.round2)
          : current.rounds[3].options.length === 0 || Boolean(current.stale?.round3);

      if (
        needsRegen &&
        (!isDemoModeRef.current || current.stale?.round2 || current.stale?.round3)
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
          selectedInt?.suggestedExperienceTopic ?? current.preferredDirectionTitle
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
    [navigateToStage, loadIntersections, loadExperience, loadReflection, loadRoadmap]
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

  const handleSubmitExperienceFeedback = useCallback(
    (feedback: ExperienceFeedback) => {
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
    []
  );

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
      understand: journey.highestStageIndex >= 1 || Boolean(journey.startingState),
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
      understand: Boolean(journey.startingState) || journey.highestStageIndex > 1,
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
    [journey.rounds]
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

      {displayedStage === "understand" && (
        <StageUnderstand
          startingState={journey.startingState}
          optionalInterest={journey.optionalInterest}
          onSelectStartingState={handleSelectStartingState}
          onChangeOptionalInterest={(optionalInterest) =>
            setJourney((prev) => ({ ...prev, optionalInterest }))
          }
          onBack={() => navigateToStage("arrival")}
          onContinue={() => navigateToStage("constellation")}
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
          onSwitchRound={(r) =>
            setJourney((prev) => ({ ...prev, constellationRound: r }))
          }
          onNextStep={handleConstellationNext}
          onBack={() => {
            if (journey.constellationRound > 1) {
              setJourney((prev) => ({
                ...prev,
                constellationRound: (prev.constellationRound - 1) as 1 | 2,
              }));
            } else {
              navigateToStage("understand");
            }
          }}
          onRetryRound={() => {
            const r = latestJourneyRef.current.constellationRound;
            if (r === 2 || r === 3) {
              void loadRoundOptions(r, latestJourneyRef.current, true);
            }
          }}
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
          onSelectIntersection={(id) =>
            setJourney((prev) => ({ ...prev, selectedIntersectionId: id }))
          }
          onLaunchExperience={(item: CareerIntersection) => {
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
          }}
          onRegenerate={() =>
            void loadIntersections(latestJourneyRef.current, true)
          }
          onBack={() => navigateToStage("constellation")}
          onSkipToReflection={() =>
            void loadReflection(latestJourneyRef.current)
          }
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
          onSwitchType={(type) => {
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
          }}
          onSubmitFeedback={handleSubmitExperienceFeedback}
          onBack={() => navigateToStage("intersection")}
          onContinueToReflection={() =>
            void loadReflection(latestJourneyRef.current)
          }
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
          onSelectDirection={(title) => {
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
          }}
          onTryExperience={(type, topicHint) =>
            void loadExperience(latestJourneyRef.current, type, topicHint)
          }
          onRegenerate={() =>
            void loadReflection(latestJourneyRef.current, true)
          }
          onBack={() => navigateToStage("experience")}
          onContinueToPathways={() => navigateToStage("pathways")}
        />
      )}

      {displayedStage === "pathways" && (
        <>
          {journey.stale?.reflection && (
            <div className="banner-notice" role="status">
              <span>
                Your curiosity constellation changed since your last reflection.
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  void loadReflection(latestJourneyRef.current, true)
                }
              >
                Refresh Reflection
              </button>
            </div>
          )}
          <StagePathways
            preferredDirectionTitle={journey.preferredDirectionTitle}
            selectedPathwayId={journey.selectedPathwayId}
            comparedPathwayIds={journey.comparedPathwayIds}
            onSelectPathway={(id) => {
              const selectedObj = INDIAN_PATHWAYS.find((p) => p.id === id);
              const roadmapOutdated = Boolean(
                latestJourneyRef.current.roadmap &&
                  selectedObj &&
                  selectedObj.name !== latestJourneyRef.current.roadmap.pathwayName
              );
              latestJourneyRef.current = {
                ...latestJourneyRef.current,
                selectedPathwayId: id,
                stale: {
                  ...(latestJourneyRef.current.stale ?? {}),
                  roadmap:
                    roadmapOutdated || latestJourneyRef.current.stale?.roadmap,
                },
              };
              setJourney((prev) => ({
                ...prev,
                selectedPathwayId: id,
                stale: {
                  ...(prev.stale ?? {}),
                  roadmap:
                    Boolean(
                      prev.roadmap &&
                        selectedObj &&
                        selectedObj.name !== prev.roadmap.pathwayName
                    ) || prev.stale?.roadmap,
                },
              }));
            }}
            onChangeCompared={(comparedPathwayIds) => {
              latestJourneyRef.current = {
                ...latestJourneyRef.current,
                comparedPathwayIds,
              };
              setJourney((prev) => ({ ...prev, comparedPathwayIds }));
            }}
            onBack={() => navigateToStage("reflection")}
            onBuildRoadmap={() => void loadRoadmap(latestJourneyRef.current)}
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
          onReviseRoadmap={(note) =>
            void loadRoadmap(latestJourneyRef.current, note, true)
          }
          onExploreAnotherDirection={handleExploreAnotherDirection}
          onBack={() => navigateToStage("pathways")}
        />
      )}
    </StarfieldShell>
  );
}

export default App;
