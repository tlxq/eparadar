import { Spacing } from './spacing';

export const MapControl = {
  size: 48,
  edge: Spacing.twoHalf,
  gap: Spacing.two,
} as const;

export const MapPalette = {
  light: {
    land: '#F7F1E6',
    residential: '#F3EADB',
    park: '#D5EFD6',
    parkEdge: '#BFE3C2',
    wood: '#C9E8CC',
    sand: '#F4E8CC',
    water: '#BEDDF3',
    waterLabel: '#4F7FA3',
    building: '#ECE2D2',
    buildingEdge: '#DFD2BE',
    casing: '#E8DCCB',
    road: '#FFFFFF',
    roadMid: '#FFFFFF',
    roadMajor: '#FFFFFF',
    motorway: '#FFE6CC',
    motorwayEdge: '#F0CDA6',
    majorEdge: '#E3D3BD',
    path: '#FFFFFF',
    rail: '#DCCFBD',
    boundary: '#CDBFA9',
  },
  night: {
    water: '#0A1322',
    wood: '#121D17',
    park: '#13201A',
    residential: '#13151C',
    building: '#1B1E27',
    path: '#1A1D25',
    minor: '#22252E',
    major: '#5A3218',
    motorway: '#8A4A1F',
    rail: '#20232C',
  },
  dusk: {
    background: '#161D2E',
    water: '#102238',
    wood: '#15271F',
    park: '#15271F',
    residential: '#1A2234',
    building: '#202940',
    path: '#222C40',
    minor: '#28334A',
    major: '#3A4766',
    motorway: '#6E4A30',
    rail: '#2A3347',
  },
  buildings: {
    light: { wall: '#F3E6D3', roof: '#FFD9B8' },
    dark: { wall: '#232838', roof: '#3A3348' },
  },
  sky: {
    light: {
      light: { anchor: 'map', position: [1.4, 210, 35], color: '#FFF1E0', intensity: 0.45 },
      sky: { sky: '#8FC8FF', horizon: '#FFE3C7', fog: '#FFEBD6' },
    },
    dark: {
      light: { anchor: 'map', position: [1.4, 200, 40], color: '#FFB27A', intensity: 0.55 },
      sky: { sky: '#0B0E1A', horizon: '#3B2A3E', fog: '#1A1424' },
    },
  },
} as const;
