import { describe, it, expect } from "vitest";
import { applyBossDamageToWeek, applyMissedDayBossRegen, computeBioFatigue } from "../services/system-mechanics";

describe("Solo Leveling Game Engine Mechanics", () => {
  it("enforces strict 35% daily damage cap on Boss Raids", () => {
    const week = {
      bossMaxHp: 1000,
      bossCurrentHp: 1000,
      bossDamageToday: 0,
      bossDamageDate: null,
      bossDefeated: false,
    };

    // Simulate an operative attempting an extreme 1000-minute focus session to 1-shot the boss
    const result = applyBossDamageToWeek(week, {
      focusMinutes: 1000,
      workoutSets: 50,
      isMorningWindow: true,
      userInt: 50,
      userStr: 50,
    });

    // Daily cap is 35% of 1000 = 350 damage
    expect(result.damageDealt).toBe(350);
    expect(result.bossCurrentHp).toBe(650);
    expect(result.bossDefeated).toBe(false);
  });

  it("applies morning window 1.5x crit multiplier correctly", () => {
    const weekBase = {
      bossMaxHp: 2000,
      bossCurrentHp: 2000,
      bossDamageToday: 0,
      bossDamageDate: null,
      bossDefeated: false,
    };

    const regular = applyBossDamageToWeek({ ...weekBase }, {
      focusMinutes: 30,
      workoutSets: 0,
      isMorningWindow: false,
      userInt: 10,
    });

    const morningCrit = applyBossDamageToWeek({ ...weekBase }, {
      focusMinutes: 30,
      workoutSets: 0,
      isMorningWindow: true,
      userInt: 10,
    });

    expect(morningCrit.damageDealt).toBeGreaterThan(regular.damageDealt);
    expect(Math.round(morningCrit.damageDealt / regular.damageDealt * 10) / 10).toBe(1.5);
  });

  it("regenerates 10% Boss HP on missed days up to 2 times", () => {
    const week = {
      bossMaxHp: 1000,
      bossCurrentHp: 500,
      bossRegenCount: 0,
      bossDefeated: false,
    };

    const regen1 = applyMissedDayBossRegen(week);
    expect(regen1).not.toBeNull();
    expect(regen1!.bossCurrentHp).toBe(600); // 500 + 100

    const regen2 = applyMissedDayBossRegen({ ...week, bossCurrentHp: 600, bossRegenCount: 1 });
    expect(regen2!.bossCurrentHp).toBe(700);

    // After 2 regens, no more regen
    const regen3 = applyMissedDayBossRegen({ ...week, bossCurrentHp: 700, bossRegenCount: 2 });
    expect(regen3).toBeNull();
  });

  it("computes bio-fatigue penalty scaling with high workout/focus load and sleep deficit", () => {
    const mockUserLow: any = {
      lastSleepHours: 8.5,
      activeRecoveryDay: false,
    };
    const mockUserHigh: any = {
      lastSleepHours: 4.5,
      activeRecoveryDay: false,
    };

    const lowLoad = computeBioFatigue(mockUserLow, [], []);

    const now = new Date();
    const heavyWorkouts: any[] = [
      { startedAt: now, totalSets: 15 },
      { startedAt: now, totalSets: 12 },
    ];
    const heavyFocus: any[] = [
      { completedAt: now, duration: 180 },
    ];

    const highLoad = computeBioFatigue(mockUserHigh, heavyWorkouts, heavyFocus);

    expect(highLoad.fatigueScore).toBeGreaterThan(lowLoad.fatigueScore);
    expect(highLoad.fatigueScore).toBeGreaterThanOrEqual(70);
  });
});
