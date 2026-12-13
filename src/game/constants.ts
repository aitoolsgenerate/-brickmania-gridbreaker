import type {
  BallColorTheme,
  BrickColorKey,
  BrickTheme,
  PaddleColorTheme,
} from '../types/game';

export const CANVAS_WIDTH = 540;
export const CANVAS_HEIGHT = 720;

export const PLAYFIELD_MARGIN = 6;
export const GRID_TOP = 16;
export const GRID_COLS = 24;
export const GRID_ROWS = 21;
export const BRICK_SIZE = 22; // 24 * 22 = 528, leaving 6px margin on left & right

export const PADDLE_Y = 668;
export const PADDLE_HEIGHT = 14;
export const PADDLE_BASE_WIDTH = 98;
export const PADDLE_WIDE_WIDTH = 148;
export const PADDLE_SPEED_PX = 460; // px/sec on button/keyboard hold

export const BALL_RADIUS = 6;
export const BASE_BALL_SPEED = 370; // px/sec

export const INITIAL_LIVES = 3;
export const MAX_LIVES = 6;
export const MAX_BALLS = 9;

export const HANDCRAFTED_LEVEL_COUNT = 30;

export const BALL_COLOR_OPTIONS: Array<{
  id: BallColorTheme;
  label: string;
  fill: string;
  glow: string;
}> = [
  { id: 'white', label: 'White', fill: '#FFFFFF', glow: '#FFFFFF' },
  { id: 'cyan', label: 'Cyan', fill: '#38BDF8', glow: '#0EA5E9' },
  { id: 'gold', label: 'Gold', fill: '#FDE047', glow: '#F59E0B' },
  { id: 'rose', label: 'Pink', fill: '#FDA4AF', glow: '#F43F5E' },
  { id: 'emerald', label: 'Green', fill: '#6EE7B7', glow: '#10B981' },
  { id: 'violet', label: 'Violet', fill: '#C4B5FD', glow: '#8B5CF6' },
];

export const PADDLE_COLOR_OPTIONS: Array<{
  id: PaddleColorTheme;
  label: string;
  top: string;
  mid: string;
  bottom: string;
  glow: string;
}> = [
  {
    id: 'orange',
    label: 'Flame',
    top: '#FB923C',
    mid: '#F97316',
    bottom: '#DC2626',
    glow: '#F97316',
  },
  {
    id: 'cyan',
    label: 'Cyan',
    top: '#67E8F9',
    mid: '#06B6D4',
    bottom: '#0369A1',
    glow: '#06B6D4',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    top: '#6EE7B7',
    mid: '#10B981',
    bottom: '#047857',
    glow: '#10B981',
  },
  {
    id: 'rose',
    label: 'Ruby',
    top: '#FDA4AF',
    mid: '#F43F5E',
    bottom: '#BE123C',
    glow: '#F43F5E',
  },
  {
    id: 'gold',
    label: 'Gold',
    top: '#FDE68A',
    mid: '#F59E0B',
    bottom: '#B45309',
    glow: '#F59E0B',
  },
  {
    id: 'violet',
    label: 'Violet',
    top: '#DDD6FE',
    mid: '#8B5CF6',
    bottom: '#5B21B6',
    glow: '#8B5CF6',
  },
];

export interface BrickPaletteSwatch {
  fill: string;
  light: string;
  dark: string;
  particle: string;
}

