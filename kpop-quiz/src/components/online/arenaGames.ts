// The Friends Arena games as the lobby shows them. Screens: GAME_SCREENS in OnlineHub.tsx.
// Options the host can pick: arenaOptions.ts.
import type { GameId } from '../../online/useRoom';

export type ArenaGroup = 'party' | 'draw' | 'brain' | 'duel';
export interface ArenaGameInfo { id: GameId; icon: string; title: string; desc: string; min: number; max: number; group: ArenaGroup; isNew?: boolean }

export const ARENA_GROUPS: { id: ArenaGroup; title: string; note: string }[] = [
  { id: 'party', title: '😂 Laugh and bluff', note: 'Best with 3 or more' },
  { id: 'draw', title: '🎨 Draw together', note: 'Best with 3 or more' },
  { id: 'brain', title: '🧠 Brain races', note: '2 friends or a whole class' },
  { id: 'duel', title: '🎲 Board games and duels', note: '2 to 4 players' },
];

export const ARENA_GAMES: ArenaGameInfo[] = [
  // Laugh and bluff
  { id: 'imposter', icon: '🤫', title: 'Imposter', desc: 'Everyone gets the secret word except the imposter. Give clues, then vote! Four ways to play.', min: 3, max: 12, group: 'party' },
  { id: 'quip_clash', icon: '🎤', title: 'Quip Clash', desc: 'Two friends answer the same funny prompt and everyone votes for the funniest. Get every vote for a CLEAN SWEEP!', min: 3, max: 12, group: 'party' },
  { id: 'heads_up_party', icon: '🙆', title: 'Forehead Party', desc: 'One guesser, everyone else acts it out! Solo or two teams. Great for a classroom.', min: 3, max: 30, group: 'party' },
  { id: 'spy_station', icon: '🕵️', title: 'Spy Station', desc: 'Everyone knows the secret place except the spy. Ask questions, answer carefully, then vote out the spy!', min: 4, max: 10, group: 'party' },
  { id: 'emoji_charades', icon: '😀', title: 'Emoji Charades', desc: 'Say a secret phrase using only emoji while friends race to guess it. Hints unlock as the clock ticks!', min: 3, max: 20, group: 'party' },
  { id: 'bluff_buster', icon: '🤥', title: 'Bluff Buster', desc: 'A weird true fact with a gap: everyone types a fake answer, then spot the real one. Fool your friends for points!', min: 3, max: 12, group: 'party' },
  { id: 'crowd_pleaser', icon: '🧑‍🤝‍🧑', title: 'Crowd Pleaser', desc: 'Would you rather…? Pick your side AND guess what most of the room picked!', min: 3, max: 30, group: 'party' },
  { id: 'star_grab', icon: '⭐', title: 'Star Grab', desc: 'Musical chairs on screen! When the music stops, grab a star. There is one too few every round.', min: 3, max: 20, group: 'party' },
  // Draw together
  { id: 'doodle_dash', icon: '🎨', title: 'Doodle Dash', desc: 'Pick a word, draw it live, and everyone guesses! Letter hints, 👍 likes, and save to your Doodle Pad.', min: 2, max: 30, group: 'draw' },
  { id: 'picture_phone', icon: '✏️', title: 'Picture Telephone', desc: 'Draw → guess → draw! Turn the pages together, vote for the funniest moment, save your book.', min: 3, max: 12, group: 'draw' },
  { id: 'monster_mash', icon: '🧟', title: 'Monster Mash', desc: 'Everyone secretly draws one part: head, body, legs… Then meet your silly monster and give it a name!', min: 3, max: 6, group: 'draw' },
  { id: 'doodle_decoy', icon: '🖼️', title: 'Doodle Decoy', desc: 'Draw your secret silly prompt, then everyone writes fake titles. Can you spot the real one?', min: 3, max: 8, group: 'draw' },
  { id: 'fake_artist', icon: '🖌️', title: 'Fake Artist', desc: 'Everyone adds one line to a secret drawing, but one artist doesn’t know the word! Can you spot the fake?', min: 4, max: 10, group: 'draw' },
  // Brain races
  { id: 'quiz_party', icon: '🎉', title: 'Quiz Party', desc: 'A quiz show on a big screen or on everyone’s iPad: Classic, Gold Rush, Racing and Cash Climb. Use our topics, school subjects or your own quiz!', min: 2, max: 40, group: 'brain' },
  { id: 'brain_blitz', icon: '⚡', title: 'Brain Blitz', desc: 'Nine quick brain games all mixed up: sums, emoji puzzles, odd one out, colour clash and more. A new one every round!', min: 2, max: 30, group: 'brain', isNew: true },
  { id: 'riddle_rush', icon: '🤔', title: 'Riddle Rush', desc: '400+ riddles (word and emoji) with hints that unlock. Fewer points per hint!', min: 2, max: 30, group: 'brain' },
  { id: 'category_blitz', icon: '🔠', title: 'Category Blitz', desc: 'One letter, five categories, 60 seconds. Answers nobody else thought of score double!', min: 2, max: 20, group: 'brain' },
  { id: 'word_chain', icon: '⛓️', title: 'Word Chain', desc: 'Take turns: your word must start with the last letter of the one before. Don’t run out of time!', min: 2, max: 10, group: 'brain' },
  { id: 'tt_bingo', icon: '🎱', title: 'Times-Table Bingo', desc: 'Solve the call and find it on your card. The first full line shouts BINGO!', min: 2, max: 30, group: 'brain' },
  { id: 'copy_cat', icon: '🧠', title: 'Copy Cat', desc: 'Watch the pattern and repeat it perfectly. One slip and you’re out. Last one standing wins!', min: 2, max: 30, group: 'brain' },
  // Board games and duels
  { id: 'ludo_online', icon: '🎲', title: 'Ludo', desc: 'The famous race round the board, in 3D. Throw the dice, bump your friends and get everybody home first!', min: 2, max: 4, group: 'duel', isNew: true },
  { id: 'monopoly_deal', icon: '🃏', title: 'Property Dash', desc: 'The card game! Collect 3 full street sets, charge rent, pull sneaky swaps and say “No way!”', min: 2, max: 4, group: 'duel' },
  { id: 'world_tour', icon: '✈️', title: 'World Tour Tycoon', desc: 'Board race from Home Town around the world to London. Buy venues, charge rent, dodge traps!', min: 2, max: 4, group: 'duel' },
  { id: 'rps_showdown', icon: '✊', title: 'Rock Paper Scissors Showdown', desc: 'Everyone picks at once and plays everyone else. Best of 5 rounds. Read the room!', min: 2, max: 30, group: 'duel' },
  { id: 'team_tug', icon: '🪢', title: 'Team Tug & Rocket Race', desc: 'Mash to win! Team tug-of-war (up to 4 v 4), or everyone races a rocket to the moon.', min: 2, max: 30, group: 'duel' },
  { id: 'connect_four', icon: '🔴', title: 'Four in a Row', desc: 'Line up four before your rival blocks you.', min: 2, max: 2, group: 'duel' },
  { id: 'battleship', icon: '🚢', title: 'Sea Battle', desc: 'Hide your fleet, then find your rival’s ships on the grid first.', min: 2, max: 2, group: 'duel' },
  { id: 'dots_boxes', icon: '◻️', title: 'Dots & Boxes', desc: 'Draw lines, complete boxes to claim them and go again. Sneaky strategy!', min: 2, max: 2, group: 'duel' },
];

/** Six to start with. Two players see games made for two. */
const TOP_GROUP: GameId[] = ['quiz_party', 'brain_blitz', 'doodle_dash', 'imposter', 'quip_clash', 'heads_up_party'];
const TOP_PAIR: GameId[] = ['ludo_online', 'quiz_party', 'brain_blitz', 'doodle_dash', 'connect_four', 'battleship'];
export const topPicks = (players: number): GameId[] => (players <= 2 ? TOP_PAIR : TOP_GROUP);

export const arenaGame = (id?: string) => ARENA_GAMES.find(g => g.id === id);
export const playersText = (g: Pick<ArenaGameInfo, 'min' | 'max'>) => (g.min === g.max ? `${g.min} players` : `${g.min}–${g.max} players`);
