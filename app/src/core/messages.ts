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

  // Errors (API reasons)
  err_offline: 'No connection. Check the internet and try again.',
  err_room_not_found: 'No room has this code. Check it with the host, or ask for the invite link.',
  err_room_full: 'The room is full. Ask the host to start a new room.',
  err_room_closed: 'This room is closed.',
  err_round_in_play: 'A round is in play. Try again when it ends.',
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