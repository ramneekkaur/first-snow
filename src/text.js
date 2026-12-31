// Every word in the film lives here. Change anything between the quotes.

export const TITLE = 'First Snow';
// the New Year the film wishes: from July on it is the next one
const now = new Date();
export const YEAR = String(now.getFullYear() + (now.getMonth() > 5 ? 1 : 0));
const fullDay = (d) => `${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'long' })} ${d.getFullYear()}`;

export const CREDIT = {
  line: 'A film in code by',
  name: 'Ramneek Kaur', privacy: 'Privacy',
  // Links with an empty url are left out of the credit.
  links: [
    { label: 'GitHub', url: 'https://github.com/ramneekkaur' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ramneek-kaur-31734a189/' },
    { label: 'Instagram', url: '' },
  ],
};

// from / to are seconds in the film. "big" is a title, "small" sits under it.
// to, msg and from come from a personal link and are empty in the normal film. letter: the viewer's own letter is open.
export const lines = ({ to, msg, from, letter }) => [
  { from: 3.0, to: 8.2, text: 'Some days, you couldn’t see the way.' },
  { from: 12.0, to: 18.0, text: 'You took the next step anyway.' },
  { from: 22.2, to: 26.4, text: 'Twelve months. You carried all of it.' },
  { from: 26.7, to: 31.9, text: msg || (letter ? 'And you left yourself a letter.' : 'Put it down for a minute.') },
  { from: 33.2, to: 36.6, text: 'Someone once left a light on for you.' },
  { from: 37.2, to: 41.6, text: 'So you leave one on for someone else.' },
  { from: 44.0, to: 48.4, text: 'You were never the only one walking.' },
  { from: 50.0, to: 57.2, big: to ? 'Happy New Year,' : 'Happy New Year', name: to, small: `${YEAR}. Keep walking.` },
  ...(from ? [{ from: 58.0, to: 62.4, text: `With love, ${from}` }] : []),
];

export const START = {
  forName: (to) => `For ${to}`,
  begin: 'Press to begin',
  hint: 'One minute, best with sound',
  gift: (from) => (from ? `${from} cut you a snowflake.` : 'Someone cut you a snowflake.'),
  walker: 'Choose who walks',
};

// the buttons on the film
export const CONTROLS = {
  pause: 'Pause', play: 'Play', on: 'Sound on', off: 'Sound off', home: 'Main page',
  back: (n) => `${n} seconds back`, forward: (n) => `${n} seconds forward`, seek: 'Where you are in the film', at: (now, all) => `${now} of ${all} seconds`,
};

// choosing the walker, on the start screen and in the form
export const WALKER = {
  title: 'Who is walking?', about: 'Pick who carries the light through the snow.', who: 'Who is walking?',
  names: { hair: 'Long hair', hood: 'Hood' }, done: 'Done',
};

// The walk after the film. First you watch someone walk, then you walk the same way yourself
export const WALK = {
  turn: 'Now it’s your turn to walk.', on: 'Walk on', again: 'Watch again', film: 'Watch the film',
  gift: (from) => (from ? `${from} cut you a snowflake. It’s waiting in the clearing.` : 'Someone cut you a snowflake. It’s waiting in the clearing.'),
};

// the five lanterns at the bottom of the screen
export const TRAIL = {
  label: 'Your walk', done: (name) => `${name}, done`, first: 'Watch the film first',
  names: { film: 'Film', snowflake: 'Snowflake', valley: 'Valley', send: 'Send', sunrise: 'Sunrise' },
};

// the hill above the valley
export const VALLEY = {
  tap: 'Tap the valley to light a lantern, and the sky for fireworks.',
  before: (n) => `${n === 1 ? 'Someone' : `${n} people`} lit lanterns here before you. Tap the valley to add yours, and the sky for fireworks.`,
  mine: 'That lantern is yours. It will travel with your link.',
  own: (d, n) => `You lit ${n === 1 ? 'this lantern' : 'these lanterns'} on ${fullDay(d)}. Tap the valley to add more, and the sky for fireworks.`,
};

// the old lantern post, where the visitor makes the film for someone
export const SEND = {
  ask: 'Someone left a light on for you. Leave one on for someone else.', flake: 'Leave a light on for someone. Your snowflake goes with it.',
  light: 'Leave a light on', open: 'Open the link again',
  copied: (to) => `Your link is copied, and your light is on${to ? ` for ${to}` : ''}.`, shared: (to) => `Your light is on${to ? ` for ${to}` : ''}.`,
};

// the sunrise at the end of the walk. It only tells what the visitor really did
const list = (parts) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]);
export const TOLD = {
  yours: 'This was your night.',
  did({ flakes, lanterns, fireworks, wish, sent, to, letter }) {
    const parts = [
      flakes && (flakes === 1 ? 'cut a snowflake' : `cut ${flakes} snowflakes`), lanterns && (lanterns === 1 ? 'lit a lantern' : `lit ${lanterns} lanterns`),
      !lanterns && fireworks && 'lit up the sky', wish && 'hung a wish', sent && `left a light on for ${to || 'someone'}`, letter && 'wrote to yourself',
    ].filter(Boolean);
    return parts.length ? `You ${list(parts)}.` : '';
  },
  big: (to) => (to ? 'Happy New Year,' : 'Happy New Year'), small: `${YEAR}. Keep walking.`,
};

