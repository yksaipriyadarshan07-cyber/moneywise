import { getGoalStatus, roundMoney, toISODate } from './calculations.js';

export const MILESTONE_THRESHOLDS = [
  { threshold: 25, title: 'Quarter way', subtitle: 'First big step' },
  { threshold: 50, title: 'Halfway hero', subtitle: 'Half the target saved' },
  { threshold: 75, title: 'Almost there', subtitle: 'Final stretch' },
  { threshold: 100, title: 'Goal unlocked', subtitle: 'Target reached!' },
];

/**
 * Compute earned vs locked status for the 25%, 50%, 75%, and 100% goal milestones.
 */
export function getGoalMilestones(goal, balance = 0, today = toISODate()) {
  const status = getGoalStatus(goal, balance, today);

  if (!status.hasGoal) {
    return {
      hasGoal: false,
      targetAmount: 0,
      balance: status.balance,
      progressPercent: 0,
      earnedCount: 0,
      totalCount: MILESTONE_THRESHOLDS.length,
      milestones: MILESTONE_THRESHOLDS.map((item) => ({
        id: `milestone-${item.threshold}`,
        ...item,
        requiredAmount: 0,
        earned: false,
      })),
    };
  }

  const milestones = MILESTONE_THRESHOLDS.map((item) => {
    const requiredAmount = roundMoney(status.targetAmount * (item.threshold / 100));
    const earned =
      item.threshold === 100
        ? status.reached
        : status.reached || status.balance >= requiredAmount;
    return {
      id: `milestone-${item.threshold}`,
      ...item,
      requiredAmount,
      earned,
    };
  });

  return {
    hasGoal: true,
    targetAmount: status.targetAmount,
    balance: status.balance,
    progressPercent: status.progressPercent,
    earnedCount: milestones.filter((m) => m.earned).length,
    totalCount: milestones.length,
    milestones,
  };
}
