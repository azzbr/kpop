// 🚀 My Future Projects: the kinds of project she can plan and ideas to start from. Our own words.
// Anything hot, sharp or outside says to do it with a grown-up. Kind ids are saved: never rename them.

export const PROJECT_KINDS = [
  { id: 'build', name: 'Build', color: '#ff9f43', deep: '#c2570c' },
  { id: 'art', name: 'Art', color: '#ff7aa8', deep: '#b3275f' },
  { id: 'kitchen', name: 'Kitchen', color: '#ffd24a', deep: '#a86400' },
  { id: 'story', name: 'Story', color: '#8f7bff', deep: '#4a2fb5' },
  { id: 'science', name: 'Science', color: '#39c6d6', deep: '#0b6f80' },
  { id: 'nature', name: 'Nature', color: '#63cf6b', deep: '#1f7a35' },
  { id: 'code', name: 'Games and code', color: '#5aa2ff', deep: '#1c4fb0' },
  { id: 'show', name: 'Music and shows', color: '#ff7b6b', deep: '#b02a1c' },
] as const;
export type ProjectKind = (typeof PROJECT_KINDS)[number]['id'];
export const kindOf = (id: ProjectKind) => PROJECT_KINDS.find(k => k.id === id)!;

export interface ProjectIdea { title: string; steps: string[] }

