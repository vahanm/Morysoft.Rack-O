import { useState, useEffect } from "react";
import {
    ref,
    onValue,
    off,
    query,
    orderByChild,
    equalTo
} from "firebase/database";
import {
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut
} from "firebase/auth";
import { auth, db } from "../services/firebase";

export function useGameState() {
    const [user, setUser] = useState(null);
    const [view, setView] = useState('login');
    const [rooms, setRooms] = useState([]);
    const [roomId, setRoomId] = useState(null);
    const [game, setGame] = useState(null);
    const [history, setHistory] = useState([]);
    const [roomSettings, setRoomSettings] = useState({});
    const [playerProfiles, setPlayerProfiles] = useState({});
    const [emoji, setEmoji] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Auth & Profile Listener
    useEffect(() => {
        return onAuthStateChanged(auth, (u) => {
            setUser(u);
            if (u) {
                setView('rooms');
                registerProfile(u.uid);
            } else {
                setView('login');
            }
        });
    }, []);

    // Global Emoji Listener
    useEffect(() => {
        const emojiRef = ref(db, 'emoji');
        onValue(emojiRef, (snapshot) => {
            if (snapshot.exists()) setEmoji(snapshot.val());
        });
        return () => off(emojiRef);
    }, []);

    // Rooms Listener
    useEffect(() => {
        if (!user) return;
        const roomsRef = ref(db, 'rooms');
        const q = query(roomsRef, orderByChild(`players/${user.uid}`), equalTo(true));

        onValue(q, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                setRooms(Object.entries(data).map(([id, r]) => ({
                    roomId: id,
                    ...r,
                    playersCount: Object.keys(r.players || {}).length,
                    isOpen: !r.game,
                    turn: r.game ? r.game.turn : r.organizer
                })));
            } else {
                setRooms([]);
            }
        });
        return () => off(roomsRef);
    }, [user]);

    // Auto-register player profiles from rooms
    useEffect(() => {
        rooms.forEach(room => {
            if (room.players) {
                Object.keys(room.players).forEach(uid => registerProfile(uid));
            }
        });
    }, [rooms]);

    // Specific Room Listener
    useEffect(() => {
        if (!roomId) {
            setGame(null);
            setHistory([]);
            setRoomSettings({});
            return;
        }

        const gameRef = ref(db, `rooms/${roomId}/game`);
        const historyRef = ref(db, `rooms/${roomId}/history`);
        const settingsRef = ref(db, `rooms/${roomId}/settings`);

        onValue(gameRef, (s) => s.exists() && setGame(s.val()));
        onValue(historyRef, (s) => s.exists() && setHistory(s.val()));
        onValue(settingsRef, (s) => s.exists() && setRoomSettings(s.val()));

        return () => {
            off(gameRef);
            off(historyRef);
            off(settingsRef);
        };
    }, [roomId]);

    const registerProfile = (uid) => {
        if (playerProfiles[uid]) return;
        onValue(ref(db, `players/${uid}`), (s) => {
            if (s.exists()) {
                setPlayerProfiles(prev => ({ ...prev, [uid]: s.val() }));
            }
        });
    };

    const selectRoom = (id) => {
        setRoomId(id);
        setView('game');
    };

    const joinRoom = async (inviteId) => {
        if (!user || !inviteId) return;
        setLoading(true);
        try {
            const data = await performAction('join_room', { invitation_id: inviteId });
            selectRoom(inviteId);
            return data;
        } catch (err) {
            console.error('Join error:', err);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        setLoading(true);
        setError(null);
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const register = async (email, password) => {
        setLoading(true);
        setError(null);
        try {
            await createUserWithEmailAndPassword(auth, email, password);
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
        await signOut(auth);
        setRoomId(null);
    };

    const performAction = async (action, params = {}) => {
        if (!user) return;
        if (!roomId && !['new_room', 'update_player', 'join_room'].includes(action)) return;

        const queryParams = new URLSearchParams({
            room: roomId || '',
            player: user.uid,
            action: action,
            ...params
        });

        // Special case: if params has a 'value', we might also want to set [action]=value 
        // for legacy support in api-actions.php (like selected_card)
        if (params.value !== undefined) {
            queryParams.set(action, params.value);
        }

        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`/api.php?${queryParams.toString()}`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();

            if (data.status === 'error') {
                throw new Error(data.message || 'Unknown API error');
            }

            // Handle room creation success
            if (action === 'new_room' && data.room) {
                selectRoom(data.room);
            }

            console.log('API Success:', data);
            return data;
        } catch (err) {
            console.error('API Error:', err);
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    return {
        user,
        view,
        setView,
        rooms,
        roomId,
        game,
        history,
        roomSettings,
        playerProfiles,
        emoji,
        loading,
        error,
        selectRoom,
        registerProfile,
        login,
        register,
        logout,
        performAction,
        joinRoom
    };
}
