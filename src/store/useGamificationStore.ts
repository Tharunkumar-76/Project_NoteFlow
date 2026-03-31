import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface GamificationState {
  currentStreak: number;
  longestStreak: number;
  todayMinutes: number;
  productivityScore: number;
  goalsCompleted: number;
  totalGoals: number;
  
  // Actions
  setStreaks: (streaks: { current_streak: number; longest_streak: number; today_minutes: number }) => void;
  addFocusMinutes: (minutes: number) => void;
  setGoalsProgress: (completed: number, total: number) => void;
  updateProductivityScore: () => void;
}

export const useGamificationStore = create<GamificationState>()(
  persist(
    (set, get) => ({
      currentStreak: 0,
      longestStreak: 0,
      todayMinutes: 0,
      productivityScore: 0,
      goalsCompleted: 0,
      totalGoals: 0,

      setStreaks: (streaks) => set((state) => ({
        currentStreak: streaks.current_streak,
        longestStreak: streaks.longest_streak,
        todayMinutes: streaks.today_minutes,
      })),

      addFocusMinutes: (minutes) => set((state) => {
        const newTotal = state.todayMinutes + minutes;
        return { todayMinutes: newTotal };
      }),

      setGoalsProgress: (completed, total) => set({
        goalsCompleted: completed,
        totalGoals: total,
      }),

      updateProductivityScore: () => set((state) => {
        const goalProgress = state.totalGoals === 0 ? 0 : Math.round((state.goalsCompleted / state.totalGoals) * 100);
        const newScore = Math.min(100, Math.round((state.currentStreak * 5) + (state.todayMinutes / 2) + (goalProgress * 0.3)));
        return { productivityScore: newScore };
      }),
    }),
    {
      name: 'gamification-storage',
    }
  )
);
