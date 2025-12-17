import { create } from 'zustand';
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

interface AppState {
    excalidrawAPI: ExcalidrawImperativeAPI | null;
    setExcalidrawAPI: (api: ExcalidrawImperativeAPI) => void;
    isChemistryModalOpen: boolean;
    setChemistryModalOpen: (open: boolean) => void;
    editingElementId: string | null;
    setEditingElementId: (id: string | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
    excalidrawAPI: null,
    setExcalidrawAPI: (api) => set({ excalidrawAPI: api }),
    isChemistryModalOpen: false,
    setChemistryModalOpen: (open) => set({ isChemistryModalOpen: open }),
    editingElementId: null,
    setEditingElementId: (id) => set({ editingElementId: id }),
}));