// the letter to yourself, written at the sunrise. on: the day it opens, since: the day it was written
const days = (n) => (n === 1 ? 'One day to go.' : `${n} days to go.`);
export const LETTER = {
  ask: (on) => `And next year? Write yourself a letter. It opens on ${fullDay(on)}.`, write: 'Write to yourself',
  title: 'A letter to yourself', day: fullDay, hint: 'Did you learn to swim?',
  about: (on) => `Closed until ${fullDay(on)}. What was tonight like? What do you hope for?`,
  left: (n) => (n === 1 ? 'One character left' : `${n} characters left`), over: (n) => (n === 1 ? 'One character too many' : `${n} characters too many`), heavy: 'That’s more than a link can carry. Please make it shorter.',
  seal: 'Close the letter', notNow: 'Not now',

  wait: 'Where should it wait?', inside: 'Your letter is inside this link. Keep it where you’ll find it again, or let your calendar remind you.', link: 'Your link',
  copy: 'Copy my link', share: 'Send it to myself', google: 'Google Calendar', file: 'Calendar file', change: 'Change it (only once)', done: 'Done',
  aboutAgain: (on) => `You can change it this one time. After that it stays closed until ${fullDay(on)}.`, renewed: 'Your old link still has the old letter. Please keep this new one.',
  honest: 'Anyone with this link can read it. Without the link, your letter may be gone in a year.',
  copied: 'Copied. Paste it where you’ll find it again.', shared: 'Sent. Keep it where you’ll find it again.', opened: 'Google Calendar opened in a new tab. Save the day there.', saved: 'The calendar file is in your downloads. Open it to add the day.', failed: 'Press and hold the link to copy it.',
  shareText: (on) => `My letter to myself. It opens on ${fullDay(on)}.`, event: (since) => (since ? `Your letter from ${fullDay(since)} is open` : 'Your letter is open'), eventText: 'You left yourself a letter. Open it here:',

  waits: (on) => `Your letter is closed until ${fullDay(on)}. Until then, there’s a new snowflake every day.`, loose: (on) => `Your letter is closed until ${fullDay(on)}, but you haven’t kept its link yet.`, again: 'Get the link again', get: 'Get the link',
  closed: (on, n) => `Your letter is closed until ${fullDay(on)}. ${days(n)}`, gift: (since) => (since ? `You left yourself a letter on ${fullDay(since)}.` : 'You left yourself a letter.'),
  ready: (since) => (since ? `Your letter from ${fullDay(since)} is open.` : 'Your letter is open.'), read: 'Read my letter', shut: 'Close',
  torn: 'The end of your link is missing, so the end of the letter may be missing too.',
};

