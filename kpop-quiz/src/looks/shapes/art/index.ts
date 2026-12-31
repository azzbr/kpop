// Which picture and which colour belongs to what. The block's colour also decides its text colour
// (shapes.css .b-…): white on cobalt, violet and ink, ink on all the others.
import type { ReactNode } from 'react';
import { ARCADE } from './arcade';
import { PUZZLES } from './puzzles';
import { DOORS, OTHERS } from './others';

export type Colour = 'cobalt' | 'orange' | 'yellow' | 'lime' | 'pink' | 'violet' | 'teal' | 'ink' | 'mist';

const ART: Record<string, ReactNode> = { ...ARCADE, ...PUZZLES, ...OTHERS };

const GAME_COLOUR: Record<string, Colour> = {
  paper_clash: 'mist', snake_arena: 'violet', kpop_rush: 'pink', ninja_slice: 'orange', tower_defense: 'teal', stack_lab: 'yellow', pocket_golf: 'lime', billiards: 'cobalt', cloud_cafe: 'pink',
  word_garden: 'teal', word_guess: 'ink', game_2048: 'orange', block_blast: 'cobalt', mini_sudoku: 'lime', zip_game: 'pink', picture_puzzle: 'yellow', bridges: 'teal', light_up: 'ink',
  untangle: 'violet', chess_academy: 'cobalt', robo_quest: 'orange', flight_compass: 'lime', sparkle_match: 'violet',
  quiz_arena: 'yellow', quiz_maker: 'teal', real_or_fake: 'pink', emoji_guess: 'cobalt',
  online_hub: 'cobalt', ludo: 'mist', duels: 'orange', heads_up: 'teal', would_you_rather: 'violet', truth_or_dare: 'lime', tug_of_war: 'pink', reaction_duel: 'ink', trivia_battle: 'yellow',
  tiny_town: 'orange', beat_maker: 'ink', idol_diary: 'lime',
  pet_pal: 'pink', quest_map: 'teal', my_projects: 'cobalt', locker: 'yellow', achievement_showcase: 'violet',
  team_maker: 'orange', jarvis_hq: 'lime', freeze_dance: 'cobalt',
};
const DOOR_COLOUR: Record<string, Colour> = { puzzle: 'pink', quiz: 'yellow', party: 'cobalt', create: 'teal', me: 'orange', teacher: 'lime' };

export const hasArt = (id: string) => id in ART && id in GAME_COLOUR;
/** A game that has no drawing yet borrows the puzzle shapes. */
export const gameArt = (id: string): ReactNode => ART[id] ?? DOORS.puzzle;
export const gameColour = (id: string): Colour => GAME_COLOUR[id] ?? 'mist';
export const doorArt = (id: string): ReactNode => DOORS[id] ?? DOORS.puzzle;
export const doorColour = (id: string): Colour => DOOR_COLOUR[id] ?? 'mist';
