import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CARDS_PER_PLAYER,
  FIRST_DEAL_COUNT,
  GAME_STATUS,
  PLAYER_COUNT,
} from '../game/constants.js';
import { soundFX } from '../utils/sound.js';

const DEAL_STEP_MS = {
  fast: 52,
  normal: 76,
  relaxed: 105,
};

/**
 * Animates sequential one-card-at-a-time distribution in clockwise player order
 * for both the First 5 Cards phase and the Remaining 8 Cards phase.
 * Purely controls progressive visual reveal + flying card target without altering game state.
 */
export function useDealAnimation({
  gameStatus,
  currentRound,
  dealerIndex,
  players,
  botSpeed,
  soundEnabled,
}) {
  const [dealProgress, setDealProgress] = useState({
    active: false,
    round: 0,
    stage: null,
    counts: [0, 0, 0, 0],
    flyingTarget: null,
    firstFiveIds: [],
  });

  const startedStagesRef = useRef({ round: 0, first: false, second: false });
  const firstFiveIdsRef = useRef([]);
  const humanHandRef = useRef([]);
  const stepMs = DEAL_STEP_MS[botSpeed] ?? DEAL_STEP_MS.normal;

  const humanHand = useMemo(() => players[0]?.hand ?? [], [players]);

  useEffect(() => {
    humanHandRef.current = humanHand;
  }, [humanHand]);

  useEffect(() => {
    if (gameStatus === GAME_STATUS.WAITING) {
      startedStagesRef.current = { round: currentRound, first: false, second: false };
      firstFiveIdsRef.current = [];
      return undefined;
    }

    if (startedStagesRef.current.round !== currentRound) {
      startedStagesRef.current = { round: currentRound, first: false, second: false };
      firstFiveIdsRef.current = [];
    }

    const shouldStartFirst =
      gameStatus === GAME_STATUS.FIRST_AUCTION && !startedStagesRef.current.first;
    const shouldStartSecond =
      gameStatus === GAME_STATUS.SECOND_AUCTION && !startedStagesRef.current.second;

    if (!shouldStartFirst && !shouldStartSecond) {
      return undefined;
    }

    const stage = shouldStartFirst ? 'first' : 'second';
    if (shouldStartFirst) {
      startedStagesRef.current.first = true;
      firstFiveIdsRef.current = humanHandRef.current.map((c) => c.id);
    } else {
      startedStagesRef.current.second = true;
    }

    const capturedFirstFiveIds = [...firstFiveIdsRef.current];
    const baseCount = shouldStartFirst ? 0 : FIRST_DEAL_COUNT;
    const cardsPerPlayerToDeal = shouldStartFirst
      ? FIRST_DEAL_COUNT
      : CARDS_PER_PLAYER - FIRST_DEAL_COUNT;
    const totalSteps = cardsPerPlayerToDeal * PLAYER_COUNT;
    const startPlayer = (dealerIndex + 1) % PLAYER_COUNT;

    let step = 0;
    let intervalId = null;
    let finishTimeoutId = null;

    const runStep = () => {
      const targetPlayer = (startPlayer + step) % PLAYER_COUNT;
      const cardRound = baseCount + Math.floor(step / PLAYER_COUNT);
      const currentStep = step;

      soundFX.deal(soundEnabled);

      setDealProgress((prev) => {
        const baseCounts =
          currentStep === 0
            ? Array(PLAYER_COUNT).fill(baseCount)
            : prev.counts;
        return {
          active: true,
          round: currentRound,
          stage,
          counts: baseCounts.map((c, idx) =>
            idx === targetPlayer ? cardRound + 1 : c
          ),
          flyingTarget: {
            playerIndex: targetPlayer,
            key: `deal-${stage}-${currentRound}-${currentStep}`,
            deckIndex: currentStep % 4,
            tilt: ((currentStep % 5) - 2) * 3,
          },
          firstFiveIds: capturedFirstFiveIds,
        };
      });

      step += 1;
      if (step >= totalSteps) {
        clearInterval(intervalId);
        finishTimeoutId = setTimeout(() => {
          setDealProgress((prev) => ({
            ...prev,
            active: false,
            flyingTarget: null,
          }));
        }, stepMs + 100);
      }
    };

    const startTimeoutId = setTimeout(() => {
      runStep();
      if (totalSteps > 1) {
        intervalId = setInterval(runStep, stepMs);
      }
    }, 20);

    return () => {
      clearTimeout(startTimeoutId);
      clearInterval(intervalId);
      clearTimeout(finishTimeoutId);
    };
  }, [gameStatus, currentRound, dealerIndex, stepMs, soundEnabled]);

  const isDealing = dealProgress.active && dealProgress.round === currentRound;

  const revealedCounts = useMemo(
    () => (isDealing ? dealProgress.counts : players.map((p) => p.hand.length)),
    [isDealing, dealProgress.counts, players]
  );

  const visibleHumanHand = useMemo(() => {
    if (!isDealing) return humanHand;
    const targetCount = revealedCounts[0] ?? 0;

    if (dealProgress.stage === 'second' && dealProgress.firstFiveIds.length === FIRST_DEAL_COUNT) {
      const idSet = new Set(dealProgress.firstFiveIds);
      const initialFive = dealProgress.firstFiveIds
        .map((id) => humanHand.find((c) => c.id === id))
        .filter(Boolean);
      const newEight = humanHand.filter((c) => !idSet.has(c.id));
      return [...initialFive, ...newEight].slice(0, targetCount);
    }

    return humanHand.slice(0, targetCount);
  }, [isDealing, humanHand, revealedCounts, dealProgress.stage, dealProgress.firstFiveIds]);

  return {
    isDealing,
    dealingStage: isDealing ? dealProgress.stage : null,
    revealedCounts,
    visibleHumanHand,
    flyingTarget: isDealing ? dealProgress.flyingTarget : null,
  };
}