// The wishing tree after the film
export const TREE = {
  // n: how many, words: the same with commas, trees: how many trees, when there is more than one
  count: (n, words, trees) => (n === 1 ? 'One wish so far. Tap its light to read it.' : trees ? `${words} wishes on ${trees} trees. Tap a light to read one.` : `${words} wishes so far. Tap a light to read one.`),
  older: '‹ Older', newer: 'Newer ›', which: (n, all) => `Tree ${n} of ${all}`,
  empty: 'No wishes yet. Yours can be the first.',
  opening: 'The tree is waking up.',
  lit: (n) => (n === 1 ? 'Someone gave your wish light.' : `${n} people gave your wish light.`),
  sample: 'Sample wishes, only on this computer',

  hang: 'Hang a wish', change: 'My wish', song: 'Play our song', stop: 'Stop the song', all: 'Read them all',

  give: 'Give it light', gave: 'You gave it light', report: 'Report', reported: 'Thank you. That wish is hidden for you now.', shut: 'Close',
  given: (n) => (n === 1 ? '1 person gave this light' : `${n} people gave this light`),

  singing: (n) => (n === 1 ? 'A song made from one wish' : `A song made from ${n} wishes`),
  sung: (n) => (n === 1 ? 'One person made this song. Every new wish adds to it.' : `${n} people made this song. Every new wish adds to it.`),

  formTitle: 'Hang a wish', privacy: 'What is saved here?', public: 'Everyone can read your name and your wish. First names are best.',
  name: 'Your name', text: `Your wish for ${YEAR}`, textHint: 'To see my grandmother again.', colour: 'Its colour',
  colours: { red: 'Red', gold: 'Gold', green: 'Green', blue: 'Blue', white: 'White', pink: 'Pink', peach: 'Peach', mint: 'Mint', sky: 'Sky blue', lilac: 'Lilac' },
  scale: 'Five notes that always sound good together.',
  nameFirst: 'Every name has a tune. Write yours to hear it.',
  nameTune: (name) => `This is the tune of ${name}. Tap the notes to make your own.`,
  more: (n) => (n === 1 ? 'One more note' : `${n} more notes`), yours: 'Your own tune', full: 'That’s all six notes. Take one back to change it.',
  note: (n) => `Note ${n} of 5, from low to high`, hear: 'Hear it', undo: 'Take back the last note', reset: 'Use my name again',
  send: 'Hang it on the tree', save: 'Save', down: 'Take it down', close: 'Close', listTitle: 'Every wish', find: 'Find a name', nobody: (name) => `No wish from ${name} yet.`,
  flying: 'There it goes.', hung: 'Your wish is on the tree, and its tune is in the song.', changed: 'Your wish has changed.', gone: 'Your wish has been taken down.',

  trouble: {
    name: 'Please write your name.', text: 'Please write your wish.', link: 'Please leave out web addresses.',
    contact: 'Please leave out phone numbers, emails and @names. Everyone can read this.', words: 'Please choose kinder words.',
    tune: 'A tune needs six notes. Please add the missing ones, or use your name again.',
    busy: 'Many people are hanging wishes right now. Please try again in a few minutes.',
    list: 'The wishes can’t be loaded right now. Please try again later.',
    lost: 'That didn’t reach the tree. Please try again.',
  },
};

