import { useEffect, useRef, useState } from "react";
import { StageArrival } from "./components/StageArrival";
import { StageConstellation } from "./components/StageConstellation";
import { StageExperience } from "./components/StageExperience";
import { StageIntersection } from "./components/StageIntersection";
import { StagePathways } from "./components/StagePathways";
import { StageReflection } from "./components/StageReflection";
import { StageTrajectory } from "./components/StageTrajectory";
import { StageUnderstand } from "./components/StageUnderstand";
import { StarfieldShell } from "./components/StarfieldShell";
import { DEMO_JOURNEY_STATE } from "./data/demoJourney";
import { INDIAN_PATHWAYS } from "./data/pathways";
import {
  fetchExperienceScenario,
  fetchIntersections,
  fetchNextInterests,
  fetchReflection,
  fetchRoadmap,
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
  const activeTopicHintRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!isDemoMode && journey.highestStageIndex > 0) {
      saveJourney(journey);
      setSavedSnapshot(journey);
    }
  }, [journey, isDemoMode]);

  useEffect(() => {
    if (journey.currentStage === displayedStage) {
      setIsStageExiting(false);
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      if (displayedStage === "arrival") {
        setHasPlayedArrivalIntro(true);
      }
      setDisplayedStage(journey.currentStage);
      setIsStageExiting(false);
      window.scrollTo({ top: 0 });
      return;
    }

    setIsStageExiting(true);
    const timer = window.setTimeout(() => {
      if (displayedStage === "arrival") {
        setHasPlayedArrivalIntro(true);
      }
      setDisplayedStage(journey.currentStage);
      setIsStageExiting(false);
      window.scrollTo({ top: 0, behavior: "auto" });
    }, 240);

    return () => window.clearTimeout(timer);
  }, [journey.currentStage, displayedStage]);

  const navigateToStage = (stage: JourneyStage) => {
    setStageError(null);
    setJourney((prev) => {
      const idx = STAGE_ORDER.indexOf(stage);
      return {
        ...prev,
        currentStage: stage,
        highestStageIndex: Math.max(prev.highestStageIndex, idx),
      };
    });
  };

  const loadRoundOptions = async (
    targetRound: 2 | 3,
    nextState: PolarisJourneyState
  ) => {
    setLoadingStage("constellation");
    setStageError(null);
    try {
      const res = await fetchNextInterests(nextState, targetRound);
      setFallbackReasons((prev) => ({
        ...prev,
        [`round-${targetRound}`]: res.fallbackReason,
      }));
      setJourney((prev) => {
        const preservedSelected = prev.rounds[targetRound].selected.filter((item) =>
          res.data.options.includes(item)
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
      setStageError(
        err instanceof Error
          ? err.message
          : "Unable to load curiosity sparks right now."
      );
    } finally {
      setLoadingStage(null);
    }
  };

  const loadIntersections = async (stateSnapshot: PolarisJourneyState) => {
    setLoadingStage("intersection");
    setStageError(null);
    try {
      const res = await fetchIntersections(stateSnapshot);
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
      setStageError(
        err instanceof Error
          ? err.message
          : "Unable to load career intersections right now."
      );
    } finally {
      setLoadingStage(null);
    }
  };

  const loadExperience = async (
    stateSnapshot: PolarisJourneyState,
    type: ExperienceType,
    topicHint?: string
  ) => {
    const resolvedTopic = topicHint?.trim() || activeTopicHintRef.current;
    if (topicHint?.trim()) {
      activeTopicHintRef.current = topicHint.trim();
    }
    navigateToStage("experience");
    setLoadingStage("experience");
    setStageError(null);
    try {
      const res = await fetchExperienceScenario(
        stateSnapshot,
        type,
        resolvedTopic
      );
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
      setStageError(
        err instanceof Error
          ? err.message
          : "Unable to load this simulation right now."
      );
    } finally {
      setLoadingStage(null);
    }
  };

  const loadReflection = async (stateSnapshot: PolarisJourneyState) => {
    navigateToStage("reflection");
    setLoadingStage("reflection");
    setStageError(null);
    try {
      const res = await fetchReflection(stateSnapshot);
      setFallbackReasons((prev) => ({
        ...prev,
        reflection: res.fallbackReason,
      }));
      setJourney((prev) => {
        const directionStillExists =
          prev.preferredDirectionTitle &&
          res.data.directions.some((d) => d.title === prev.preferredDirectionTitle);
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
      setStageError(
        err instanceof Error
          ? err.message
          : "Unable to build your reflection right now."
      );
    } finally {
      setLoadingStage(null);
    }
  };

  const loadRoadmap = async (
    stateSnapshot: PolarisJourneyState,
    revisionNote?: string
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
    setLoadingStage("trajectory");
    setStageError(null);
    try {
      const res = await fetchRoadmap(
        stateSnapshot,
        directionTitle,
        pathwayName,
        revisionNote
      );
      setFallbackReasons((prev) => ({
        ...prev,
        trajectory: res.fallbackReason,
      }));
      setJourney((prev) => ({
        ...prev,
        roadmap: res.data,
        roadmapSource: res.source,
        stale: {
          ...(prev.stale ?? {}),
          roadmap: false,
        },
      }));
    } catch (err) {
      setStageError(
        err instanceof Error
          ? err.message
          : "Unable to build your roadmap right now."
      );
    } finally {
      setLoadingStage(null);
    }
  };

  const handleStartNew = () => {
    clearSavedJourney();
    setSavedSnapshot(null);
    setIsDemoMode(false);
    setFallbackReasons({});
    const fresh = createInitialJourneyState();
    fresh.currentStage = "understand";
    fresh.highestStageIndex = STAGE_ORDER.indexOf("understand");
    setJourney(fresh);
  };

  const handleContinueSaved = () => {
    if (!savedSnapshot) return;
    setIsDemoMode(false);
    setStageError(null);
    setJourney(savedSnapshot);
  };

  const handleEnterDemo = () => {
    setIsDemoMode(true);
    setStageError(null);
    setFallbackReasons({});
    setJourney({ ...DEMO_JOURNEY_STATE });
  };

  const handleExitDemo = () => {
    setIsDemoMode(false);
    setStageError(null);
    setFallbackReasons({});
    setJourney(savedSnapshot ?? createInitialJourneyState());
  };

  const handleResetJourney = () => {
    clearSavedJourney();
    setSavedSnapshot(null);
    setIsDemoMode(false);
    setStageError(null);
    setFallbackReasons({});
    setHasPlayedArrivalIntro(false);
    activeTopicHintRef.current = undefined;
    const fresh = createInitialJourneyState();
    latestJourneyRef.current = fresh;
    setJourney(fresh);
  };

  const handleSelectStartingState = (startingState: StartingStateId) => {
    setJourney((prev) => ({ ...prev, startingState }));
  };

  const computeNextStaleOnRoundEdit = (
    prevStale: PolarisJourneyState["stale"],
    round: 1 | 2 | 3
  ): PolarisJourneyState["stale"] => ({
    ...(prevStale ?? {}),
    ...(round === 1 ? { round2: true, round3: true } : {}),
    ...(round === 2 ? { round3: true } : {}),
    intersections: true,
    reflection: true,
    roadmap: true,
  });

  const handleToggleInterest = (round: 1 | 2 | 3, interest: string) => {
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
  };

  const handleAddCustomInterest = (round: 1 | 2 | 3, interest: string) => {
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
  };

  const handleUncertaintyAction = async (
    round: 1 | 2 | 3,
    action: UncertaintyAction
  ) => {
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
      await loadRoundOptions(nextRound, updated);
    } else {
      navigateToStage("intersection");
      await loadIntersections(updated);
    }
  };

  const handleConstellationNext = async () => {
    const current = latestJourneyRef.current;
    const r = current.constellationRound;
    if (r < 3) {
      const nextRound = (r + 1) as 2 | 3;
      const needsRegen =
        nextRound === 2
          ? current.rounds[2].options.length === 0 || Boolean(current.stale?.round2)
          : current.rounds[3].options.length === 0 || Boolean(current.stale?.round3);

      if (needsRegen && (!isDemoMode || current.stale?.round2 || current.stale?.round3)) {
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
  };

  const handleNavigate = (stage: JourneyStage) => {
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
  };

  const handleEditConstellation = () => {
    navigateToStage("constellation");
  };

  const handleExploreAnotherDirection = () => {
    const current = latestJourneyRef.current;
    if (current.reflection || current.highestStageIndex >= 5) {
      handleNavigate("reflection");
    } else if (current.intersections.length > 0) {
      handleNavigate("intersection");
    }
  };

  const handleSubmitExperienceFeedback = (feedback: ExperienceFeedback) => {
    const filtered = latestJourneyRef.current.experiencesCompleted.filter(
      (item) => item.experienceId !== feedback.experienceId
    );
    const shouldMarkReflectionStale = Boolean(latestJourneyRef.current.reflection);
    const nextState: PolarisJourneyState = {
      ...latestJourneyRef.current,
      experiencesCompleted: [...filtered, feedback],
      stale: {
        ...(latestJourneyRef.current.stale ?? {}),
        ...(shouldMarkReflectionStale ? { reflection: true, roadmap: true } : {}),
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
  };

  const handleToggleRoadmapTask = (taskId: string) => {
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
  };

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

  const unlockedStages: Partial<Record<JourneyStage, boolean>> = {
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
    pathways:
      Boolean(journey.reflection) && journey.highestStageIndex >= 5,
    trajectory:
      Boolean(journey.roadmap) ||
      (Boolean(journey.reflection) && journey.highestStageIndex >= 6),
  };

  const completedStages: Partial<Record<JourneyStage, boolean>> = {
    understand: Boolean(journey.startingState) || journey.highestStageIndex > 1,
    constellation: hasConstellationCompleted,
    intersection: journey.intersections.length > 0 && !journey.stale?.intersections,
    experience: journey.experiencesCompleted.some((e) => e.completed || e.skipped),
    reflection: Boolean(journey.reflection) && !journey.stale?.reflection,
    pathways: Boolean(journey.selectedPathwayId) && !journey.stale?.reflection,
    trajectory: Boolean(journey.roadmap) && !journey.stale?.roadmap,
  };

  const staleStages: Partial<Record<JourneyStage, boolean>> = {
    intersection: Boolean(journey.stale?.intersections && journey.intersections.length > 0),
    reflection: Boolean(journey.stale?.reflection && journey.reflection),
    pathways: Boolean(journey.stale?.reflection && journey.highestStageIndex >= 6),
    trajectory: Boolean((journey.stale?.roadmap || journey.stale?.reflection) && journey.roadmap),
  };

  const canExploreAnotherDirection = Boolean(
    journey.reflection || journey.intersections.length > 0
  );

  return (
    <StarfieldShell
      currentStage={displayedStage}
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
          fallbackReason={fallbackReasons[`round-${journey.constellationRound}`]}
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
            const r = journey.constellationRound;
            if (r === 2 || r === 3) {
              void loadRoundOptions(r, journey);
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
          onRegenerate={() => void loadIntersections(journey)}
          onBack={() => navigateToStage("constellation")}
          onSkipToReflection={() => void loadReflection(latestJourneyRef.current)}
        />
      )}

      {displayedStage === "experience" && (
        <StageExperience
          scenario={journey.currentExperience}
          source={journey.experienceSource}
          fallbackReason={fallbackReasons.experience}
          loading={loadingStage === "experience"}
          errorMessage={stageError}
          completedCount={
            journey.experiencesCompleted.filter((e) => e.completed).length
          }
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
                current.preferredDirectionTitle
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
          studentInterests={[
            ...journey.rounds[1].selected,
            ...journey.rounds[2].selected,
            ...journey.rounds[3].selected,
          ]}
          optionalInterest={journey.optionalInterest}
          exploredIntersections={journey.intersections.map((i) => i.fieldName)}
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
          onRegenerate={() => void loadReflection(latestJourneyRef.current)}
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
                onClick={() => void loadReflection(latestJourneyRef.current)}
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
                  roadmap: roadmapOutdated || latestJourneyRef.current.stale?.roadmap,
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
          onReviseRoadmap={(note) => void loadRoadmap(latestJourneyRef.current, note)}
          onExploreAnotherDirection={handleExploreAnotherDirection}
          onBack={() => navigateToStage("pathways")}
        />
      )}
    </StarfieldShell>
  );
}

export default App;
