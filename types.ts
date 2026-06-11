import React, { useState } from "react";
import { GameState } from "../types";
import { Play, RotateCcw, AlertTriangle, Users, BarChart3, Shuffle, Trash2 } from "lucide-react";

interface AdminPanelProps {
  gameState: GameState;
  onAdminAction: (action: string, data?: any) => void;
}

export default function AdminPanel({ gameState, onAdminAction }: AdminPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async (action: string, data?: any) => {
    setIsLoading(true);
    await onAdminAction(action, data);
    setIsLoading(false);
  };

  const handleInjectMockUsers = async () => {
    setIsLoading(true);
    await onAdminAction("inject-mock-users");
    setIsLoading(false);
  };

  const totalPlayers = Object.keys(gameState.players).length;
  const activePlayers = Object.values(gameState.players).filter((p) => p.active).length;

  return (
    <div className="fixed bottom-4 left-4 z-50">
      {/* Collapsed Toggle Button */}
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          id="btn-admin-config"
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0A123E]/90 border border-brand-purple/50 text-brand-grey text-xs font-semibold rounded-[25px] hover:bg-brand-purple/20 transition-all cursor-pointer shadow-lg font-mono tracking-wider"
        >
          <span className="w-2 h-2 rounded-full bg-orange animate-pulse" />
          CMD HOST PANEL
        </button>
      ) : (
        /* Floating Control Sheet */
        <div className="w-80 bg-[#0A123E]/95 border border-brand-purple/40 rounded-[15px] p-4 shadow-2xl backdrop-blur-lg text-brand-white font-sans animate-in fade-in zoom-in-95 duration-200">
          <div className="flex justify-between items-center pb-2 border-b border-brand-purple/20 mb-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange animate-ping" />
              <h3 className="font-mono text-xs font-bold tracking-widest uppercase">
                Painel do Apresentador
              </h3>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-brand-grey/50 hover:text-brand-white text-xs cursor-pointer px-2 py-0.5 rounded-[25px] hover:bg-brand-purple/10"
            >
              FECHAR
            </button>
          </div>

          {/* Stats quick overview */}
          <div className="grid grid-cols-2 gap-2 mb-3 bg-[#050B2E]/60 p-2 rounded-[10px] text-center text-xs font-mono">
            <div>
              <p className="text-brand-grey/50 text-[10px] uppercase">Relação Usuários</p>
              <p className="font-bold text-orange mt-0.5">{activePlayers} / {totalPlayers}</p>
            </div>
            <div>
              <p className="text-brand-grey/50 text-[10px] uppercase">Status Rodda</p>
              <p className="font-bold text-brand-white mt-0.5">{gameState.roundPhase}</p>
            </div>
          </div>

          <div className="space-y-2 mt-4 text-xs font-mono">
            {gameState.roundPhase === "REGISTRATION" ? (
              <button
                onClick={() => handleAction("start")}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-orange hover:bg-orange/90 text-brand-white font-bold rounded-[25px] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>INICIAR VOTAÇÃO (R1)</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleAction("skip-delay")}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2 bg-brand-purple hover:bg-brand-purple/90 text-brand-white font-bold rounded-[25px] cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5 text-orange" />
                  <span>
                    {gameState.roundPhase === "VOTING" ? "REVELAR RESULTADOS" : "AVANÇAR DE MISSÃO"}
                  </span>
                </button>
              </>
            )}

            {/* Simulated voters builder */}
            <div className="pt-2 border-t border-brand-purple/10">
              <p className="text-[10px] text-brand-grey/50 mb-2 font-semibold">TESTE DE CORRENTES IA</p>
              <button
                onClick={handleInjectMockUsers}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-700/80 hover:bg-emerald-700 hover:text-brand-white text-emerald-100 font-bold rounded-[25px] cursor-pointer transition-all"
                title="Insere 6 usuários fictícios e sincroniza os votos na fase atual"
              >
                <Shuffle className="w-3.5 h-3.5 text-emerald-300" />
                <span>Injetar 6 Votantes Fictícios</span>
              </button>
            </div>

            {/* Quick manual jumps */}
            <div className="pt-2">
              <p className="text-[10px] text-brand-grey/50 mb-1.5 font-semibold font-mono uppercase">Ir para Desafio</p>
              <div className="grid grid-cols-3 gap-1">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    onClick={() => handleAction("set-round", { roundIndex: idx, phase: "VOTING" })}
                    disabled={isLoading}
                    className={`text-[10px] py-1 font-semibold rounded cursor-pointer ${
                      gameState.currentRoundIndex === idx
                        ? "bg-slate-700 border border-orange text-brand-white"
                        : "bg-slate-900 hover:bg-slate-800 text-brand-grey/70"
                    }`}
                  >
                    M10{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Danger Zone Controls */}
            <div className="pt-2.5 border-t border-brand-purple/20 space-y-1">
              <p className="text-[9px] text-red-400 font-bold tracking-wider uppercase flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> ZONA PERIGOSA
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => handleAction("reset")}
                  disabled={isLoading}
                  className="flex items-center justify-center gap-1 py-1.5 bg-red-950 hover:bg-red-900 border border-red-800 text-red-200 text-[10px] rounded-[15px] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-red-400" />
                  <span>Reiniciar Tudo</span>
                </button>
                <button
                  onClick={() => handleAction("clean-players")}
                  disabled={isLoading}
                  className="flex items-center justify-center gap-1 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] rounded-[15px] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3 text-zinc-400" />
                  <span>Limpar Users</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