// The snowflake puzzle
const cuts = (n) => (n === 1 ? 'one cut' : `${n} cuts`), unfolds = (n) => (n === 1 ? 'on the first unfold' : `in ${n} unfolds`), times = (n) => (n === 1 ? '1 unfold' : `${n} unfolds`);
const dayName = (d) => `${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'long' })}`;
export const SNOW = {
  goal: 'Make this one', shapes: 'Scissors',
  shape: { triangle: 'Triangle', round: 'Half circle', slit: 'Thin slit', leaf: 'Leaf', heart: 'Half heart' },
  place: (p, folded) => (p[0] === 'e' ? `Open edge, ${+p[1] + 1} of 2` : p[0] === 'm' ? `New fold, ${p[1]} of 2 from the tip` : `${p[0] === 'b' ? 'Right fold' : folded ? 'Old folds' : 'Left fold'}, ${folded ? p[1] : +p[1] + 1} of ${p[0] === 'b' || folded ? 3 : 4} from the tip`),
  paper: 'The folded paper, a narrow wedge with its tip at the bottom', paperMore: 'The folded paper, folded once more and now half as wide', flake: (n) => `A paper snowflake made with ${cuts(n)}`,

  day: (d) => `The snowflake of ${dayName(d)}`,
  which: (n) => `Which ${n === 1 ? 'cut makes' : `${n} cuts make`} it? Choose a shape, then tap a dot on the paper.`,
  from: (by) => (by ? `${by} cut this for you` : 'Someone cut this for you'), moreTitle: 'Another one, just for fun',
  // cuts: for every place [which scissors, where to tap]. The lines are read one at a time while the thing to tap glows
  lessonsName: 'Lessons', lesson: (n, title) => `Lesson ${n}: ${title}`,
  lessons: [
    { title: 'How the paper is folded', steps: ['A paper star with six points. Fold it and watch.', 'Folded in half. Now there are 2 layers.', 'Both sides over the middle. Now there are 6 layers.', 'In half again: 12 layers. The tip at the bottom is the middle of the snowflake.'] },
    { title: 'One cut', cuts: { a2: ['The glowing hearts are what you will make. Choose the glowing scissors, half a heart.', 'Now tap the glowing dot. The dots on the left sit on a fold.'] }, last: 'A small piece fell out. Unfold it all and see.', done: 'Half a heart on a fold opens into a whole one. 12 layers give you six.' },
    { title: 'Left, right and the edge', cuts: {
      a2: ['The left side runs to a point of the star. Choose the leaf.', 'Tap the glowing dot on the left. The leaves will lie towards the points.'],
      b1: ['The right side runs to a corner between two points. Choose the triangle.', 'Tap the glowing dot on the right. These holes will lie towards the corners.'],
      e1: ['The top is the open edge, the rim of the snowflake. Choose the half circle.', 'Tap the glowing dot at the top. It isn’t on a fold, so it stays a half circle.'],
    }, last: 'That’s every cut. Unfold it all and see.', done: 'Left and right give six holes each. The edge gives twelve, all along the rim.' },
    { title: 'Fold once more', cuts: { a2: ['First the hearts, as before. Choose the half heart.', 'Tap the glowing dot on the left.'], m1: ['The right side is a new fold now. Choose the half circle.', 'Tap the glowing dot on the new fold.'] }, fold: 'These 12 holes lie between the folds, where there is no dot. Fold once more to get there.', last: '“Unfold one step” opens only this fold again. You have every cut, so unfold it all.', done: 'A cut on the new fold comes out 12 times. Now you know every trick.' },
    { title: 'Now you', text: 'Nothing glows now. Do the holes lie towards a point, a corner, or in between?', done: 'You did that on your own. You’re ready.' },
  ],
  wrongCut: 'That cut isn’t in this snowflake. Take it back with Undo.', wider: 'The next cut goes on the wider paper. Unfold one step first.', compare: 'Compare the two, then fold it back. Undo takes a cut out, other scissors change it.',
  left: (n) => (n === 1 ? 'One cut left.' : `${n} cuts left.`), last: (n) => (n === 1 ? 'That’s your cut. Unfold it and see.' : `That’s all ${n} cuts. Unfold it and see.`), used: (n) => `That was ${n === 1 ? 'your only cut' : `all ${n} cuts`}. Unfold it, or take one back.`, full: (n) => `${n} cuts is the most this paper can hold.`,
  unfold: 'Unfold it all', fold: 'Fold once more', openOne: 'Unfold one step', undo: 'Undo', back: 'Fold it back', skip: ['Skip', ' the lessons'], teach: 'How to cut', resume: ['Back', ' to my snowflake'], foldIt: 'Fold it',
  folded: 'Now every cut on the folds goes through twice as many layers.', opened: 'One fold is open. Your cuts are still there.',
  there: (folded) => `That shape is already cut out there. ${folded ? 'Unfold one step' : 'Fold once more'} to change it.`,
  notYet: 'Not the same yet. Compare the two, then fold it back.', stillNot: 'Closer to it? Look at what is different.', apart: 'It fell apart. Real snowflakes hold together.', stuck: 'There’s a hint if you’d like one.',
  hint: 'Hint', hintFold: 'The orange piece is the part you hold in your hand.', hintRight: (n, all) => (!all ? 'Make a cut first, then I can tell you if it’s right.' : all === 1 ? (n ? 'Your cut is right.' : 'That cut isn’t right yet.') : n ? `${n} of your ${all} cuts ${n === 1 ? 'is' : 'are'} right.` : 'None of your cuts is right yet.'), hintCut: 'I kept your right cuts and made one more for you.', hintDone: 'Every cut is right now. Unfold it.',

  // the score is the number of unfolds: fewer is better. Every day has one snowflake, and the first result counts
  tally: 'Unfolds:',
  yes: 'That’s the one.', already: (today) => (today ? 'Today’s is done.' : 'This one is done.'),
  score: (n, hints) => `Your score is ${times(n)}${hints ? `, with ${hints === 1 ? 'one hint' : `${hints} hints`}` : ''}.${n === 1 && !hints ? ' Nobody can do better.' : ''}`, tomorrow: 'A new one comes tomorrow.',
  progress: 'My progress', out: 'Today’s snowflake', toFriend: 'Your friend’s snowflake',
  next: 'Next', toDay: 'Today’s snowflake', more: 'Another one', make: 'Cut one for a friend', cutBack: (by) => (by ? `Cut one back for ${by}` : 'Cut one back'), tell: (by) => (by ? `Tell ${by}` : 'Tell them'),
  others: 'More', share: 'Share', save: 'Save the picture', saved: 'The picture is in your downloads.', copied: 'Copied. Paste it anywhere.',
  told: (n) => `I cut your snowflake ${unfolds(n)}.`, dayResult: (n) => `I cut today’s snowflake ${unfolds(n)}. Can you?`, pastResult: (d, n) => `I cut the snowflake of ${dayName(d)} ${unfolds(n)}. Can you?`, result: (n) => `I cut this snowflake ${unfolds(n)}. Can you cut today’s?`,

  makeTitle: 'Cut one for a friend', makeText: 'Cut whatever you like, up to 8 cuts. They’ll see it finished and have to work out how you did it.', made: (n) => (n === 1 ? 'One cut so far.' : `${n} cuts so far.`), yours: 'No two are the same. This one is yours.', send: 'Send it',
  can: 'Can you cut this one?', madeWith: (n) => `Made with ${cuts(n)}`, byMe: '',
};

