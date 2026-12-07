'use client'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Recommendation } from '../analysis/rules'
import type { ProfileId } from '../mock/profiles'

export type SavedSession = { id: string; date: string; durationSeconds: number; profileId?: ProfileId; cadence: number; steps: number; contactMs: number; issues: number; recommendations: Recommendation[]; leftKnee: number[]; rightKnee: number[] }
type SessionStore = { sessions: SavedSession[]; profileId: ProfileId; addSession: (session: SavedSession) => void; setProfile: (profile: ProfileId) => void }
export const useSessionStore = create<SessionStore>()(persist((set) => ({ sessions: [], profileId: 'GOOD_FORM', addSession: (session) => set((state) => ({ sessions: [session, ...state.sessions] })), setProfile: (profileId) => set({ profileId }) }), { name: 'stridewise-sessions-v1', storage: createJSONStorage(() => localStorage), partialize: (state) => ({ sessions: state.sessions, profileId: state.profileId }) }))
