import React, { useState, useEffect } from "react";
import { Player, GameState } from "./types";
import Registration from "./components/Registration";
import VotingInterface from "./components/VotingInterface";
import PresenterDashboard from "./components/PresenterDashboard";
import AdminPanel from "./components/AdminPanel";
import { motion, AnimatePresence } from "motion/react";
import { Monitor, HelpCircle, User, Sparkles } from "lucide-react";
import { 
  doc, 
  collection, 
  setDoc, 
  updateDoc, 
  onSnapshot, 
  getDoc,
  getDocs,
  writeBatch
} from "firebase/firestore";
import { db, isFirebaseActive } from "./firebase";

// Default/fallback structural state
const initialGameState: GameState = {
  currentRoundIndex: 0,
  roundPhase: "REGISTRATION",
  timerRemaining: 30,
  players: {},
  startedAt: null,
};

export default function App() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [gameState, setGameState] = useState<GameState>(initialGameState);
  const [viewMode, setViewMode] = useState<"PARTICIPANT" | "PRESENTER">("PARTICIPANT");
  const [loading, setLoading] = useState(true);

  // 1. Read local configuration on bootstrap
  useEffect(() => {
    const localId = localStorage.getItem("v360_player_id");
    const localName = localStorage.getItem("v360_player_name");
    const localAvatar = localStorage.getItem("v360_player_avatar");
    const localColor = localStorage.getItem("v360_player_color");
    const localMission = localStorage.getItem("v360_player_mission") || null;
    const localMode = localStorage.getItem("v360_view_mode") as "PARTICIPANT" | "PRESENTER" | null;

    if (localMode === "PRESENTER") {
      setViewMode("PRESENTER");
    }

    if (localId && localName) {
      const activePlayer: Player = {
        id: localId,
        name: localName,
        avatar: localAvatar || "🚀",
        color: localColor || "#D46900",
        ready: false,
        active: true,
        votes: [null, null, null],
        participatedMissionId: localMission,
      };
      setPlayer(activePlayer);
    }
    setLoading(false);
  }, []);

  // 2. Manage Real-time Firestore Subscriptions
  useEffect(() => {
    if (!isFirebaseActive || !db) return;

    // A. Sync Root Game Document
    const gameDocRef = doc(db, "games", "v360_hackathon");
    
    const initGame = async () => {
      try {
        const snap = await getDoc(gameDocRef);
        if (!snap.exists()) {
          await setDoc(gameDocRef, {
            currentRoundIndex: 0,
            roundPhase: "REGISTRATION",
            timerRemaining: 30,
            startedAt: null,
          });
        }
      } catch (err) {
        console.warn("Could not check or initialize game document inside Firestore:", err);
      }
    };
    initGame();

    const unsubscribeGame = onSnapshot(gameDocRef, (snap) => {
      if (snap.exists()) {
        const gameData = snap.data();
        setGameState((prev) => ({
          ...prev,
          currentRoundIndex: gameData.currentRoundIndex ?? 0,
          roundPhase: gameData.roundPhase ?? "REGISTRATION",
          timerRemaining: gameData.timerRemaining ?? 30,
          startedAt: gameData.startedAt ?? null,
        }));
      }
    });

    // B. Sync Players Subcollection
    const playersColRef = collection(db, "games", "v360_hackathon", "players");
    const unsubscribePlayers = onSnapshot(playersColRef, (snap) => {
      const playersList: Record<string, Player> = {};
      snap.forEach((playerDoc) => {
        const pData = playerDoc.data();
        playersList[playerDoc.id] = {
          id: playerDoc.id,
          name: pData.name || "",
          avatar: pData.avatar || "",
          color: pData.color || "",
          ready: pData.ready || false,
          active: pData.active || false,
          votes: pData.votes || [null, null, null],
          participatedMissionId: pData.participatedMissionId || null,
          lastSeen: pData.lastSeen || Date.now(),
        };
      });
      
      setGameState((prev) => ({
        ...prev,
        players: playersList,
      }));
    });

    return () => {
      unsubscribeGame();
      unsubscribePlayers();
    };
  }, [isFirebaseActive]);

  // 3. Keep current player hook state synchronous with loaded players state
  useEffect(() => {
    if (player && gameState.players[player.id]) {
      const serverPlayer = gameState.players[player.id];
      if (
        player.ready !== serverPlayer.ready ||
        player.active !== serverPlayer.active ||
        JSON.stringify(player.votes) !== JSON.stringify(serverPlayer.votes) ||
        player.participatedMissionId !== serverPlayer.participatedMissionId
      ) {
        setPlayer(serverPlayer);
      }
    }
  }, [gameState.players, player?.id]);

  // 4. Heartbeat keeping players active
  useEffect(() => {
    if (!player) return;
    
    const updateHeartbeat = async () => {
      if (isFirebaseActive && db) {
        const playerDocRef = doc(db, "games", "v360_hackathon", "players", player.id);
        try {
          await updateDoc(playerDocRef, {
            active: true,
            lastSeen: Date.now(),
          });
        } catch (e) {
          // Document may not exist in Firestore yet if we just refreshed or are launching
        }
      }
    };

    updateHeartbeat();
    const interval = setInterval(updateHeartbeat, 6000);
    return () => clearInterval(interval);
  }, [player?.id, isFirebaseActive]);

  // 5. Presenter Master Game Loop (Timer, automatic advancement, housekeeper)
  useEffect(() => {
    if (viewMode !== "PRESENTER") return;

    const presenterTick = async () => {
      // A. Decrement countdown timer if in voting phase
      if (gameState.roundPhase === "VOTING") {
        if (gameState.timerRemaining > 0) {
          const nextTimer = gameState.timerRemaining - 1;
          
          // Check if all active players have voted
          const activePlayers = (Object.values(gameState.players) as Player[]).filter((p) => p.active);
          const activeVotes = activePlayers.filter((p) => p.votes[gameState.currentRoundIndex] !== null);
          
          let earlyEnd = false;
          if (activePlayers.length > 0 && activeVotes.length === activePlayers.length) {
            earlyEnd = true;
          }

          if (isFirebaseActive && db) {
            const gameDocRef = doc(db, "games", "v360_hackathon");
            if (earlyEnd || nextTimer === 0) {
              await updateDoc(gameDocRef, {
                timerRemaining: 0,
                roundPhase: "RESULTS",
              });
            } else {
              await updateDoc(gameDocRef, {
                timerRemaining: nextTimer,
              });
            }
          } else {
            // Local simulation fallback timer
            setGameState((prev) => {
              const updated = { ...prev };
              if (earlyEnd || nextTimer === 0) {
                updated.timerRemaining = 0;
                updated.roundPhase = "RESULTS";
              } else {
                updated.timerRemaining = nextTimer;
              }
              return updated;
            });
          }
        }
      }

      // B. Advancing automatically when all active users clicked "Preparados"
      if (gameState.roundPhase === "RESULTS") {
        const activePlayers = (Object.values(gameState.players) as Player[]).filter((p) => p.active);
        const readyPlayers = activePlayers.filter((p) => p.ready);

        if (activePlayers.length > 0 && readyPlayers.length === activePlayers.length) {
          await advanceRoundFirestore();
        }
      }

      // C. Housekeeper: mark users whose heartbeat is stale as inactive
      const now = Date.now();
      if (isFirebaseActive && db) {
        (Object.values(gameState.players) as Player[]).forEach(async (p) => {
          if (p.active) {
            const timeSinceLastSeen = now - (p.lastSeen || 0);
            if (timeSinceLastSeen > 12000) {
              const playerDocRef = doc(db, "games", "v360_hackathon", "players", p.id);
              try {
                await updateDoc(playerDocRef, { active: false });
              } catch (err) {}
            }
          }
        });
      } else {
        // Local simulation cleanup of stale mock/local players
        setGameState((prev) => {
          let stateChanged = false;
          const updatedPlayers = { ...prev.players };
          
          Object.keys(updatedPlayers).forEach((k) => {
            const p = updatedPlayers[k];
            if (p.active && !p.id.startsWith("mock_user_")) {
              const timeSinceLastSeen = now - (p.lastSeen || 0);
              if (timeSinceLastSeen > 12000) {
                updatedPlayers[k] = { ...p, active: false };
                stateChanged = true;
              }
            }
          });

          return stateChanged ? { ...prev, players: updatedPlayers } : prev;
        });
      }
    };

    const intervalId = setInterval(presenterTick, 1000);
    return () => clearInterval(intervalId);
  }, [viewMode, gameState.roundPhase, gameState.timerRemaining, gameState.players, gameState.currentRoundIndex, isFirebaseActive]);

  // Round advancer directly supporting Firestore batches
  const advanceRoundFirestore = async () => {
    const nextRound = gameState.currentRoundIndex + 1;
    let nextPhase: "VOTING" | "COMPLETED" = "VOTING";
    if (nextRound > 2) {
      nextPhase = "COMPLETED";
    }

    if (isFirebaseActive && db) {
      try {
        const gameDocRef = doc(db, "games", "v360_hackathon");
        await updateDoc(gameDocRef, {
          currentRoundIndex: nextRound <= 2 ? nextRound : 2,
          roundPhase: nextPhase,
          timerRemaining: 30,
        });

        const playersCol = collection(db, "games", "v360_hackathon", "players");
        const snap = await getDocs(playersCol);
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.forEach((playerDoc) => {
            batch.update(playerDoc.ref, { ready: false });
          });
          await batch.commit();
        }
      } catch (err) {
        console.warn("Could not advance round in Firestore:", err);
      }
    } else {
      setGameState((prev) => {
        const copy = { ...prev };
        if (prev.currentRoundIndex < 2) {
          copy.currentRoundIndex++;
          copy.roundPhase = "VOTING";
          copy.timerRemaining = 30;
          Object.keys(copy.players).forEach((id) => {
            copy.players[id] = { ...copy.players[id], ready: false };
          });
        } else {
          copy.roundPhase = "COMPLETED";
          Object.keys(copy.players).forEach((id) => {
            copy.players[id] = { ...copy.players[id], ready: false };
          });
        }
        return copy;
      });
    }
  };

  // Handle Joining
  const handleJoin = async (name: string, avatar: string, color: string, participatedMissionId: string | null) => {
    const storedId = localStorage.getItem("v360_player_id") || `user_${Math.random().toString(36).substring(2, 9)}`;
    const guestPlayer: Player = {
      id: storedId,
      name: name.slice(0, 18).trim(),
      avatar: avatar || "🚀",
      color: color || "#D46900",
      ready: false,
      active: true,
      votes: [null, null, null],
      participatedMissionId,
      lastSeen: Date.now(),
    };

    if (isFirebaseActive && db) {
      try {
        const playerDocRef = doc(db, "games", "v360_hackathon", "players", storedId);
        await setDoc(playerDocRef, guestPlayer);
      } catch (err) {
        console.warn("Could not save joined player to Firestore:", err);
      }
    } else {
      setGameState((prev) => {
        const updatedPlayers = { ...prev.players, [storedId]: guestPlayer };
        return { ...prev, players: updatedPlayers };
      });
    }

    setPlayer(guestPlayer);
    localStorage.setItem("v360_player_id", storedId);
    localStorage.setItem("v360_player_name", guestPlayer.name);
    localStorage.setItem("v360_player_avatar", guestPlayer.avatar);
    localStorage.setItem("v360_player_color", guestPlayer.color);
    if (participatedMissionId) {
      localStorage.setItem("v360_player_mission", participatedMissionId);
    } else {
      localStorage.removeItem("v360_player_mission");
    }
    localStorage.setItem("v360_view_mode", "PARTICIPANT");
    setViewMode("PARTICIPANT");
  };

  // Handle Leaving
  const handleLeave = async () => {
    if (player && isFirebaseActive && db) {
      try {
        const playerDocRef = doc(db, "games", "v360_hackathon", "players", player.id);
        await updateDoc(playerDocRef, { active: false });
      } catch (err) {}
    }
    localStorage.removeItem("v360_player_id");
    localStorage.removeItem("v360_player_name");
    localStorage.removeItem("v360_player_avatar");
    localStorage.removeItem("v360_player_color");
    localStorage.removeItem("v360_player_mission");
    setPlayer(null);
    setViewMode("PARTICIPANT");
  };

  // Handle Cast Vote
  const handleVote = async (voteValue: string) => {
    if (!player) return;

    const currentMissionId = `m${gameState.currentRoundIndex + 1}`;
    if (player.participatedMissionId === currentMissionId) {
      alert("Você atuou no desenvolvimento desta missão, então não pode votar nela!");
      return;
    }

    const updatedVotes = [...player.votes];
    updatedVotes[gameState.currentRoundIndex] = voteValue;

    if (isFirebaseActive && db) {
      try {
        const playerDocRef = doc(db, "games", "v360_hackathon", "players", player.id);
        await updateDoc(playerDocRef, {
          votes: updatedVotes,
          lastSeen: Date.now(),
        });
      } catch (err) {
        console.warn("Could not upload vote to Firestore:", err);
      }
    } else {
      setGameState((prev) => {
        const currentPlayers = { ...prev.players };
        if (currentPlayers[player.id]) {
          currentPlayers[player.id] = {
            ...currentPlayers[player.id],
            votes: updatedVotes,
          };
        }
        return { ...prev, players: currentPlayers };
      });
      setPlayer((prev) => prev ? { ...prev, votes: updatedVotes } : null);
    }
  };

  // Handle Toggle Ready Status ("Preparados?")
  const handlePrepare = async (readyValue: boolean) => {
    if (!player) return;

    if (isFirebaseActive && db) {
      try {
        const playerDocRef = doc(db, "games", "v360_hackathon", "players", player.id);
        await updateDoc(playerDocRef, {
          ready: readyValue,
          lastSeen: Date.now(),
        });
      } catch (err) {
        console.warn("Could not save ready status to Firestore:", err);
      }
    } else {
      setGameState((prev) => {
        const currentPlayers = { ...prev.players };
        if (currentPlayers[player.id]) {
          currentPlayers[player.id] = {
            ...currentPlayers[player.id],
            ready: readyValue,
          };
        }
        return { ...prev, players: currentPlayers };
      });
      setPlayer((prev) => (prev ? { ...prev, ready: readyValue } : null));
    }
  };

  // Handle Admin Dispatch commands
  const handleAdminAction = async (action: string, extraData?: any) => {
    if (isFirebaseActive && db) {
      try {
        const gameDocRef = doc(db, "games", "v360_hackathon");
        
        if (action === "reset") {
          await updateDoc(gameDocRef, {
            currentRoundIndex: 0,
            roundPhase: "REGISTRATION",
            timerRemaining: 30,
            startedAt: null,
          });

          // Reset all player votes/ready in subcollection
          const playersCol = collection(db, "games", "v360_hackathon", "players");
          const snap = await getDocs(playersCol);
          if (!snap.empty) {
            const batch = writeBatch(db);
            snap.forEach((pDoc) => {
              batch.update(pDoc.ref, {
                votes: [null, null, null],
                ready: false,
              });
            });
            await batch.commit();
          }

        } else if (action === "start") {
          await updateDoc(gameDocRef, {
            currentRoundIndex: 0,
            roundPhase: "VOTING",
            timerRemaining: 30,
            startedAt: Date.now(),
          });

          const playersCol = collection(db, "games", "v360_hackathon", "players");
          const snap = await getDocs(playersCol);
          if (!snap.empty) {
            const batch = writeBatch(db);
            snap.forEach((pDoc) => {
              batch.update(pDoc.ref, {
                votes: [null, null, null],
                ready: false,
              });
            });
            await batch.commit();
          }

        } else if (action === "toggle-phase" || action === "skip-delay") {
          if (gameState.roundPhase === "VOTING") {
            await updateDoc(gameDocRef, {
              roundPhase: "RESULTS",
              timerRemaining: 0,
            });
          } else if (gameState.roundPhase === "RESULTS") {
            await advanceRoundFirestore();
          }

        } else if (action === "set-round") {
          const updates: any = {};
          if (extraData?.roundIndex !== undefined) {
            updates.currentRoundIndex = extraData.roundIndex;
          }
          if (extraData?.phase) {
            updates.roundPhase = extraData.phase;
          }
          updates.timerRemaining = 30;
          await updateDoc(gameDocRef, updates);

        } else if (action === "clean-players") {
          const playersCol = collection(db, "games", "v360_hackathon", "players");
          const snap = await getDocs(playersCol);
          if (!snap.empty) {
            const batch = writeBatch(db);
            snap.forEach((pDoc) => {
              batch.delete(pDoc.ref);
            });
            await batch.commit();
          }

        } else if (action === "inject-mock-users") {
          const names = ["Tainah V.", "Bernardo", "Luisa Silva", "Gabriel M.", "Patricia CS", "Rodolfo"];
          const avatars = ["🦊", "🤖", "🚀", "💡", "🦸", "🧠"];
          const colors = ["#D46900", "#6A38B3", "#2563EB", "#10B981", "#EC4899", "#F59E0B"];

          const batch = writeBatch(db);
          for (let i = 0; i < names.length; i++) {
            const mockId = `mock_user_${i}`;
            const mockDocRef = doc(db, "games", "v360_hackathon", "players", mockId);
            
            const randomVote = Math.random() > 0.5 ? "1" : "2";
            const mockVotes = [null, null, null];
            if (gameState.roundPhase === "VOTING" || gameState.roundPhase === "RESULTS") {
              mockVotes[gameState.currentRoundIndex] = randomVote;
            }

            batch.set(mockDocRef, {
              id: mockId,
              name: names[i],
              avatar: avatars[i],
              color: colors[i],
              ready: gameState.roundPhase === "RESULTS",
              active: true,
              votes: mockVotes,
              lastSeen: Date.now(),
            });
          }
          await batch.commit();
        }
      } catch (err) {
        console.warn("Could not dispatch admin action to Firestore:", err);
      }
    } else {
      // Offline Local state transition simulation engine
      setGameState((prev) => {
        const copy = { ...prev };
        
        if (action === "reset") {
          copy.currentRoundIndex = 0;
          copy.roundPhase = "REGISTRATION";
          copy.timerRemaining = 30;
          copy.startedAt = null;
          Object.keys(copy.players).forEach((id) => {
            copy.players[id] = {
              ...copy.players[id],
              votes: [null, null, null],
              ready: false,
            };
          });
          if (player) {
            setPlayer((prevPlayer) => prevPlayer ? { ...prevPlayer, votes: [null, null, null], ready: false } : null);
          }
        } else if (action === "start") {
          copy.currentRoundIndex = 0;
          copy.roundPhase = "VOTING";
          copy.timerRemaining = 30;
          copy.startedAt = Date.now();
          Object.keys(copy.players).forEach((id) => {
            copy.players[id] = {
              ...copy.players[id],
              votes: [null, null, null],
              ready: false,
            };
          });
          if (player) {
            setPlayer((prevPlayer) => prevPlayer ? { ...prevPlayer, votes: [null, null, null], ready: false } : null);
          }
        } else if (action === "toggle-phase" || action === "skip-delay") {
          if (copy.roundPhase === "VOTING") {
            copy.roundPhase = "RESULTS";
            copy.timerRemaining = 0;
          } else if (copy.roundPhase === "RESULTS") {
            if (copy.currentRoundIndex < 2) {
              copy.currentRoundIndex++;
              copy.roundPhase = "VOTING";
              copy.timerRemaining = 30;
              Object.keys(copy.players).forEach((id) => {
                copy.players[id] = { ...copy.players[id], ready: false };
              });
            } else {
              copy.roundPhase = "COMPLETED";
              Object.keys(copy.players).forEach((id) => {
                copy.players[id] = { ...copy.players[id], ready: false };
              });
            }
          }
        } else if (action === "set-round") {
          if (extraData?.roundIndex !== undefined) {
            copy.currentRoundIndex = extraData.roundIndex;
          }
          if (extraData?.phase) {
            copy.roundPhase = extraData.phase;
          }
          copy.timerRemaining = 30;
        } else if (action === "clean-players") {
          copy.players = {};
          if (player) {
            localStorage.removeItem("v360_player_id");
            setPlayer(null);
          }
        } else if (action === "inject-mock-users") {
          const names = ["Tainah V.", "Bernardo", "Luisa Silva", "Gabriel M.", "Patricia CS", "Rodolfo"];
          const avatars = ["🦊", "🤖", "🚀", "💡", "🦸", "🧠"];
          const colors = ["#D46900", "#6A38B3", "#2563EB", "#10B981", "#EC4899", "#F59E0B"];

          for (let i = 0; i < names.length; i++) {
            const mockId = `mock_user_${i}`;
            const randomVote = Math.random() > 0.5 ? "1" : "2";
            const mockVotes = [null, null, null];
            if (copy.roundPhase === "VOTING" || copy.roundPhase === "RESULTS") {
              mockVotes[copy.currentRoundIndex] = randomVote;
            }

            copy.players[mockId] = {
              id: mockId,
              name: names[i],
              avatar: avatars[i],
              color: colors[i],
              ready: copy.roundPhase === "RESULTS",
              active: true,
              votes: mockVotes,
              lastSeen: Date.now(),
            };
          }
        }

        return copy;
      });
    }
  };

  // Master switch to Presenter view index
  const handleEnterPresenterMode = () => {
    setViewMode("PRESENTER");
    localStorage.setItem("v360_view_mode", "PRESENTER");
  };

  const handleEnterParticipantMode = () => {
    setViewMode("PARTICIPANT");
    localStorage.setItem("v360_view_mode", "PARTICIPANT");
  };

  // Calculate stable hash coordinates for stamps so they remain synchronized across screens
  const getStableCoordinates = (playerId: string, roundIndex: number) => {
    let hash = 0;
    const str = playerId + roundIndex.toString();
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // Limits: X (12% to 80%), Y (35% to 80%) to fit nicely inside options image area
    const x = 15 + Math.abs((hash * 17) % 70); 
    const y = 35 + Math.abs((hash * 31) % 55); 
    const angle = (hash % 16) - 8; // Slight rotation stamp effect between -8 and +8 degrees
    
    return { x, y, angle };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center font-mono">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-orange border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-brand-grey uppercase tracking-widest">Iniciando V360 Experience...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy text-brand-white relative">
      
      {/* HUD Quick view-toggle ribbon on Participant interface */}
      {viewMode === "PARTICIPANT" && player && (
        <div className="fixed bottom-4 right-4 z-40 max-w-xs font-sans">
          <button
            onClick={handleEnterPresenterMode}
            id="btn-switch-projection"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#000523]/95 border border-[#2563EB]/40 hover:bg-[#2563EB]/10 transition-all text-[11px] font-semibold text-brand-grey rounded-[25px] cursor-pointer shadow-lg tracking-wider"
          >
            <Monitor className="w-3.5 h-3.5 text-orange" />
            <span>Mudar para Projetor</span>
          </button>
        </div>
      )}

      {/* Presenter toggle back to Play mode ribbon */}
      {viewMode === "PRESENTER" && (
        <div className="fixed bottom-4 right-4 z-40 max-w-xs font-sans">
          <button
            onClick={handleEnterParticipantMode}
            id="btn-switch-player"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#000523]/95 border border-[#D46900]/40 hover:bg-[#D46900]/10 transition-all text-[11px] font-semibold text-brand-grey rounded-[25px] cursor-pointer shadow-lg tracking-wider"
          >
            <User className="w-3.5 h-3.5 text-brand-purple" />
            <span>Voltar para Votador</span>
          </button>
        </div>
      )}

      {/* CENTRALIZED VIEW DISPATCH ROUTER */}
      <AnimatePresence mode="wait">
        {viewMode === "PRESENTER" ? (
          <motion.div
            key="presenter-dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <PresenterDashboard
              gameState={gameState}
              onAdminAction={handleAdminAction}
              getStableCoordinates={getStableCoordinates}
            />
          </motion.div>
        ) : !player ? (
          <motion.div
            key="registration-form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Registration
              onJoin={handleJoin}
              onEnterPresenterMode={handleEnterPresenterMode}
            />
          </motion.div>
        ) : (
          <motion.div
            key="voter-interface"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <VotingInterface
              player={player}
              gameState={gameState}
              onVote={handleVote}
              onPrepare={handlePrepare}
              onLeave={handleLeave}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Embedded Collapsible Organizers Panel */}
      <AdminPanel gameState={gameState} onAdminAction={handleAdminAction} />

    </div>
  );
}
