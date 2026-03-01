import { useState, useEffect } from "react";
import {
    ref,
    onValue,
    off,
    query,
    orderByChild,
    equalTo
} from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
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
        selectRoom,
        registerProfile
    };
}
