import { create } from 'zustand';
import * as THREE from 'three';
import { audioManager } from '../utils/audioManager';

export type ResourceType = 'coins' | 'plants' | 'potions' | 'water';

export interface BedState {
  id: string;
  position: [number, number, number];
  state: 'empty' | 'waiting_potion' | 'healing' | 'ready_to_collect';
  progress: number;
  roomId: string;
  patientId: string | null;
  coinsToCollect: number;
}

export interface RoomState {
  id: string;
  unlocked: boolean;
  cost: { coins: number; plants: number };
  paid: { coins: number; plants: number };
  unlockPosition: [number, number, number];
  bounds: { min: [number, number, number]; max: [number, number, number] };
  hideWalls?: boolean;
}

export interface PatientState {
  id: string;
  state: 'queue' | 'walking_to_bed' | 'in_bed' | 'leaving';
  targetBedId: string | null;
  position: [number, number, number];
}

export interface FloatingText {
  id: string;
  text: string;
  position: [number, number, number];
  color: string;
}

export type FlyingAction = 
  | { type: 'ADD_TO_PLAYER', resourceType: ResourceType, amount: number }
  | { type: 'ADD_TO_CAULDRON', resourceType: 'plants' | 'water', amount: number }
  | { type: 'START_HEALING', bedId: string }
  | { type: 'CONTRIBUTE_TO_ROOM', roomId: string, resourceType: ResourceType, amount: number }
  | { type: 'ADD_TO_GLOBAL_STORAGE', resourceType: ResourceType, amount: number }
  | { type: 'NONE' };

export interface FlyingResource {
  id: string;
  type: ResourceType;
  start: [number, number, number] | 'player';
  end: [number, number, number] | 'player';
  action: FlyingAction;
}

interface GameState {
  // Global Resources
  resources: Record<ResourceType, number>;
  addResource: (type: ResourceType, amount: number) => void;
  spendResource: (type: ResourceType, amount: number) => boolean;

  // Player
  playerPosition: THREE.Vector3;
  playerTarget: THREE.Vector3 | null;
  setPlayerPosition: (pos: THREE.Vector3) => void;
  setPlayerTarget: (target: THREE.Vector3 | null) => void;
  
  // Player carried stacks (only one type at a time)
  carriedType: ResourceType | null;
  carriedAmount: number;
  maxCarry: number;
  addCarriedResource: (type: ResourceType, amount: number) => boolean; // returns true if added
  removeCarriedResource: (amount: number) => void;
  transferCarriedToGlobal: () => void;

  // Rooms
  rooms: Record<string, RoomState>;
  unlockRoom: (roomId: string) => void;
  contributeToRoom: (roomId: string, type: ResourceType, amount: number) => void;

  // Beds
  beds: Record<string, BedState>;
  assignPatientToBed: (patientId: string, bedId: string) => void;
  givePotionToBed: (bedId: string) => void;
  updateHealing: (bedId: string, delta: number) => void;
  collectBed: (bedId: string, amount: number) => void;

  // Cauldron
  cauldron: { inputPlants: number; inputWater: number; processing: boolean; progress: number; outputPotions: number };
  addResourceToCauldron: (type: 'plants' | 'water', amount: number) => void;
  updateCauldron: (delta: number) => void;
  collectPotions: (amount: number) => void;

  // Reception & Patients
  patients: Record<string, PatientState>;
  patientQueue: string[];
  receptionProgress: number;
  spawnPatient: () => void;
  updateReception: (delta: number) => void;
  updatePatientPosition: (id: string, pos: [number, number, number]) => void;
  removePatient: (id: string) => void;

  // Visual Effects
  floatingTexts: FloatingText[];
  addFloatingText: (text: string, position: [number, number, number], color: string) => void;
  removeFloatingText: (id: string) => void;