// the visitor's own progress: one snowflake a day, and everything else they have done
const some = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
export const PROGRESS = {
  title: 'My progress', open: 'My progress', close: 'Close',
  about: 'The numbers show how many unfolds you needed. Fewer is better.', none: 'Every day has its own snowflake. Solve today’s, and it will hang here.',
  of: (n, all) => (all === 1 ? '1' : `${n} of ${all}`), solved: (all) => (all === 1 ? 'day solved' : 'days solved'), average: 'unfolds on average', row: (n) => (n === 1 ? 'day in a row' : 'days in a row'),
  weekday: (d) => d.toLocaleDateString('en-GB', { weekday: 'short' }), month: (d) => d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), day: dayName,
  unit: (n) => (n === 1 ? 'unfold' : 'unfolds'), result: (n, hints) => `${times(n)}${hints ? `, ${some(hints, '1 hint', 'hints')}` : ''}`, missed: 'Missed', unfinished: 'Not finished', play: 'Today', playLong: 'Go to today’s snowflake',
  lanterns: (n) => `You lit ${some(n, 'one lantern', 'lanterns')} in the valley.`, fireworks: (n) => `You sent up ${some(n, 'one firework', 'fireworks')}.`, sent: (n) => `You left a light on for someone ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}.`,
  wish: (text) => `Your wish: ${text}`, letter: (on) => `Your letter to yourself opens on ${fullDay(on)}.`, letterOpen: 'Your letter to yourself is open.',
};

