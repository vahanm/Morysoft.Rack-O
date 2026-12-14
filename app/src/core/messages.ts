// English defines the keys. The other studio languages (ru, hy, es, it, de) come before the first release.
export const en = {
  appName: 'Rack-O',
  loading: 'Loading…',
  back: 'Back',
  close: 'Close',
  cancel: 'Cancel',
  tryAgain: 'Try again',

  // Sign in
  signInTitle: 'Play cards with friends',
  signInLead: 'Sort your rack from low to high before anyone else.',
  signInTab: 'Sign in',
  signUpTab: 'Create account',
  email: 'Email',
  password: 'Password',
  passwordHint: 'At least 6 characters.',
  signIn: 'Sign in',
  signUp: 'Create account',
  forgot: 'Forgot password?',
  resetSent: 'We sent a reset link to {email}.',
  testBuild: 'Test build {v}: rooms and scores here are test data.',

  // Rooms
  rooms: 'Rooms',
  newRoom: 'New room',
  joinWithCode: 'Join with code',
  noRooms: 'No rooms yet. Start one and share the link, or join with a friend\'s code.',
  yourTurn: 'Your turn',
  playing: 'Playing',
  waiting: 'Waiting for players',
  roundOver: 'Round over',
  playersCount: '{n} of {max} players',
  settings: 'Settings',

  // New room
  roomName: 'Room name',
  defaultRoomName: 'Friday table',
  playTo: 'Play to',
  oneRound: '1 round',
  playToHint: 'The match ends when someone reaches this total.',
  everyoneSees: 'Everyone can see',
  showDrawn: 'The card a player drew',
  showDiscards: 'The whole discard pile',
  showScores: 'Scores during the round',
  showRacks: 'Every rack during the round',
  racksAtEnd: 'Racks are always shown when a round ends.',
  createRoom: 'Create room',

  // Join
  joinTitle: 'Join a room',
  roomCode: 'Room code',
  codeHint: '12 letters and numbers. Spaces and dashes don\'t matter.',
  join: 'Join',
  invitedTo: 'You\'re invited to play',
  inviteSignIn: 'Sign in to take your seat. You come straight back here after, and join the room.',

  // Lobby
  lobbyLead: 'Share the link or the code. The round starts when the host deals.',
  shareLink: 'Share invite link',
  copied: 'Link copied',
  players: 'Players',
  host: 'host',
  you: 'You',
  freeSeat: 'Free seat',
  deal: 'Deal first round',
  dealNext: 'Deal next round',
  needTwo: 'Waiting for at least 2 players.',
  waitingForHost: 'Waiting for {name} to deal.',
  leaveRoom: 'Leave room',
  playToN: 'Play to {n}',

  // Table
  deck: 'Deck',
  deckLeft: '{n} left',
  discard: 'Discard',
  draw: 'Draw',
  hintStart: 'Draw from the deck, or tap a row to put the {n} there.',
  hintStartEmpty: 'Draw from the deck.',
  hintDrawn: 'Tap a row to put it there, or discard it.',
  hintConfirm: 'Tap the row again to swap.',
  discardIt: 'Discard it',
  turnOf: '{name}\'s turn',
  theyDrew: '{name} drew a card',
  rackLocked: 'You can plan, but the rack is locked until your turn.',
  hintDrawnN: 'Tap a row for the {n}, or discard it.',
  isPlaying: '{name} is playing…',
  drawnCard: 'Your drawn card, {n}',
  theirCard: '{name}\'s drawn card',
  deckCards: 'Deck, {n} cards',
  scores: 'Scores',
  rackRow: 'Slot {slot}: {card}. {state}',
  fitsHere: 'fits here',
  tooBig: 'too big here',
  tooSmall: 'too small here',
  inChain: 'in a chain of {n}',
  moveTooLate: 'Someone moved first. The table is up to date now.',

  // Round over
  rackComplete: 'Rack complete!',
  winsRound: '{name} wins round {n}',
  youWinRound: 'You win round {n}',
  roundStopped: 'Round {n} stopped',
  thisRound: 'This round',
  everyRack: 'Every rack',
  inOrder: '{n} in order',
  complete: 'complete',
  seeScores: 'See the scores',

  // Match over
  matchOver: 'Match over',
  winsMatch: '{name} wins the match',
  youWinMatch: 'You win the match',
  newMatch: 'New match, same players',
  backToRooms: 'Back to rooms',
  waitingNewMatch: 'Only the host can start the new match.',

  // Scores
  round: 'Round',
  roundWinnerBold: 'Bold: the round\'s winner.',

  // Settings
  profile: 'Profile',
  name: 'Name',
  save: 'Save',
  saved: 'Saved',
  account: 'Account',
  signOut: 'Sign out',
  deleteAccount: 'Delete account',
  deleteAsk: 'Delete your account?',
  deleteInfo: 'Your login, name and rooms go. Other players keep their scores; your name in them becomes "Deleted player".',
  deleteConfirm: 'Delete for good',
  deletedPlayer: 'Deleted player',
  version: 'Version {v}',
  support: 'Support',

  // Play with bots (games on this device)
  playWithBots: 'Play with bots',
  playWithBotsNoAccount: 'Play with bots, no account',
  or: 'or',
  offlineBanner: 'You\'re offline. Rooms update when you\'re back; bot games work now.',
  onThisDevice: 'On this device',
  yourRooms: 'Your rooms',
  botsKeptHere: 'Bot games are kept on this device only.',
  botGameLine: '{level} · round {n} · you {you}, best {best}',
  bots: 'Bots',
  level: 'Level',
  easy: 'Easy',
  normal: 'Normal',
  hard: 'Hard',
  easyNote: 'Keeps cards near their places and makes a few mistakes. Good for learning.',
  normalNote: 'Puts every card where it helps most and builds runs.',
  hardNote: 'Also weighs the open card against what a draw would bring, so it rarely wastes a turn.',
  quickBots: 'Quick bots',
  quickBotsHint: 'Bots move without a pause to think.',
  dealBots: 'Deal',
  botsNote: 'No internet needed. The game is saved on this device.',
  replaceAsk: 'Start a new game?',
  replaceInfo: 'Your game with {names} on this device ends.',
  replaceConfirm: 'New game',
  endGame: 'End game',
  endGameAsk: 'End this game?',
  endGameInfo: 'The game and its scores on this device go.',
  botsSubtitle: 'Bots · {level}',
  isThinking: '{name} is thinking…',
  bot: 'Bot',
  joinNextRound: 'You have a seat. You get a rack when the next round is dealt.',

  // Round and match details
  inTurns: 'Rack in order in {n} turns',
  inOneTurn: 'Rack in order in 1 turn',
  needsMore: '{name} needs {n} more',
  youNeedMore: 'You need {n} more',
  playsFirst: '{name} plays first in the next round.',
  youPlayFirst: 'You play first in the next round.',
  allInOrder: 'All 10 in order',
  fullBonus: 'Full rack bonus',
  chainBonus: 'Longest chain of {n}',
  matchAfter: 'Match over after {n} rounds',
  matchAfterOne: 'Match over after 1 round',
  firstToPass: 'First to pass {n}',
  oneRoundMatch: 'One round',
  statRoundsWon: 'rounds you won',
  statBest: 'your best round',
  statChain: 'your longest chain',

  // Settings
  game: 'Game',
  sound: 'Sound',
  vibration: 'Vibration',
  tapTwice: 'Tap twice to swap',
  tapTwiceHint: 'Prevents a swap by accident',
  language: 'Language',
  languageName: 'English',
  languagesSoon: 'More languages come before the first release.',
  helpPrivacy: 'Help and privacy',
  howToPlay: 'How to play',
  privacy: 'Privacy policy',
  about: 'About',
  signInOnline: 'Sign in to play online',
  accountKeeps: 'An account keeps your rooms on every device.',

  // Join and invite
  scanQr: 'Scan QR code',
  scanHint: 'Point the camera at the QR code on the host\'s screen.',
  qrLabel: 'QR code of the invite link',
  joinMidRound: 'A round is in play: you join now and get a rack from the next round.',

  // How to play
  rulesGoal: 'Put your 10 cards in order, lowest at the bottom of your rack and highest at the top, before anyone else does.',
  rulesCardsTitle: 'The cards',
  rulesCards: 'Two players play with the cards 1 to 40, three with 1 to 50, four with 1 to 60. Everyone gets 10 cards, placed in the order they are dealt. You never move cards around in your rack: you only swap one card for another.',
  rulesTurnTitle: 'Your turn',
  rulesTurn: 'Take the open card on the discard pile and put it in place of any card in your rack. Or draw the top card of the deck, then put it in your rack or discard it. A card you replace goes onto the discard pile, and the next player goes.',
  rulesDeck: 'When the deck runs out, the discard pile under its open card is turned over and becomes the new deck.',
  rulesEndTitle: 'The end of a round',
  rulesEnd: 'A round ends as soon as a player\'s rack is in order from bottom to top. With two players the rack also needs a run of 3 next numbers somewhere, like 17, 18, 19.',
  rulesScoreTitle: 'Scores',
  rulesScore: 'Every player scores 5 points for each card from the bottom up while each card is higher than the one below it. A rack in order earns more: with three or four players a bonus of 25, and for the longest run of next numbers 50 for a run of 3, doubling with each card more. With two players a run of 3 adds 25, doubling with each card more.',
  rulesMatchTitle: 'The match',
  rulesMatch: 'Rounds go on until someone\'s total reaches the room\'s target (200, 300, 500 or 1000). The highest total at or above it wins the match.',
  // Errors (API reasons)
  err_offline: 'No connection. Check the internet and try again.',
  err_room_not_found: 'No room has this code. Check it with the host, or ask for the invite link.',
  err_room_full: 'The room is full. Ask the host to start a new room.',
  err_room_closed: 'This room is closed.',
  err_round_in_play: 'A round is in play. Try again when it ends.',
  err_stale_move: 'Someone moved first. The table is up to date now.',
  err_not_enough_players: 'At least 2 players are needed.',
  err_not_organizer: 'Only the host can do this.',
  err_bad_name: 'Use 1 to 40 characters.',
  err_bad_request: 'Something in the request was wrong.',
  err_unauthorized: 'Please sign in again.',
  err_server_error: 'The server had a problem. Try again in a moment.',
  err_login_not_deleted: 'Your game data is gone, but the login could not be deleted. Try again.',
  err_auth: 'Email or password is wrong.',
  err_auth_exists: 'An account with this email exists. Sign in instead.',
  err_auth_weak: 'Use at least 6 characters.',
  err_auth_email: 'This email address is not valid.',
  err_no_camera: 'The camera could not start. Type the code instead.',
  err_generic: 'That did not work. Try again.',
};

export type Key = keyof typeof en;

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

/** An API reason or Firebase error code as a sentence. */
export function errorText(reason: string): string {
  const key = `err_${reason}` as Key;
  if (key in en) return t(key);
  if (/wrong-password|invalid-credential|user-not-found|invalid-login/.test(reason)) return t('err_auth');
  if (reason.includes('email-already-in-use')) return t('err_auth_exists');
  if (reason.includes('weak-password')) return t('err_auth_weak');
  if (reason.includes('invalid-email')) return t('err_auth_email');
  return t('err_generic');
}