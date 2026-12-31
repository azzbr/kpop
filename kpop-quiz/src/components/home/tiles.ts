// Every tile of the home page: the list, the categories, and the games that live inside another tile's
// menu. The classic grid and all looks (src/looks/) show the same tiles.
import type { GameState } from '../../store';
import type { HomeTile } from './GameTile';

export type Category = 'arcade' | 'puzzle' | 'quiz' | 'party' | 'create' | 'me' | 'teacher';

export type Tile = HomeTile & { category: Category };

export const CATEGORIES: { id: Category; title: string; subtitle: string }[] = [
  { id: 'arcade', title: '🕹️ Arcade', subtitle: 'Fast reflexes, big scores' },
  { id: 'puzzle', title: '🧩 Puzzles & Brain', subtitle: 'Think it through' },
  { id: 'quiz', title: '❓ Quiz', subtitle: 'How much do you know?' },
  { id: 'party', title: '🎉 Party', subtitle: '2+ players — pass the iPad!' },
  { id: 'create', title: '🎨 Create & Music', subtitle: 'Make something awesome' },
  { id: 'me', title: '🏆 My Stuff', subtitle: 'Streaks and trophies' },
  { id: 'teacher', title: '🍎 Classroom', subtitle: 'Teacher tools' },
];

export const TILES: Tile[] = [
  // Arcade
  { id: 'paper_clash', title: 'Paper Clash', description: 'Grab land, cut trails, rule the map. Swipe to steer!', icon: '🗺️', color: 'from-sky-500 to-fuchsia-600', category: 'arcade' },
  { id: 'snake_arena', title: 'Snake Arena', description: 'Eat, grow, boost — make the other snakes crash into you!', icon: '🐍', color: 'from-lime-500 to-emerald-600', category: 'arcade' },
  { id: 'kpop_rush', scoreKey: 'rush_3d', title: 'Rush Runner', description: 'Race through a 3D city! Dodge cars, jump, roll and grab coins.', icon: '🏃', color: 'from-fuchsia-500 to-purple-600', category: 'arcade', isNew: true },
  { id: 'ninja_slice', title: 'Ninja Slice', description: 'Swipe to slice fruit. Dodge the bombs!', icon: '🥷', color: 'from-red-500 to-orange-500', category: 'arcade' },
  { id: 'tower_defense', title: 'Tower Defense', description: 'Answer questions to earn coins, build towers, stop the snails!', icon: '🏰', color: 'from-emerald-500 to-sky-600', category: 'arcade' },
  { id: 'stack_lab', title: 'Stack Lab', description: 'Drop wobbly pieces from the crane — build the tallest tower!', icon: '🏗️', color: 'from-amber-500 to-orange-600', category: 'arcade' },
  { id: 'billiards', title: 'Billiards', description: '8-ball on a 3D table: aim, pull back, let go! Against the computer or a friend.', icon: '🎱', color: 'from-blue-600 to-violet-700', category: 'arcade', isNew: true },
  { id: 'pocket_golf', title: 'Pocket Golf', description: "Drag back, let go and sink it! 18 mini-golf holes with crabs, windmills and tunnels.", icon: '⛳', color: 'from-lime-500 to-teal-600', category: 'arcade', isNew: true },
  { id: 'cloud_cafe', title: 'Cloud Café', description: "Pour bubble tea for the cloud cat’s friends. Quick, right drinks earn bigger tips!", icon: '🧋', color: 'from-pink-400 to-violet-600', category: 'arcade', isNew: true },

  // Puzzles
  { id: 'word_guess', title: 'Word Guess', description: 'Find the secret 5-letter word in 6 tries. New one every day!', icon: '🟩', color: 'from-green-500 to-emerald-600', category: 'puzzle' },
  { id: 'word_garden', title: 'Word Garden', description: "Swipe letters into words, fill the crossword and grow a flower in every level!", icon: '🌱', color: 'from-lime-500 to-emerald-600', category: 'puzzle', isNew: true },
  { id: 'game_2048', title: '2048', description: 'Swipe to slide and merge the numbers. Reach 2048!', icon: '🧮', color: 'from-amber-500 to-orange-600', category: 'puzzle' },
  { id: 'block_blast', title: 'Cube Crunch', description: 'Drag blocks onto the board and clear whole rows and columns.', icon: '🧱', color: 'from-blue-500 to-violet-600', category: 'puzzle' },
  { id: 'mini_sudoku', title: 'Mini Sudoku', description: '6×6 sudoku with exactly one answer. Easy to Hard.', icon: '🔢', color: 'from-emerald-500 to-teal-600', category: 'puzzle' },
  { id: 'zip_game', title: 'Zip', description: 'Draw one path through every square, numbers in order. 4 sizes!', icon: '🔗', color: 'from-cyan-500 to-blue-600', category: 'puzzle' },
  { id: 'picture_puzzle', title: 'Picture Puzzles', description: 'Fill squares from the number clues — a picture appears!', icon: '🖼️', color: 'from-pink-500 to-amber-500', category: 'puzzle' },
  { id: 'bridges', title: 'Bridges', description: 'Join the islands with bridges. Each number says how many.', icon: '🌉', color: 'from-sky-500 to-teal-600', category: 'puzzle' },
  { id: 'light_up', title: 'Light Up', description: 'Place lamps to light every square — no lamp may see another.', icon: '💡', color: 'from-yellow-400 to-orange-600', category: 'puzzle' },
  { id: 'untangle', title: 'Untangle', description: 'Drag the dots until no lines cross.', icon: '🕸️', color: 'from-violet-500 to-fuchsia-600', category: 'puzzle' },
  { id: 'chess_academy', scoreKey: 'chess_puzzles', title: 'Chess Academy', description: 'Learn every piece, solve puzzles and beat friendly bots!', icon: '♟️', color: 'from-slate-500 to-indigo-700', category: 'puzzle' },
  { id: 'robo_quest', title: 'Robo Quest', description: 'Snap code blocks together to guide the robot home!', icon: '🤖', color: 'from-cyan-500 to-blue-700', category: 'puzzle' },
  { id: 'flight_compass', title: 'Flight Compass', description: 'Point the compass at a city anywhere on Earth and fly the great circle!', icon: '✈️', color: 'from-amber-500 to-teal-700', category: 'puzzle' },
  { id: 'sparkle_match', title: 'Gem Match', description: 'Swipe gems to match 3 or more. Make ⚡ power gems!', icon: '💎', color: 'from-pink-500 to-rose-600', category: 'puzzle' },

  // Quiz
  { id: 'quiz_arena', title: 'Quiz Arena', description: '300+ questions, Lightning rounds, Real or Fake? and Emoji Guess.', icon: '❓', color: 'from-violet-500 to-purple-700', category: 'quiz' },
  { id: 'quiz_maker', title: 'Quiz Maker', description: 'Write your own quiz — then host it for friends in Quiz Party!', icon: '🛠️', color: 'from-fuchsia-500 to-pink-600', category: 'quiz' },

  // Party
  { id: 'online_hub', title: 'Friends Arena — Online', description: 'Share a 4-letter code and play on your own devices: quizzes, doodles, bluffing games, Ludo and 24 more.', icon: '🌐', color: 'from-emerald-500 to-cyan-600', category: 'party', isNew: true },
  { id: 'ludo', title: 'Ludo', description: 'The famous race round the board, in 3D! 1–4 players: throw real dice, bump your friends and get everybody home.', icon: '🎲', color: 'from-blue-500 to-rose-600', category: 'party', isNew: true },
  { id: 'duels', title: 'Duels', description: 'Two players, one screen: Tug-of-War, Reaction Duel or Buzzer Battle!', icon: '🤼', color: 'from-amber-500 to-pink-600', category: 'party', isNew: true },
  { id: 'heads_up', title: 'Forehead Frenzy', description: 'Hold the iPad on your forehead, friends act it out — tilt down if you get it!', icon: '🙆', color: 'from-sky-500 to-pink-500', category: 'party' },
  { id: 'would_you_rather', title: 'Would You Rather', description: 'One friend picks a silly choice in secret, the others guess it. 2–6 players.', icon: '🤷', color: 'from-pink-500 to-orange-500', category: 'party' },
  { id: 'truth_or_dare', title: 'Truth or Dare', description: 'Spin the wheel! Silly truths and funny dares for 2–8 players.', icon: '🎯', color: 'from-orange-500 to-red-600', category: 'party' },

  // Create & music
  { id: 'beat_maker', title: 'Beat Maker', description: 'Build a beat on a 16-step drum machine — save up to 5!', icon: '🎛️', color: 'from-red-500 to-orange-500', category: 'create' },
  { id: 'idol_diary', title: 'Adventure Diary', description: 'Choose your path in 8 adventures with 56 endings to find!', icon: '📖', color: 'from-amber-500 to-rose-500', category: 'create' },
  { id: 'tiny_town', title: 'Tiny Town', description: "Build a little town on a floating island and make the friends’ wishes come true!", icon: '🏘️', color: 'from-sky-500 to-emerald-600', category: 'create', isNew: true },

  // Me
  { id: 'pet_pal', title: 'Pet Pal', description: 'Adopt a pet that grows every day you play. Feed it, decorate its room!', icon: '🐾', color: 'from-pink-500 to-amber-500', category: 'me' },
  { id: 'quest_map', title: 'Quest Map', description: 'Finish quests and claim coins along the trail.', icon: '🧭', color: 'from-teal-500 to-indigo-600', category: 'me' },
  { id: 'my_projects', title: 'My Future Projects', description: 'Plan something real, tick off the steps and launch it into your own sky!', icon: '🚀', color: 'from-indigo-500 to-fuchsia-600', category: 'me', isNew: true },
  { id: 'locker', title: 'Locker', description: 'Spend coins on avatars, trails and titles, and make your Player Card.', icon: '🎒', color: 'from-yellow-500 to-fuchsia-600', category: 'me' },
  { id: 'achievement_showcase', title: 'Trophy Room', description: 'Your badges, best scores and daily streak.', icon: '🏆', color: 'from-yellow-500 to-amber-600', category: 'me' },

  // Teacher (shown in teacher mode: Grown-ups corner → Teacher setup, then 🍎 Teacher + PIN)
  { id: 'team_maker', title: 'Team Picker', description: 'Random fair teams for any game.', icon: '👥', color: 'from-indigo-500 to-purple-600', category: 'teacher' },
  { id: 'jarvis_hq', title: "Teacher's Lounge", description: 'Pop Quiz, Roll Call, Boss Battle & more.', icon: '👨‍🏫', color: 'from-amber-500 to-red-600', category: 'teacher' },
  { id: 'freeze_dance', title: 'Freeze Dance', description: 'Dance, then freeze in a silly pose!', icon: '❄️', color: 'from-cyan-500 to-blue-600', category: 'teacher' },
];

