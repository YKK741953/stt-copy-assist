import { create } from 'zustand'

export const useAppStore = create((set) => ({
  language: 'ja',
  prompt: '',
  interval: 3000,
  threshold: -45,
  setLanguage: (lang) => set({ language: lang }),
  setPrompt: (str) => set({ prompt: str }),
  setInterval: (intval) => set({ interval: Number(intval) }),
  setThreshold: (thold) => set({ threshold: Number(thold) }),
}))