  flyingResources: FlyingResource[];
  addFlyingResource: (type: ResourceType, start: [number, number, number] | 'player', end: [number, number, number] | 'player', action: FlyingAction) => void;
  removeFlyingResource: (id: string) => void;
  executeFlyingAction: (action: FlyingAction) => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  resources: {
    coins: 0,
    plants: 0,
    potions: 0,
    water: 0,
  },
  addResource: (type, amount) =>
    set((state) => ({
      resources: { ...state.resources, [type]: state.resources[type] + amount },
    })),
  spendResource: (type, amount) => {
    const state = get();
    if (state.resources[type] >= amount) {
      set((s) => ({
        resources: { ...s.resources, [type]: s.resources[type] - amount },
      }));
      return true;
    }
    return false;
  },

  playerPosition: new THREE.Vector3(0, 0, 0),
  playerTarget: null,
  setPlayerPosition: (pos) => set({ playerPosition: pos }),
  setPlayerTarget: (target) => set({ playerTarget: target }),

  carriedType: null,
  carriedAmount: 0,
  maxCarry: 20,
  addCarriedResource: (type, amount) => {
    const state = get();
    if (state.carriedType !== null && state.carriedType !== type && state.carriedAmount > 0) {
      return false; // Cannot mix types
    }
    if (state.carriedAmount >= state.maxCarry) {
      return false; // Full
    }
    const actualAmount = Math.min(amount, state.maxCarry - state.carriedAmount);
    set((s) => ({
      carriedType: type,
      carriedAmount: s.carriedAmount + actualAmount,
    }));
    return true;
  },
  removeCarriedResource: (amount) => {
    set((state) => {
      const newAmount = Math.max(0, state.carriedAmount - amount);
      return {
        carriedAmount: newAmount,
        carriedType: newAmount === 0 ? null : state.carriedType,
      };
    });
  },
  transferCarriedToGlobal: () =>
    set((state) => {
      if (state.carriedAmount === 0 || !state.carriedType) return state;
      return {
        carriedAmount: 0,
        carriedType: null,
        resources: { ...state.resources, [state.carriedType]: state.resources[state.carriedType] + state.carriedAmount },
      };
    }),

  rooms: {
    room1: {
      id: 'room1',
      unlocked: true,
      cost: { coins: 0, plants: 0 },
      paid: { coins: 0, plants: 0 },
      unlockPosition: [0, 0, 0],
      bounds: { min: [-14, 0, -4], max: [-4, 0, 6] },
    },
    room2: {
      id: 'room2',
      unlocked: false,
      cost: { coins: 10, plants: 0 },
      paid: { coins: 0, plants: 0 },
      unlockPosition: [-2, 0, -6],
      bounds: { min: [-14, 0, -16], max: [-4, 0, -4] },
    },
    room3: {
      id: 'room3',
      unlocked: false,
      cost: { coins: 25, plants: 0 },
      paid: { coins: 0, plants: 0 },
      unlockPosition: [2, 0, 4],
      bounds: { min: [4, 0, -4], max: [14, 0, 6] },
    },
    room4: {
      id: 'room4',
      unlocked: false,
      cost: { coins: 100, plants: 0 },
      paid: { coins: 0, plants: 0 },
      unlockPosition: [2, 0, -6],
      bounds: { min: [4, 0, -16], max: [14, 0, -4] },
    },
  },
  unlockRoom: (roomId) =>
    set((state) => ({
      rooms: { ...state.rooms, [roomId]: { ...state.rooms[roomId], unlocked: true } },
    })),
  contributeToRoom: (roomId, type, amount) =>
    set((state) => {
      const room = state.rooms[roomId];
      if (type !== 'coins' && type !== 'plants') return state;
      
      const newPaid = { ...room.paid, [type]: room.paid[type] + amount };
      const unlocked = newPaid.coins >= room.cost.coins && newPaid.plants >= room.cost.plants;
      
      return {
        rooms: {
          ...state.rooms,
          [roomId]: { ...room, paid: newPaid, unlocked: unlocked || room.unlocked },
        },
      };
    }),