/**
 * Games inside another tile's menu. They have no tile of their own, but they can still be the game
 * of the week, a favourite she picked before they moved, or something to jump back into.
 */
export const INSIDE: (Tile & { inside: GameState })[] = [
  { id: 'real_or_fake', inside: 'quiz_arena', title: 'Real or Fake?', description: "Weird facts: swipe right if it's real, left if it's fake.", icon: '🤔', color: 'from-teal-500 to-cyan-600', category: 'quiz' },
  { id: 'emoji_guess', inside: 'quiz_arena', title: 'Emoji Guess', description: '🦁👑 = ? Crack the emoji clues.', icon: '🕵️', color: 'from-yellow-500 to-orange-600', category: 'quiz' },
  { id: 'tug_of_war', inside: 'duels', title: 'Tug-of-War', description: 'Tap like crazy to pull the rope to your side. Best of 3!', icon: '🪢', color: 'from-amber-500 to-pink-600', category: 'party' },
  { id: 'reaction_duel', inside: 'duels', title: 'Reaction Duel', description: 'Tap your side first when it turns green.', icon: '👆', color: 'from-red-500 to-pink-500', category: 'party' },
  { id: 'trivia_battle', inside: 'duels', title: 'Buzzer Battle', description: 'Two players race to tap the right answer.', icon: '🛎️', color: 'from-rose-500 to-pink-600', category: 'party' },
];
