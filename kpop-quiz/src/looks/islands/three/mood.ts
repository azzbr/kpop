// The light of the islands follows the clock of the device: morning, day, evening, night.
export interface Mood { id: 'morning' | 'day' | 'evening' | 'night'; /** The sky from the top down to where it meets the sea. */ sky: [string, string, string]; /** Where the sea ends in the haze. */ haze: string; sun: string; power: number; from: [number, number, number]; /** Light from the whole sky. */ air: number; sea: [string, string, string]; /** How much lamps and windows shine. */ lamps: number; stars: number }
export const MOODS: Record<Mood['id'], Mood> = {
  morning: { id: 'morning', sky: ['#5fb4f2', '#a9dbf5', '#ffe3cf'], haze: '#ffe6d6', sun: '#ffdcb0', power: 3.0, from: [-9, 9, 7], air: 0.95, sea: ['#0b74b0', '#1ea6c6', '#7fe8d6'], lamps: 0.7, stars: 0 },
  day: { id: 'day', sky: ['#1377e4', '#3fa6f3', '#8fd6f8'], haze: '#93d8f6', sun: '#ffedcc', power: 3.6, from: [-7, 11, 8], air: 1.0, sea: ['#0468b4', '#0fa0c8', '#62e6d2'], lamps: 0.6, stars: 0 },
  evening: { id: 'evening', sky: ['#6b5fd0', '#ff8a86', '#ffc07a'], haze: '#ffb988', sun: '#ffb070', power: 3.3, from: [-10, 7, 6.5], air: 0.78, sea: ['#2a5fb0', '#3aa0c4', '#ffc7a4'], lamps: 1.3, stars: 0.15 },
  night: { id: 'night', sky: ['#0d1747', '#24378a', '#5a6fc4'], haze: '#4358ad', sun: '#c3d3ff', power: 2.5, from: [-6, 11, 8], air: 0.95, sea: ['#15307c', '#235fae', '#5cc0dc'], lamps: 2.4, stars: 1 },
};
export function moodAt(hour: number): Mood { return MOODS[hour < 5 || hour >= 20 ? 'night' : hour < 9 ? 'morning' : hour < 16.5 ? 'day' : 'evening']; }
/** `?hour=21` shows another time of day. */
export function moodNow(): Mood { const asked = new URLSearchParams(location.search).get('hour'), d = new Date(); return moodAt(asked === null ? d.getHours() + d.getMinutes() / 60 : Number(asked) || 0); }
