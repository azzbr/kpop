// Host-chosen setup for Friends Arena games, shown in the lobby and sent in the `start`
// message as GameConfig (key → value).
import type { GameId } from '../../online/useRoom';
import { DOODLE_CATEGORIES } from '../../online/doodleWords';
import { FAKE_ARTIST_CATEGORIES } from '../../online/fakeArtistWords';
import { HEADS_UP_CATEGORIES } from '../../data/headsUpCards';

export interface OptionGroup {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
}
/** Big-screen mode: the host's device shows the game on the board and doesn't play (config.board === '1'). */
export const BOARD: OptionGroup = { key: 'board', label: 'Host screen', choices: [{ value: '0', label: '📱 Host plays too' }, { value: '1', label: '📺 Big screen (host watches)' }] };

// The first choice of each group is the default.
export const GAME_OPTIONS: Partial<Record<GameId, OptionGroup[]>> = {
  quip_clash: [BOARD],
  brain_blitz: [
    { key: 'difficulty', label: 'Difficulty', choices: [{ value: 'medium', label: '🙂 Medium' }, { value: 'easy', label: '😀 Easy' }, { value: 'hard', label: '🤓 Hard' }, { value: 'expert', label: '🧠 Expert' }] },
    { key: 'mix', label: 'Games', choices: [{ value: 'all', label: '⚡ All nine' }, { value: 'numbers', label: '➗ Numbers' }, { value: 'words', label: '🔤 Words' }, { value: 'eyes', label: '👀 Quick eyes' }] },
    { key: 'rounds', label: 'Rounds', choices: [{ value: '9', label: '9 rounds (~4 min)' }, { value: '5', label: '⚡ 5 rounds' }, { value: '14', label: '14 rounds' }] },
    BOARD,
  ],
  emoji_charades: [
    { key: 'rounds', label: 'Tellers', choices: [{ value: '5', label: '⏱️ 5 tellers (~6 min)' }, { value: '3', label: '⚡ 3 tellers' }, { value: '8', label: '🎬 8 tellers' }, { value: 'all', label: '👥 Everyone tells once' }] },
    { key: 'difficulty', label: 'Phrases', choices: [{ value: 'mixed', label: '🎲 Mixed' }, { value: 'easy', label: '😀 Easy' }, { value: 'tricky', label: '🤓 Tricky' }] },
    BOARD,
  ],
  spy_station: [BOARD],
  heads_up_party: [
    { key: 'deck', label: 'Deck', choices: [{ value: 'mix', label: '🎲 Mixed' }, ...HEADS_UP_CATEGORIES.map(c => ({ value: c.id, label: `${c.emoji} ${c.name}` }))] },
    { key: 'teams', label: 'Play as', choices: [{ value: 'solo', label: '🙋 Solo turns' }, { value: '2', label: '🔴🔵 Two teams' }] },
    { key: 'turns', label: 'Turns', choices: [{ value: '5', label: '⏱️ 5 turns (~6 min)' }, { value: '3', label: '⚡ 3 turns' }, { value: '8', label: '🎉 8 turns' }, { value: 'all', label: '👥 Everyone guesses once' }] },
    BOARD,
  ],
  doodle_dash: [
    { key: 'category', label: 'Words', choices: [{ value: 'mixed', label: '🎲 Mixed' }, ...DOODLE_CATEGORIES.map(c => ({ value: c.category, label: c.category }))] },
    { key: 'difficulty', label: 'Word choices', choices: [{ value: 'mixed', label: '🎯 Easy + medium + hard' }, { value: 'easy', label: '😀 Easy' }, { value: 'medium', label: '🙂 Medium' }, { value: 'hard', label: '🤓 Hard' }] },
    { key: 'laps', label: 'Turns each', choices: [{ value: '1', label: '✏️ Draw once' }, { value: '2', label: '✏️✏️ Twice' }, { value: '3', label: '✏️✏️✏️ Three times' }] },
    BOARD,
  ],
  fake_artist: [
    { key: 'rounds', label: 'Rounds', choices: [{ value: '2', label: '🎨 2 rounds' }, { value: '3', label: '🎨 3 rounds' }] },
    { key: 'category', label: 'Words', choices: [{ value: 'mixed', label: '🎲 Mixed' }, ...FAKE_ARTIST_CATEGORIES.map(c => ({ value: c.category, label: c.category }))] },
    BOARD,
  ],
  picture_phone: [
    { key: 'start', label: 'Start with', choices: [{ value: 'cards', label: '🎲 Word cards' }, { value: 'write', label: '✍️ Write your own start' }] },
    BOARD,
  ],
  doodle_decoy: [BOARD],
  monster_mash: [
    { key: 'rounds', label: 'Rounds', choices: [{ value: '3', label: '🧟 3 rounds' }, { value: '2', label: '🧟 2 rounds' }] },
    BOARD,
  ],
  ludo_online: [
    { key: 'pieces', label: 'How long', choices: [{ value: '2', label: '⚡ Quick · 2 pieces' }, { value: '4', label: '🐢 Long · 4 pieces' }] },
    { key: 'surprises', label: 'Surprises', choices: [{ value: '1', label: '🎁 With surprises' }, { value: '0', label: '🎲 Just the dice' }] },
    { key: 'fill', label: 'Empty chairs', choices: [{ value: '1', label: '🤖 Computers join in' }, { value: '0', label: '🙂 Only us' }] },
  ],
  team_tug: [{ key: 'mode', label: 'Mode', choices: [{ value: 'tug', label: '🪢 Team tug' }, { value: 'rocket', label: '🚀 Rocket race' }] }],
  dots_boxes: [{ key: 'difficulty', label: 'Board size', choices: [
    { value: 'small', label: '▫️ Small · 3×3' }, { value: 'medium', label: '◻️ Medium · 4×4' }, { value: 'large', label: '⬜ Large · 5×5' },
  ] }],
  imposter: [
    { key: 'mode', label: 'Mode', choices: [
      { value: 'classic', label: '🤫 Classic' }, { value: 'undercover', label: '🎭 Undercover' }, { value: 'doodle', label: '✏️ Doodle clues' }, { value: 'emoji', label: '😀 Emoji clues' },
    ] },
    { key: 'imposters', label: 'Imposters', choices: [{ value: 'auto', label: '🤖 Auto (2 at 7+)' }, { value: '1', label: '1 imposter' }, { value: '2', label: '2 imposters' }] },
    BOARD,
  ],
  riddle_rush: [
    { key: 'difficulty', label: 'Difficulty', choices: [{ value: 'easy', label: '😀 Easy' }, { value: 'tricky', label: '🤓 Tricky' }, { value: 'genius', label: '🧠 Genius' }] },
    { key: 'kind', label: 'Riddles', choices: [{ value: 'mixed', label: '🎲 Mixed' }, { value: 'word', label: '💬 Word riddles' }, { value: 'emoji', label: '🖼️ Emoji riddles' }] },
    BOARD,
  ],
};
