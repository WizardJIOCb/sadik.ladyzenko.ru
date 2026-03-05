import { create } from 'zustand';
import type { PlanObject, Plan, ObjectType, PlanObjectStyle } from '@sadik/shared';

interface EditorState {
  plan: Plan | null;
  objects: Map<string, PlanObject>;
  selectedObjectId: string | null;
  editorMode: 'select' | 'create' | 'pan';
  createObjectType: ObjectType | null;
  gridSettings: {
    gridStepM: number;
    snapToGrid: boolean;
    showGrid: boolean;
    showCompass: boolean;
  };
  viewport: { zoom: number; panX: number; panY: number };
  isDirty: boolean;
  saveStatus: 'saved' | 'saving' | 'unsaved';

  // Actions
  setPlan: (plan: Plan) => void;
  setObjects: (objects: PlanObject[]) => void;
  addObject: (obj: PlanObject) => void;
  updateObject: (id: string, partial: Partial<PlanObject>) => void;
  removeObject: (id: string) => void;
  selectObject: (id: string | null) => void;
  setEditorMode: (mode: 'select' | 'create' | 'pan') => void;
  setCreateType: (type: ObjectType | null) => void;
  setGridSettings: (partial: Partial<EditorState['gridSettings']>) => void;
  setViewport: (partial: Partial<EditorState['viewport']>) => void;
  setSaveStatus: (status: EditorState['saveStatus']) => void;
  getObjectsArray: () => PlanObject[];
  getSelectedObject: () => PlanObject | undefined;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  plan: null,
  objects: new Map(),
  selectedObjectId: null,
  editorMode: 'select',
  createObjectType: null,
  gridSettings: {
    gridStepM: 0.5,
    snapToGrid: true,
    showGrid: true,
    showCompass: false,
  },
  viewport: { zoom: 1, panX: 0, panY: 0 },
  isDirty: false,
  saveStatus: 'saved',

  setPlan: (plan) =>
    set({
      plan,
      gridSettings: {
        ...get().gridSettings,
        gridStepM: plan.gridStepM,
        snapToGrid: plan.snapToGrid,
      },
    }),

  setObjects: (objects) => {
    const map = new Map<string, PlanObject>();
    objects.forEach((o) => map.set(o.id, o));
    set({ objects: map });
  },

  addObject: (obj) =>
    set((state) => {
      const newMap = new Map(state.objects);
      newMap.set(obj.id, obj);
      return { objects: newMap, isDirty: true, saveStatus: 'unsaved' };
    }),

  updateObject: (id, partial) =>
    set((state) => {
      const obj = state.objects.get(id);
      if (!obj) return state;
      const newMap = new Map(state.objects);
      newMap.set(id, { ...obj, ...partial });
      return { objects: newMap, isDirty: true, saveStatus: 'unsaved' };
    }),

  removeObject: (id) =>
    set((state) => {
      const newMap = new Map(state.objects);
      newMap.delete(id);
      const selectedObjectId = state.selectedObjectId === id ? null : state.selectedObjectId;
      return { objects: newMap, selectedObjectId, isDirty: true, saveStatus: 'unsaved' };
    }),

  selectObject: (id) => set({ selectedObjectId: id }),

  setEditorMode: (mode) =>
    set({ editorMode: mode, createObjectType: mode === 'create' ? get().createObjectType : null }),

  setCreateType: (type) =>
    set({ createObjectType: type, editorMode: type ? 'create' : 'select' }),

  setGridSettings: (partial) =>
    set((state) => ({ gridSettings: { ...state.gridSettings, ...partial } })),

  setViewport: (partial) =>
    set((state) => ({ viewport: { ...state.viewport, ...partial } })),

  setSaveStatus: (saveStatus) => set({ saveStatus, isDirty: saveStatus !== 'saved' }),

  getObjectsArray: () => Array.from(get().objects.values()).sort((a, b) => a.sortOrder - b.sortOrder),

  getSelectedObject: () => {
    const { selectedObjectId, objects } = get();
    return selectedObjectId ? objects.get(selectedObjectId) : undefined;
  },
}));

export function snapToGrid(value: number, gridStep: number): number {
  return Math.round(value / gridStep) * gridStep;
}

export const DEFAULT_OBJECT_SIZES: Record<ObjectType, { wM: number; hM: number }> = {
  bed: { wM: 6, hM: 1.2 },
  greenhouse: { wM: 8, hM: 4 },
  tree: { wM: 2, hM: 2 },
  bush: { wM: 1, hM: 1 },
  compost: { wM: 2, hM: 2 },
  path: { wM: 6, hM: 0.8 },
  building: { wM: 4, hM: 3 },
  zone: { wM: 10, hM: 8 },
  label: { wM: 2, hM: 0.5 },
};

export const DEFAULT_OBJECT_STYLES: Record<ObjectType, PlanObjectStyle> = {
  bed: { fill: '#e7f5e7', stroke: '#2f7d32', strokeWidth: 2, labelColor: '#1b5e20' },
  greenhouse: { fill: 'rgba(200,230,255,0.35)', stroke: '#1976d2', strokeWidth: 2, labelColor: '#0d47a1' },
  tree: { fill: '#c8e6c9', stroke: '#388e3c', strokeWidth: 2, labelColor: '#1b5e20' },
  bush: { fill: '#dcedc8', stroke: '#689f38', strokeWidth: 1.5, labelColor: '#33691e' },
  compost: { fill: '#f3e5ab', stroke: '#8d6e63', strokeWidth: 2, labelColor: '#5d4037' },
  path: { fill: '#eeeeee', stroke: '#9e9e9e', strokeWidth: 1, labelColor: '#616161' },
  building: { fill: '#e0e0e0', stroke: '#616161', strokeWidth: 2, labelColor: '#424242' },
  zone: { fill: 'rgba(255,236,179,0.2)', stroke: '#f9a825', strokeWidth: 1, labelColor: '#f57f17' },
  label: { fill: 'transparent', stroke: 'transparent', strokeWidth: 0, labelColor: '#212121' },
};

export const OBJECT_TYPE_LABELS: Record<ObjectType, string> = {
  bed: 'Грядка',
  greenhouse: 'Теплица',
  tree: 'Дерево',
  bush: 'Куст',
  compost: 'Компост',
  path: 'Дорожка',
  building: 'Строение',
  zone: 'Зона',
  label: 'Подпись',
};