export const PROJECT_IDEAS: Record<ProjectKind, ProjectIdea[]> = {
  build: [
    { title: 'A cardboard castle', steps: ['Collect big boxes', 'Draw a plan with doors and windows', 'Cut the doors with a grown-up', 'Tape the walls together', 'Paint it and hang up a flag'] },
    { title: 'A marble run on the wall', steps: ['Save up paper rolls', 'Cut them into slides with a grown-up', 'Tape them to a door, high to low', 'Test it with one marble', 'Add a jump or a loud ending'] },
    { title: 'The cosiest blanket fort', steps: ['Ask which blankets I can use', 'Find four strong chairs', 'Build the roof', 'Add pillows and a torch', 'Invite someone in'] },
    { title: 'A bridge that holds a book', steps: ['Draw three bridge shapes', 'Build each one out of paper and tape', 'Put books on until it bends', 'Make the best one stronger', 'Take a photo of the winner'] },
    { title: 'A home for my soft toys', steps: ['Count who moves in', 'Find a shoebox for every room', 'Make beds and a tiny table', 'Glue the rooms together', 'Have a moving-in party'] },
  ],
  art: [
    { title: 'My own comic hero', steps: ['Invent a hero and a power', 'Draw them from the front and the side', 'Plan six boxes of story', 'Draw the comic', 'Colour it and read it to someone'] },
    { title: 'A wall of paper flowers', steps: ['Pick three colours', 'Fold and cut ten flowers', 'Make leaves', 'Lay them out on the floor first', 'Stick them up where I may'] },
    { title: 'A picture of my whole family', steps: ['Take a photo or look closely', 'Sketch everybody in pencil', 'Add what each one loves', 'Colour it in', 'Find a frame and give it away'] },
    { title: 'Painted stones for the garden', steps: ['Find smooth stones', 'Wash and dry them', 'Paint a face on each one', 'Let them dry overnight', 'Hide them for others to find'] },
    { title: 'A flip book that moves', steps: ['Get a small pad of paper', 'Choose something simple: a bouncing ball', 'Draw it on the last page', 'Move it a tiny bit on each page', 'Flip it fast and show it'] },
  ],
  kitchen: [
    { title: 'My own smoothie', steps: ['Ask for a grown-up to help with the blender', 'Choose two fruits and something creamy', 'Blend and taste it', 'Change one thing and try again', 'Give it a name and write it down'] },
    { title: 'Pizza faces for everyone', steps: ['Ask everybody what they like', 'Write the shopping list', 'Cut the toppings with a grown-up', 'Make a face on every pizza', 'A grown-up uses the oven, I set the table'] },
    { title: 'A family recipe book', steps: ['Ask three people for a recipe', 'Write each one on its own page', 'Draw the food', 'Cook one of them together', 'Tie the pages into a book'] },
    { title: 'Breakfast surprise', steps: ['Choose a day in secret', 'Pick a breakfast without cooking', 'Check that we have everything', 'Make a menu card', 'Wake everyone up with it'] },
    { title: 'The great biscuit test', steps: ['Find one recipe with a grown-up', 'Bake half as it says', 'Change one thing in the other half', 'Let the family taste both', 'Write down who liked which'] },
  ],
  story: [
    { title: 'Write my first real book', steps: ['Choose who the story is about', 'Decide what goes wrong', 'Write one page a day', 'Read it out loud and fix it', 'Draw the cover'] },
    { title: 'A treasure hunt with riddles', steps: ['Hide the treasure', 'Choose six hiding places', 'Write a riddle for each one', 'Put the notes in the right order', 'Send someone on the hunt'] },
    { title: 'A newspaper about my street', steps: ['Think of a name for the paper', 'Ask three neighbours or family members for news', 'Write short stories', 'Draw the weather', 'Hand out copies'] },
    { title: 'A letter to future me', steps: ['Write what I love right now', 'Write three things I want to try', 'Ask future me a question', 'Close it and write a date on it', 'Give it to a grown-up to keep'] },
    { title: 'A play for puppets', steps: ['Make three sock puppets', 'Write what they say', 'Build a stage from a box', 'Practise twice', 'Sell tickets for a hug'] },
  ],
  science: [
    { title: 'A fizzing volcano', steps: ['Build a mountain around a cup', 'Put baking soda in the cup', 'Add a drop of washing-up liquid', 'Pour in vinegar, outside or in the sink', 'Try more vinegar: what changes?'] },
    { title: 'Water that walks', steps: ['Line up three glasses', 'Fill the outer two with coloured water', 'Hang kitchen paper from glass to glass', 'Look every ten minutes', 'Draw what happened in the middle'] },
    { title: 'Which paper plane flies furthest?', steps: ['Fold three different planes', 'Guess the winner', 'Throw each one five times', 'Measure and write it down', 'Make the best one even better'] },
    { title: 'A clock made of shadow', steps: ['Put a stick in the ground on a sunny day', 'Mark its shadow every hour', 'Write the hour next to each mark', 'Read the time from it the next day', 'Find out why the shadow moves'] },
    { title: 'Sink or float museum', steps: ['Collect ten small things', 'Guess: sink or float?', 'Test them all in a bowl', 'Make a sign for each one', 'Find out how to make clay float'] },
  ],
  nature: [
    { title: 'Grow a bean from nothing', steps: ['Put a bean on wet cotton in a glass', 'Keep it damp and near a window', 'Draw it every day', 'Plant it in soil when it has roots', 'Measure how tall it gets'] },
    { title: 'My bird café', steps: ['Watch which birds come by', 'Make a feeder with a grown-up', 'Hang it where cats can’t reach', 'Put water out too', 'Count the guests for a week'] },
    { title: 'A map of the park', steps: ['Walk around with a grown-up', 'Mark the biggest trees', 'Collect one leaf from the ground of each', 'Draw the map at home', 'Add a secret spot'] },
    { title: 'A jar of the four seasons', steps: ['Find four jars', 'Think about what each season looks like', 'Collect things that fell on the ground', 'Fill the jars', 'Write labels'] },
    { title: 'Clean up our corner', steps: ['Choose a small place', 'Ask a grown-up to come along', 'Wear gloves and bring two bags', 'Sort what we find', 'Take a before and after photo'] },
  ],
  code: [
    { title: 'My own board game', steps: ['Choose how you win', 'Draw the path', 'Add five surprise squares', 'Play it with someone', 'Change the rule that was no fun'] },
    { title: 'A level for Robo Quest', steps: ['Play three levels and look closely', 'Draw a garden with squares on paper', 'Put in the robot, the bolts and the dock', 'Solve it with your finger', 'Let someone else try it'] },
    { title: 'A quiz about my favourite thing', steps: ['Choose the topic', 'Write ten questions', 'Check every answer', 'Put it into Quiz Maker', 'Play it with friends in Friends Arena'] },
    { title: 'Invent a game for this arcade', steps: ['Write down what you do in it', 'Draw the start screen', 'Draw three things that can happen', 'Think of a name', 'Show it to the family'] },
    { title: 'A secret code only we can read', steps: ['Give every letter its own sign', 'Write the key on a card', 'Write a message in code', 'Give the key to a friend', 'Answer each other in code'] },
  ],
  show: [
    { title: 'A dance for my favourite song', steps: ['Choose the song', 'Find a move for each part', 'Put the moves together', 'Practise in front of a mirror', 'Show it to someone'] },
    { title: 'A band of kitchen things', steps: ['Find five things that sound good', 'Give each one a name', 'Make up a beat', 'Teach it to a friend', 'Play a concert'] },
    { title: 'Learn three magic tricks', steps: ['Look for tricks in a book', 'Get the things I need', 'Practise each one ten times', 'Make up funny words for them', 'Put on a magic show'] },
    { title: 'A film with my toys', steps: ['Think of a short story', 'Build the set', 'Ask to borrow a camera', 'Film it scene by scene', 'Have a film night'] },
    { title: 'Write my own song', steps: ['Choose what it is about', 'Write a chorus of four lines', 'Find a beat in Beat Maker', 'Add two verses', 'Sing it to someone'] },
  ],
};