export const BRICK_THEME_OPTIONS: Array<{
  id: BrickTheme;
  label: string;
  preview: [string, string, string];
  palette: Record<BrickColorKey, BrickPaletteSwatch>;
}> = [
  {
    id: 'classic',
    label: 'Classic',
    preview: ['#EF4444', '#F97316', '#FACC15'],
    palette: {
      red: { fill: '#EF4444', light: '#FCA5A5', dark: '#991B1B', particle: '#F87171' },
      crimson: { fill: '#E11D48', light: '#FDA4AF', dark: '#881337', particle: '#FB7185' },
      orange: { fill: '#F97316', light: '#FDBA74', dark: '#9A3412', particle: '#FB923C' },
      amber: { fill: '#EA580C', light: '#FED7AA', dark: '#7C2D12', particle: '#F97316' },
      yellow: { fill: '#FACC15', light: '#FEF08A', dark: '#A16207', particle: '#FDE047' },
      brown: { fill: '#92400E', light: '#D97706', dark: '#451A03', particle: '#B45309' },
      gold: { fill: '#F59E0B', light: '#FDE68A', dark: '#92400E', particle: '#FBBF24' },
      steel: { fill: '#52525B', light: '#A1A1AA', dark: '#27272A', particle: '#D4D4D8' },
      cyan: { fill: '#0EA5E9', light: '#7DD3FC', dark: '#0369A1', particle: '#38BDF8' },
    },
  },
  {
    id: 'neon',
    label: 'Cyber',
    preview: ['#EC4899', '#8B5CF6', '#06B6D4'],
    palette: {
      red: { fill: '#EC4899', light: '#F9A8D4', dark: '#9D174D', particle: '#F472B6' },
      crimson: { fill: '#DB2777', light: '#F472B6', dark: '#831843', particle: '#EC4899' },
      orange: { fill: '#8B5CF6', light: '#C4B5FD', dark: '#5B21B6', particle: '#A78BFA' },
      amber: { fill: '#A855F7', light: '#D8B4FE', dark: '#6B21A8', particle: '#C084FC' },
      yellow: { fill: '#06B6D4', light: '#67E8F9', dark: '#155E75', particle: '#22D3EE' },
      brown: { fill: '#334155', light: '#94A3B8', dark: '#0F172A', particle: '#64748B' },
      gold: { fill: '#FDE047', light: '#FEF9C3', dark: '#A16207', particle: '#FACC15' },
      steel: { fill: '#475569', light: '#CBD5E1', dark: '#1E293B', particle: '#94A3B8' },
      cyan: { fill: '#14B8A6', light: '#5EEAD4', dark: '#115E59', particle: '#2DD4BF' },
    },
  },
  {
    id: 'ocean',
    label: 'Ocean',
    preview: ['#0284C7', '#06B6D4', '#38BDF8'],
    palette: {
      red: { fill: '#0284C7', light: '#7DD3FC', dark: '#075985', particle: '#38BDF8' },
      crimson: { fill: '#2563EB', light: '#93C5FD', dark: '#1E40AF', particle: '#60A5FA' },
      orange: { fill: '#06B6D4', light: '#67E8F9', dark: '#155E75', particle: '#22D3EE' },
      amber: { fill: '#0D9488', light: '#5EEAD4', dark: '#115E59', particle: '#2DD4BF' },
      yellow: { fill: '#38BDF8', light: '#BAE6FD', dark: '#0369A1', particle: '#7DD3FC' },
      brown: { fill: '#1E3A8A', light: '#60A5FA', dark: '#172554', particle: '#3B82F6' },
      gold: { fill: '#FBBF24', light: '#FDE68A', dark: '#92400E', particle: '#FDE047' },
      steel: { fill: '#475569', light: '#94A3B8', dark: '#1E293B', particle: '#CBD5E1' },
      cyan: { fill: '#22D3EE', light: '#A5F3FC', dark: '#0E7490', particle: '#67E8F9' },
    },
  },
  {
    id: 'emerald',
    label: 'Emerald',
    preview: ['#10B981', '#22C55E', '#84CC16'],
    palette: {
      red: { fill: '#10B981', light: '#6EE7B7', dark: '#065F46', particle: '#34D399' },
      crimson: { fill: '#059669', light: '#6EE7B7', dark: '#064E3B', particle: '#10B981' },
      orange: { fill: '#22C55E', light: '#86EFAC', dark: '#166534', particle: '#4ADE80' },
      amber: { fill: '#84CC16', light: '#BEF264', dark: '#3F6212', particle: '#A3E635' },
      yellow: { fill: '#A3E635', light: '#D9F99D', dark: '#4D7C0F', particle: '#BEF264' },
      brown: { fill: '#14532D', light: '#4ADE80', dark: '#052E16', particle: '#22C55E' },
      gold: { fill: '#FACC15', light: '#FEF08A', dark: '#854D0E', particle: '#FDE047' },
      steel: { fill: '#3F3F46', light: '#A1A1AA', dark: '#18181B', particle: '#71717A' },
      cyan: { fill: '#14B8A6', light: '#5EEAD4', dark: '#115E59', particle: '#2DD4BF' },
    },
  },
  {
    id: 'sunset',
    label: 'Sunset',
    preview: ['#F43F5E', '#FB7185', '#F59E0B'],
    palette: {
      red: { fill: '#F43F5E', light: '#FDA4AF', dark: '#9F1239', particle: '#FB7185' },
      crimson: { fill: '#BE123C', light: '#FDA4AF', dark: '#881337', particle: '#F43F5E' },
      orange: { fill: '#FB923C', light: '#FED7AA', dark: '#9A3412', particle: '#FDBA74' },
      amber: { fill: '#F472B6', light: '#FBCFE8', dark: '#9D174D', particle: '#F9A8D4' },
      yellow: { fill: '#FBBF24', light: '#FDE68A', dark: '#92400E', particle: '#FDE047' },
      brown: { fill: '#7C2D12', light: '#FB923C', dark: '#431407', particle: '#EA580C' },
      gold: { fill: '#FDE047', light: '#FEF9C3', dark: '#A16207', particle: '#FACC15' },
      steel: { fill: '#57534E', light: '#A8A29E', dark: '#292524', particle: '#D6D3D1' },
      cyan: { fill: '#38BDF8', light: '#BAE6FD', dark: '#0369A1', particle: '#7DD3FC' },
    },
  },
  {
    id: 'titanium',
    label: 'Chrome',
    preview: ['#E4E4E7', '#A1A1AA', '#71717A'],
    palette: {
      red: { fill: '#D4D4D8', light: '#FAFAFA', dark: '#52525B', particle: '#E4E4E7' },
      crimson: { fill: '#A1A1AA', light: '#E4E4E7', dark: '#3F3F46', particle: '#D4D4D8' },
      orange: { fill: '#E4E4E7', light: '#FFFFFF', dark: '#71717A', particle: '#F4F4F5' },
      amber: { fill: '#F59E0B', light: '#FDE68A', dark: '#92400E', particle: '#FBBF24' },
      yellow: { fill: '#F4F4F5', light: '#FFFFFF', dark: '#71717A', particle: '#FFFFFF' },
      brown: { fill: '#52525B', light: '#A1A1AA', dark: '#27272A', particle: '#71717A' },
      gold: { fill: '#FACC15', light: '#FEF08A', dark: '#854D0E', particle: '#FDE047' },
      steel: { fill: '#3F3F46', light: '#A1A1AA', dark: '#18181B', particle: '#71717A' },
      cyan: { fill: '#38BDF8', light: '#BAE6FD', dark: '#0369A1', particle: '#7DD3FC' },
    },
  },
];