  beds: {
    bed1: { id: 'bed1', position: [-9, 0, 1], state: 'empty', progress: 0, roomId: 'room1', patientId: null, coinsToCollect: 0 },
    bed2: { id: 'bed2', position: [-9, 0, -10], state: 'empty', progress: 0, roomId: 'room2', patientId: null, coinsToCollect: 0 },
    bed3: { id: 'bed3', position: [9, 0, 1], state: 'empty', progress: 0, roomId: 'room3', patientId: null, coinsToCollect: 0 },
    bed4: { id: 'bed4', position: [9, 0, -10], state: 'empty', progress: 0, roomId: 'room4', patientId: null, coinsToCollect: 0 },
  },
  assignPatientToBed: (patientId, bedId) =>
    set((state) => ({
      beds: { ...state.beds, [bedId]: { ...state.beds[bedId], state: 'waiting_potion', patientId } },
      patients: { ...state.patients, [patientId]: { ...state.patients[patientId], state: 'walking_to_bed', targetBedId: bedId } }
    })),
  givePotionToBed: (bedId) =>
    set((state) => {
      const bed = state.beds[bedId];
      if (bed.state !== 'waiting_potion') return state;
      return {
        beds: { ...state.beds, [bedId]: { ...bed, state: 'healing', progress: 0 } },
      };
    }),
  updateHealing: (bedId, delta) =>
    set((state) => {
      const bed = state.beds[bedId];
      if (bed.state !== 'healing') return state;
      const newProgress = bed.progress + delta;
      if (newProgress >= 100) {
        return {
          beds: { ...state.beds, [bedId]: { ...bed, state: 'ready_to_collect', progress: 100, coinsToCollect: 10 } },
        };
      }
      return {
        beds: { ...state.beds, [bedId]: { ...bed, progress: newProgress } },
      };
    }),
  collectBed: (bedId, amount) =>
    set((state) => {
      const bed = state.beds[bedId];
      if (bed.state !== 'ready_to_collect') return state;
      const newCoins = Math.max(0, bed.coinsToCollect - amount);
      if (newCoins === 0) {
        return {
          beds: { ...state.beds, [bedId]: { ...bed, state: 'empty', progress: 0, patientId: null, coinsToCollect: 0 } },
        };
      }
      return {
        beds: { ...state.beds, [bedId]: { ...bed, coinsToCollect: newCoins } },
      };
    }),

  cauldron: { inputPlants: 0, inputWater: 0, processing: false, progress: 0, outputPotions: 0 },
  addResourceToCauldron: (type, amount) =>
    set((state) => {
      if (type === 'plants') {
        return { cauldron: { ...state.cauldron, inputPlants: state.cauldron.inputPlants + amount } };
      } else if (type === 'water') {
        return { cauldron: { ...state.cauldron, inputWater: state.cauldron.inputWater + amount } };
      }
      return state;
    }),
  updateCauldron: (delta) =>
    set((state) => {
      const { inputPlants, inputWater, processing, progress, outputPotions } = state.cauldron;
      if (inputPlants >= 10 && inputWater >= 10 && !processing && outputPotions < 10) {
        return { cauldron: { ...state.cauldron, inputPlants: inputPlants - 10, inputWater: inputWater - 10, processing: true, progress: 0 } };
      }
      if (processing) {
        const newProgress = progress + delta;
        if (newProgress >= 100) {
          return { cauldron: { ...state.cauldron, processing: false, progress: 0, outputPotions: outputPotions + 1 } };
        }
        return { cauldron: { ...state.cauldron, progress: newProgress } };
      }
      return state;
    }),
  collectPotions: (amount) =>
    set((state) => ({
      cauldron: { ...state.cauldron, outputPotions: Math.max(0, state.cauldron.outputPotions - amount) },
    })),