// joining, friends and the board of the week: the second page of My progress. The points are worked out in supabase/schema.sql, see snow.week
const points = (n) => (n === 1 ? '1 point' : `${n} points`), sayAll = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);
export const FRIENDS = {
  days: 'My days', tab: 'Friends', signIn: 'Sign in',
  about: 'Everybody gets the same snowflake each day. Add friends and see who needs the fewest unfolds.', name: 'What should your friends call you?', join: 'Join',
  google: 'Continue with Google', going: 'Opening Google…', coming: 'One moment, signing you in.', almost: 'You’re signed in with Google. Now you only need a name.', inside: 'You can also use Google, but not inside this app. Open the page in your normal browser for that.',
  differ: 'With a name, only this browser knows you. With Google, your results and friends are on all your devices.', here: 'Only this browser knows you. If you clear its data, your account is gone.', hereOnly: 'Only this browser will know you. If you clear its data, your account is gone.', what: 'What is saved here?',

  wants: (name) => `${name} wants to be friends.`, yes: 'Be friends', callYou: (name) => `What should ${name} call you?`, friends: (name) => `You and ${name} are friends now.`, already: (name) => `You and ${name} are friends already.`,

  wait: 'One moment.', again: 'Try again', week: (from, to) => `${dayName(from)} to ${dayName(to)}`, weekday: (d) => d.toLocaleDateString('en-GB', { weekday: 'long' }), letter: (d) => d.toLocaleDateString('en-GB', { weekday: 'narrow' }),
  points, me: (name) => `${name} (you)`, you: 'You', row: (place, name, n) => `Place ${place}: ${name}, ${points(n)}`, alone: 'It’s only you so far. Send your link to a friend, or to a whole group.',
  won: (names, n) => (names.length > 1 ? `${sayAll(names)} won last week, with ${points(n)} each.` : `${names[0]} won last week with ${points(n)}.`),
  rule: 'One unfold gives 6 points. Every further unfold or hint gives one less, but a solved day always gives at least 1.',
  add: 'Add a friend', link: 'Your link for friends', invite: 'Cut the same snowflake as me every day, and let’s see who needs fewer unfolds.', copied: 'Your link is copied. Send it to a friend, or to a whole group.', shared: 'Sent. They’ll be on your board as soon as they say yes.', failed: 'Copy this link and send it to a friend:',

  account: 'My account', back: 'Back to the board', yourName: 'Your name', save: 'Save', saved: 'Saved.',
  withGoogle: 'You use Google, so your results and friends are on all your devices.', withName: 'Only this browser knows you. If you clear its data, your account is gone. With Google it stays, on all your devices.',
  yours: 'Your friends', end: 'Remove', sure: 'Really remove?', ended: (name) => `${name} isn’t on your board any more.`, endAbout: 'If you remove somebody, your link changes too, so they can’t come back with the old one.',
  renew: 'Make a new link', renewed: 'Your old link doesn’t work any more. Everybody who is your friend stays your friend.', out: 'Sign out', outAbout: 'If you sign out, this browser forgets your results. They wait for you in your account.',
  remove: 'Delete everything about me', sureAll: 'Really delete everything?', removeAbout: 'Deleting takes away your account, your saved results, your friends and your wish, for good.',

  trouble: {
    name: 'Please write a name.', link: 'Please choose a name that isn’t a web address.', contact: 'Please use only a name, no numbers, emails or @names.', words: 'Please choose a kinder name.',
    gone: 'This friend link doesn’t work any more. Ask your friend for a new one.', self: 'This is your own friend link. Send it to somebody.', many: 'One of you already has 50 friends. That’s the most.',
    google: 'Signing in with Google didn’t work. Please try again.', stopped: 'You didn’t finish signing in with Google. Nothing has changed.',
    busy: 'Many people are joining right now. Please try again in a few minutes.', list: 'Your friends can’t be loaded right now.', lost: 'That didn’t work. Please check your connection and try again.',
  },
};

