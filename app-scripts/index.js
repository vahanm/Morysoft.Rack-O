function copyInput(inputId) {
  // Get the text field
  const copyText = document.getElementById(inputId);

  // Select the text field
  copyText.select();
  copyText.setSelectionRange(0, 99999); // For mobile devices

   // Copy the text inside the text field
  navigator.clipboard.writeText(copyText.value);

  // Alert the copied text
  alert("Copied the text: " + copyText.value);
}

function shareInput(inputId, isUrl) {
  // Get the text field
  const copyText = document.getElementById(inputId);
  
  navigator.share({
	  title: 'Rack-O Game Room',
	  [isUrl ? 'url' : 'text']: copyText.value,
  });
}

function score(cards, playersCount) {
	let l = -1;
	let s = 0;
	
	let f = 1;
	let q = 1;
	
	for (let c of cards) {
		if (c < l) {
			break;
		}
		
		if (c == l + 1) {
			q++;
		} else {
			if (q > f) {
				f = q;
			}
			
			q = 1;
		}
		
		if (q > f) {
			f = q;
		}
		
		l = c;
		s++;
	}
	
	if (playersCount === 2) {
		return s * 5 + (s === 10 && f > 2 ? 25 * 2 ** Math.max(f - 3, 0) : 0);
	} else {
		return s * 5 + (s === 10 ? 25 * ((f > 2 ? 2 ** Math.max(f - 2, 0) : 0) + 1) : 0);
	}
}

window.doAction = function doAction(scope, { currentTarget }) {
	const { playerId, roomId } = state;
	const { name, value, tagName, dataset: { actionName, actionValue, actionDisabled } } = currentTarget;
	
	if (actionDisabled === 'true') {
		return;
	}
	
	fetch(`/api.php?room=${roomId()}&player=${playerId()}&${actionName || name}=${actionValue || value}`)
		.then(res => res.json())
		.then(res => {
			console.log('action', res);
		}, ex => {
			console.error('action', ex);
		});
};

document.body.addEventListener('click', function (event) {
    if (event.target.tagName === 'BUTTON' && event.target.name === 'action') {
        window.doAction(null, event);
    }
});

var state = { };

state.view = ko.observable('login');

state.playerProfiles = ko.observable({});
state.player = ko.observable(null);
state.playerId = ko.computed(function () {
	return this.player()?.uid ?? null;
}, state);
state.playerProfile = ko.computed(function () {
	const playerId = this.playerId();
	const profiles = this.playerProfiles();
	
	const profile = profiles[playerId];
	
	return playerId && profile
		? profile
		: null;
}, state);

state.skins = ko.observable([ 'piano', 'classic', 'mini' ]);
state.skin = ko.computed(function() {
	return this.playerProfile() && this.playerProfile().skin || 'piano';
}, state);

state.emoji = ko.observable([]);
state.playerEmoji = ko.computed(function() {
	return this.playerProfile() && this.emoji().find(e => e.code === this.playerProfile().player_emoji);
}, state);

state.rooms = ko.observable(null);

state.roomId = ko.observable(null);
state.room = ko.computed(function() {
	return this.roomId() ? this.rooms().find(room => room.roomId === this.roomId()) : null;
}, state);
state.roomSettings = ko.observable({});
state.game = ko.observable(null); //ko.computed(function() { return this.room() ? this.room().game : null; }, state);
state.isMyTurn = ko.computed(function() {
	return !!this.game() && this.game().turn === this.playerId();
}, state);
state.history = ko.observable(null); //ko.computed(function() { return this.room() ? this.room().history : null; }, state);


