/** The runners of Rush Runner's 3D city: public/models/rush/<id>.glb and <id>.webp (the portrait). Ids are saved. */
export interface Runner { id: string; name: string; note: string; color: string }

export const RUNNERS: Runner[] = [
  { id: 'pip', name: 'Pip', note: 'Quick and quiet', color: '#4ade80' },
  { id: 'luna', name: 'Luna', note: 'Never loses her hat', color: '#c084fc' },
  { id: 'dash', name: 'Dash', note: 'Shiny and brave', color: '#60a5fa' },
  { id: 'bruno', name: 'Bruno', note: 'Loud and cheerful', color: '#fb923c' },
];
export const runnerById = (id: string | null) => RUNNERS.find(r => r.id === id) ?? RUNNERS[0];
