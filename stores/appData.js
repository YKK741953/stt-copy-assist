import { create } from 'zustand'

export const useAppData = create((set, get) => ({
  items: [],
  count: 0,
  add: (newitem) => {
    const items = [...get().items, newitem]
    set({ items, count: items.length })
  },
  delete: (key) => {
    const items = get().items.filter((item) => item.id !== key)
    set({ items, count: items.length })
  },
  clear: () => set({ items: [], count: 0 }),
}))