export const FORM = {
  flakeTitle: 'Send your snowflake', flakeAbout: 'They’ll get the film and your snowflake, and try to cut the same one.', flakeText: (to) => `${to ? `${to}, I` : 'I'} cut you a snowflake. Can you cut the same one?`,
  leave: 'Leave it out',
  title: 'Leave a light on',
  about: 'Make this film for someone you’re thinking of. Leave anything empty that you don’t need.',
  to: 'Their name',
  msg: 'One line from you',
  msgHint: 'I’m proud of you.',
  from: 'Your name',
  scarf: 'Their scarf',
  scarves: { red: 'Red', gold: 'Gold', green: 'Green', blue: 'Blue', cream: 'Cream', pink: 'Pink', peach: 'Peach', mint: 'Mint', sky: 'Sky blue', lilac: 'Lilac' },
  link: 'Your link',
  privacy: 'Anyone with this link can read what you wrote.',
  copy: 'Copy link', failed: 'Press and hold the link to copy it',
  share: 'Share', watch: 'Watch it first', close: 'Close',
  shareText: (to) => (to ? `${to}, this is for you.` : 'This is for you.'),
};

// The private page, keeper.html
export const KEEPER = {
  title: 'My page', off: 'The site isn’t connected to a database yet. The steps are in the README.', only: 'Only for the person who made First Snow.',
  email: 'Email', word: 'Password', go: 'Open', leave: 'Sign out', again: 'Look again', wrong: 'That email or password isn’t right.', notYou: 'This account may not open this page. Did you run the second piece of SQL from the README?', lost: 'The database didn’t answer. Please try again.',
  news: (hanging, waiting) => `${hanging} wishes hang on the trees.${waiting ? ` ${waiting === 1 ? 'One was' : `${waiting} were`} reported, please have a look below.` : ''}`,
  when: ['Today', 'Yesterday', '7 days', 'All time'],
  // the names on the left are the ones the site counts, see seen() in supabase/schema.sql
  what: { visit: 'Visitors', new: 'Here for the first time', link: 'Came with somebody’s link', start: 'Started the film', film: 'Saw the end', snowflake: 'Solved a snowflake', valley: 'Went to the valley', wish: 'Hung a wish', sent: 'Sent a film', letter: 'Closed a letter', join: 'Joined their friends' },
  chart: (days, most) => `Visitors in the last ${days} days. The highest bar is ${most}.`, day: (day, n) => `${day}: ${n}`, each: 'Every day in numbers',
  wishes: 'Everybody who hung a wish', find: 'Find a name or a word', more: 'More', none: 'No wishes yet.', nobody: 'Nothing found.',
  changed: (when) => `changed ${when}`, lights: (n) => (n === 1 ? '1 light' : `${n} lights`), reported: (n) => (n === 1 ? 'Reported once' : `Reported ${n} times`), hidden: 'Hidden', blocked: 'Blocked and hidden',
  fine: 'It’s fine', show: 'Show it again', hide: 'Hide', remove: 'Delete', sure: 'Really delete?', block: 'Block this person', sureBlock: 'Really block?',
  people: 'Everybody who joined', findPeople: 'Find a name', nobodyYet: 'Nobody has joined yet.', joined: (when) => `Joined on ${when}`, google: 'with Google', browser: 'only in one browser', solved: (n) => (n === 1 ? '1 day solved' : `${n} days solved`), unblock: 'Let them in again', isBlocked: 'Blocked', sureAll: 'Really delete everything?',
};
