import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import { getGoalMilestones } from './milestones.js';

const TODAY = '2026-12-19';
const GOAL = { name: 'Headphones', targetAmount: 2000, targetDate: '2027-01-16' };

describe('getGoalMilestones', () => {
  it('returns all four milestones locked when there is no goal', () => {
    const result = getGoalMilestones(null, 1500, TODAY);
    expect(result.hasGoal).toBe(false);
    expect(result.earnedCount).toBe(0);
    expect(result.totalCount).toBe(4);
    expect(result.milestones.map((m) => [m.threshold, m.earned])).toEqual([
      [25, false],
      [50, false],
      [75, false],
      [100, false],
    ]);
  });

  it('earns milestones at exact 25%, 50%, 75%, and 100% boundaries', () => {
    const at25 = getGoalMilestones(GOAL, 500, TODAY);
    expect(at25.earnedCount).toBe(1);
    expect(at25.milestones.map((m) => m.earned)).toEqual([true, false, false, false]);
    expect(at25.milestones[0].requiredAmount).toBe(500);

    const at50 = getGoalMilestones(GOAL, 1000, TODAY);
    expect(at50.earnedCount).toBe(2);
    expect(at50.milestones.map((m) => m.earned)).toEqual([true, true, false, false]);

    const at75 = getGoalMilestones(GOAL, 1500, TODAY);
    expect(at75.earnedCount).toBe(3);
    expect(at75.milestones.map((m) => m.earned)).toEqual([true, true, true, false]);

    const at100 = getGoalMilestones(GOAL, 2000, TODAY);
    expect(at100.earnedCount).toBe(4);
    expect(at100.milestones.map((m) => m.earned)).toEqual([true, true, true, true]);
  });

  it('keeps all milestones locked for negative or zero balance', () => {
    expect(getGoalMilestones(GOAL, 0, TODAY).earnedCount).toBe(0);
    expect(getGoalMilestones(GOAL, -300, TODAY).earnedCount).toBe(0);
  });

  it('unlocks all milestones when balance exceeds target', () => {
    const sampleCheck = getGoalMilestones(GOAL, 720, TODAY); // 36%
    expect(sampleCheck.earnedCount).toBe(1);

    const over = getGoalMilestones(GOAL, 2500, TODAY);
    expect(over.earnedCount).toBe(4);
  });
});