state.playerCards = ko.computed(function() {
	const game = this.game();
	
	if (!game) {
		return null;
	}

	const playerCards = {};

	for (let [playerId, cards] of Object.entries(game.player_cards)) {
		let sequence = 1;
		let l = 0;
		
		playerCards[playerId] = cards.map((n, i) => {
			const nc = i < 9 ? cards[i + 1] : -1;
			const pc = i > 0 ? cards[i - 1] : -1;
			
			if (n === nc - 1 && n !== pc + 1) {
				sequence = sequence === 1 ? 2 : 1;
			}

			const card = {
				index: i,
				score: (i + 1) * 5,
				isCorrect: n > l,
				number: n,
				sequence: (n === nc - 1 || n === pc + 1) ? sequence : 0,
			};
			
			l = n > l ? n : 99;
			
			return card;
		});
	}
	
	return playerCards;
}, state);

state.myCards = ko.computed(function() {
	const playerId = this.playerId();
	const playerCards = this.playerCards();
	
	if (!playerId || !playerCards) {
		return [];
	}
	
	return playerCards[playerId];
}, state);

state.playersCount = ko.computed(function() {
	const room = this.room();
	
	if (!room) {
		return 0;
	}

	return Object.keys(room.players).length;
}, state);
state.playerScores = ko.computed(function() {
	const scores = {};
	
	const game = this.game();
	
	if (game) {
		const playerCards = game.player_cards;
		const playersCount = Object.keys(playerCards).length;
	
		for (let playerId in playerCards) {
			const cards = playerCards[playerId];
			const playerScore = score(cards, playersCount);
			
			scores[playerId] = playerScore;
		}
	}

	return scores;
}, state);
state.opponents = ko.computed(function() {
	const room = this.room();
	const playerId = this.playerId();
	const profiles = this.playerProfiles();
	const scores = this.playerScores();
	const history = this.history();
	const emoji = this.emoji();
	const playerCards = this.playerCards();
	
	const opponents = room
		? room.players
		: playerId
		? [playerId]
		: [];
	
	return opponents.map((id, i) => ({
		index: i + 1,
		playerId: id,
		name: profiles[id] ? profiles[id].player_name : id,
		emoji: profiles[id] && emoji.find(e => e.code === profiles[id].player_emoji),
		currentScore: scores && scores[id] || 0,
		totalScore: history && history.reduce((s, a) => a.players.find(p => p.playerId === id).score + s, 0) || 0,
		cards: playerCards && playerCards[id] || null,
	}));
}, state);
state.cardsCount = ko.computed(function() {
	return 20 + 10 * this.opponents().length;
}, state);

state.winner = ko.computed(function() {
	const playerScores = this.playerScores();
	const playersCount = Object.keys(playerScores).length;

	for (let playerId in playerScores) {
		const playerScore = playerScores[playerId];
		
		if (playerScore > 50 || playerScore === 50 && playersCount > 2) {
			return playerId;
		}
	}
	
	return false;
}, state);

state.debug = ko.computed(function() {
	const game = this.game();
	const { turn, winner, player_cards, closed_cards, open_cards } = game || {};
	
	return JSON.stringify({
		view: this.view(),
		playerId: this.playerId(),
		playerProfile: this.playerProfile(),
		playerProfiles: this.playerProfiles()?.length || 0,
		playerEmoji: this.playerEmoji(),
		skin: this.skin(),
		isMyTurn: this.isMyTurn(),
		roomId: this.roomId(),
		room: !!this.room(),
		game: game && {
			turn,
			winner,
			player_cards: Object.keys(player_cards),
			closed_cards: closed_cards.length,
			open_cards: open_cards.length,
		},
		history: this.history() ? this.history().length : [],
		roomSettings: this.roomSettings(),
		cardsCount: this.cardsCount(),
		playersCount: this.playersCount(),
		playerScores: this.playerScores(),
		winner: this.winner(),
		myCards: this.myCards(),
	}, undefined, 4);
}, state);

ko.applyBindings(state, document.getElementById('root'));


// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.2.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.2.0/firebase-analytics.js";
import {
	getDatabase,
	ref,
	onValue,
	get,
	child,
	set,
	push,
	update,
	runTransaction,
	increment,
	onChildAdded,
	onChildChanged,
	onChildRemoved,
	query,
	limitToLast,
	orderByChild,
	orderByKey,
	orderByValue,
	off,
	equalTo,
} from "https://www.gstatic.com/firebasejs/10.2.0/firebase-database.js";
import {
	getAuth,
	onAuthStateChanged,
	updateProfile,
	createUserWithEmailAndPassword,
	signInWithEmailAndPassword,
} from "https://www.gstatic.com/firebasejs/10.2.0/firebase-auth.js";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
	apiKey: "AIzaSyAolpssoE4nkdtCkEOrYQN4Fu2eSrIGllI",
	authDomain: "rack-o.firebaseapp.com",
	projectId: "rack-o",
	storageBucket: "rack-o.appspot.com",
	messagingSenderId: "562308595902",
	appId: "1:562308595902:web:575ace075cf349a6aa1eef",
	measurementId: "G-PD6TCN0DZG",
	databaseURL: 'https://rack-o-default-rtdb.europe-west1.firebasedatabase.app',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth();
const user = auth.currentUser;

// Database
const db = getDatabase();
const dbEmojiRef = ref(db, 'emoji');
const dbRoomsRef = ref(db, 'rooms');


function go_to(player, room = false, invitation_id = false) {
	let header = '/';
	
	if (player) {
		header += `?player=${player}`;
	
		if (room) {
			header += `&room=${room}`;
		}
	
		if (invitation_id) {
			header += `&invitation_id=${invitation_id}`;
		}
	}
	
	window.location = header;
}

function registerPlayerProfile(playerId) {
	if (playerId in state.playerProfiles()) {
		return;
	}
	
	state.playerProfiles({ ...state.playerProfiles(), [playerId]: null });
	
	onValue(ref(db, `players/${playerId}`), (snapshot) => {
		if (snapshot.exists()) {
			state.playerProfiles({ ...state.playerProfiles(), [playerId]: snapshot.val() });
		}
	}, (error) => {
		console.error('db:emoji', error);
	});
}

onAuthStateChanged(auth, (user) => {
	if (!user) {
		return;
	}
	
	state.player(user);
	
	registerPlayerProfile(user.uid);
	
	state.view('rooms');
	
	off(dbRoomsRef);
	
	onValue(query(dbRoomsRef, orderByChild(`players/${state.playerId()}`), equalTo(true)), (snapshot) => {
		if (snapshot.exists()) {
			const rooms = snapshot.val();
			
			state.rooms(Object.entries(rooms).map(([roomId, room]) => {
				const playersCount = Object.keys(room.players).length;
				const exit = () => {
					if (state.roomId()) {
						off(ref(db, `rooms/${state.roomId()}/game`));
						off(ref(db, `rooms/${state.roomId()}/history`));
						off(ref(db, `rooms/${state.roomId()}/settings`));
					}
				    
					state.roomId(null);
					state.view('rooms');
				};
				
				return {
					roomId: roomId,
					organizer: room.organizer,
					players: Object.keys(room.players),
					playersCount,
					playedGamesCount: room.history ? room.history.length : 0,
					playedSetsCount: room.sets ? room.sets.length : 0,
					isOpen: !room.game,
					turn: room.game ? room.game.turn : room.organizer,
					settings: {
					    show_closed_cards: false,
					    show_new_card: false,
					    show_open_cards: false,
					    show_player_cards: false,
					    show_player_score: false,

					    ...room.settings
					},
					exit,
					select: () => {
					    exit();
						
						state.roomId(roomId);
						state.view('game');
						
						for (const playerId in room.players) {
							registerPlayerProfile(playerId);
						}
											
						onValue(ref(db, `rooms/${roomId}/game`), (snapshot) => {
							if (snapshot.exists()) {
								state.game(snapshot.val());
							}
						}, (error) => {
							console.error('db:emoji', error);
						});
						
						onValue(ref(db, `rooms/${roomId}/history`), (snapshot) => {
							if (snapshot.exists()) {
								state.history(snapshot.val().filter(h => h).map((h, i) => ({
									index: i,
									winnerId: h.winner,
									playersCount,
									players: Object.entries(h.player_cards).map(([playerId, cards]) => ({
										playerId,
										isWinner: playerId === h.winner,
										isMe: playerId === state.playerId(),
										cards,
										score: score(cards, playersCount),
									}))
								})));
							}
						}, (error) => {
							console.error('db:emoji', error);
						});
						
						onValue(ref(db, `rooms/${roomId}/settings`), (snapshot) => {
							if (snapshot.exists()) {
								state.roomSettings(snapshot.val());
								console.log('db:roomSettings', snapshot.val());
							} else {
								console.log('db:roomSettings', "No data available");
							}
						}, (error) => {
							console.error('db:roomSettings', error);
						});
						
						window.updateRoomSettings = function updateProfile(prop, value) {
							set(ref(db, `rooms/${roomId}/settings/${prop}`), value);
						};
					},
				};
			}));
			
			console.log('db:rooms', snapshot.val());
		} else {
			state.rooms([]);
			console.log('db:rooms', "No data available");
		}
	}, (error) => {
		console.error('db:emoji', error);
	}, { onlyOnce: true });
	
	window.updateProfile = function updateProfile(prop, value) {
		set(ref(db, `players/${user.uid}/${prop}`), value);
	};
	
	console.log('onAuthStateChanged', user);
});

