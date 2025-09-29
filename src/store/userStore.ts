import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AuthResult } from "../types/auth";
import { User } from "../types/types";
import { usersApi } from "../Services/api"; // ✅ import API to fetch profile

interface UserState {
  token: string | null;
  userId: string | null;
  user: User | null; 
  setUser: (auth: AuthResult) => Promise<void>; // now async
  clearUser: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      token: null,
      userId: null,
      user: null,

      // ✅ Automatically fetch and hydrate user profile
      setUser: async (auth) => {
        if (!auth.token) {
          set({ token: null, userId: null, user: null });
          return;
        }

        try {
          // store token + userId immediately
          set({ token: auth.token, userId: auth.userId || null });

          // fetch profile using token
          const profile = await usersApi.getProfile();

          set({
            user: profile,
            userId: profile?.id || auth.userId || null,
          });

          // persist token separately (optional redundancy)
          localStorage.setItem("token", auth.token);
        } catch (error) {
          console.error("Failed to fetch profile in setUser:", error);
          set({ token: null, userId: null, user: null });
        }
      },

      clearUser: () => {
        localStorage.removeItem("token");
        set({ token: null, userId: null, user: null });
      },
    }),
    {
      name: "user-storage", // 🔑 key in localStorage
    }
  )
);