  patients: {},
  patientQueue: [],
  receptionProgress: 0,
  spawnPatient: () =>
    set((state) => {
      if (state.patientQueue.length >= 5) return state; // Max queue
      const id = 'patient_' + Math.random().toString(36).substr(2, 9);
      return {
        patients: { ...state.patients, [id]: { id, state: 'queue', targetBedId: null, position: [0, 0, 26] } },
        patientQueue: [...state.patientQueue, id],
      };
    }),
  updateReception: (delta) =>
    set((state) => {
      if (state.patientQueue.length === 0) return { receptionProgress: 0 };
      
      // Find empty bed
      const emptyBed = Object.values(state.beds).find(b => b.state === 'empty' && state.rooms[b.roomId]?.unlocked);
      if (!emptyBed) return state; // No beds available

      const newProgress = state.receptionProgress + delta;
      if (newProgress >= 100) {
        const patientId = state.patientQueue[0];
        const newQueue = state.patientQueue.slice(1);
        return {
          receptionProgress: 0,
          patientQueue: newQueue,
          beds: { ...state.beds, [emptyBed.id]: { ...state.beds[emptyBed.id], state: 'waiting_potion', patientId } },
          patients: { ...state.patients, [patientId]: { ...state.patients[patientId], state: 'walking_to_bed', targetBedId: emptyBed.id } }
        };
      }
      return { receptionProgress: newProgress };
    }),
  updatePatientPosition: (id, pos) =>
    set((state) => ({
      patients: { ...state.patients, [id]: { ...state.patients[id], position: pos } }
    })),
  removePatient: (id) =>
    set((state) => {
      const newPatients = { ...state.patients };
      delete newPatients[id];
      return { patients: newPatients };
    }),

  floatingTexts: [],
  addFloatingText: (text, position, color) => {
    const id = Math.random().toString(36).substr(2, 9);
    set((state) => ({
      floatingTexts: [...state.floatingTexts, { id, text, position, color }],
    }));
    setTimeout(() => {
      set((state) => ({
        floatingTexts: state.floatingTexts.filter((ft) => ft.id !== id),
      }));
    }, 1000);
  },
  removeFloatingText: (id) =>
    set((state) => ({
      floatingTexts: state.floatingTexts.filter((ft) => ft.id !== id),
    })),

  flyingResources: [],
  addFlyingResource: (type, start, end, action) => {
    const id = Math.random().toString(36).substr(2, 9);
    audioManager.playTwink();
    set((state) => ({
      flyingResources: [...state.flyingResources, { id, type, start, end, action }],
    }));
  },
  removeFlyingResource: (id) =>
    set((state) => ({
      flyingResources: state.flyingResources.filter((fr) => fr.id !== id),
    })),
  executeFlyingAction: (action) => {
    const state = get();
    if (action.type === 'ADD_TO_GLOBAL_STORAGE' && action.resourceType === 'coins') {
      audioManager.playCoin();
    } else {
      audioManager.playPop();
    }
    switch (action.type) {
      case 'ADD_TO_PLAYER':
        state.addCarriedResource(action.resourceType, action.amount);
        break;
      case 'ADD_TO_CAULDRON':
        state.addResourceToCauldron(action.resourceType, action.amount);
        break;
      case 'START_HEALING':
        state.givePotionToBed(action.bedId);
        break;
      case 'CONTRIBUTE_TO_ROOM':
        state.contributeToRoom(action.roomId, action.resourceType, action.amount);
        break;
      case 'ADD_TO_GLOBAL_STORAGE':
        state.addResource(action.resourceType, action.amount);
        let color = '#a855f7';
        let icon = '🧪';
        if (action.resourceType === 'coins') { color = '#eab308'; icon = '💰'; }
        else if (action.resourceType === 'plants') { color = '#16a34a'; icon = '🌿'; }
        else if (action.resourceType === 'water') { color = '#3b82f6'; icon = '💧'; }
        state.addFloatingText(`+${action.amount} ${icon}`, [0, 2, -8], color);
        break;
    }
  }
}));