get(dbEmojiRef, { onlyOnce: true }).then((snapshot) => {
	if (snapshot.exists()) {
		state.emoji(snapshot.val());
		console.log('db:emoji', snapshot.val());
	} else {
		console.log('db:emoji', "No data available");
	}
}).catch((error) => {
	console.error('db:emoji', error);
});

/*
// Registration form
const registrationForm = document.getElementById('registration-form');
registrationForm.addEventListener('submit', (e) => {
	e.preventDefault();
	const email = document.getElementById('reg-email').value;
	const password = document.getElementById('reg-password').value;
	
	createUserWithEmailAndPassword(auth, email, password)
		.then((userCredential) => {
			// Registration successful
			console.log("Registration successful!", userCredential);
		})
		.catch((error) => {
			console.error("Registration error:", error.message);
			
			alert(error.message);
		});
});

// Login form
const loginForm = document.getElementById('login-form');
loginForm.addEventListener('submit', (e) => {
	e.preventDefault();
	const email = document.getElementById('login-email').value;
	const password = document.getElementById('login-password').value;

	signInWithEmailAndPassword(auth, email, password)
		.then((userCredential) => {
			// Login successful
			console.log("Login successful!", userCredential);
		})
		.catch((error) => {
			console.error("Login error:", error.message);
			
			alert(error.message);
		});
});
*/

/*
const debEmojiRef = ref(db, 'rooms/' + '9A573BBF-452E-4208-9434-0E07C6555CD9');

onValue(debEmojiRef, (snapshot) => {
  const data = snapshot.val();
  console.log(snapshot, data);
});
*/


// Registration form
const registrationForm = document.getElementById('registration-form');
registrationForm.addEventListener('submit', (e) => {
	e.preventDefault();
	const email = document.getElementById('reg-email').value;
	const password = document.getElementById('reg-password').value;
	
	createUserWithEmailAndPassword(auth, email, password)
		.then((userCredential) => {
			// Registration successful
			console.log("Registration successful!", userCredential);
		})
		.catch((error) => {
			console.error("Registration error:", error.message);
			
			alert(error.message);
		});
});

// Login form
const loginForm = document.getElementById('login-form');
loginForm.addEventListener('submit', (e) => {
	e.preventDefault();
	const email = document.getElementById('login-email').value;
	const password = document.getElementById('login-password').value;

	signInWithEmailAndPassword(auth, email, password)
		.then((userCredential) => {
			// Login successful
			console.log("Login successful!", userCredential);
		})
		.catch((error) => {
			console.error("Login error:", error.message);
			
			alert(error.message);
		});
});

