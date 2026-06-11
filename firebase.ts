import React, { useState } from "react";
import { Player, GameState, MISSIONS } from "../types";
import { SOLUTIONS } from "./PresenterDashboard";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, ChevronRight, HelpCircle, Flame, User, LogOut, Check } from "lucide-react";

interface VotingInterfaceProps {
  player: Player;
  gameState: GameState;
  onVote: (vote: string) => void;
  onPrepare: (ready: boolean) => void;
  onLeave: () => void;
}

export default function VotingInterface({
  player,
  gameState,
  onVote,
  onPrepare,
  onLeave,
}: VotingInterfaceProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const currentMission = MISSIONS[gameState.currentRoundIndex];
  const optionData = SOLUTIONS[gameState.currentRoundIndex]?.options;
  
  const hasVotedThisRound = player.votes[gameState.currentRoundIndex] !== null;
  const currentVote = player.votes[gameState.currentRoundIndex];

  const currentMissionId = `m${gameState.currentRoundIndex + 1}`;
  const isParticipantOfThisMission = player.participatedMissionId === currentMissionId;

  const handleVoteClick = (voteOption: string) => {
    if (gameState.roundPhase !== "VOTING" || hasVotedThisRound || isSubmitting) return;

    setIsSubmitting(true);
    onVote(voteOption);
    // Tiny delay to make the submission look slick
    setTimeout(() => {
      setIsSubmitting(false);
    }, 400);
  };

  const activePlayers = Object.values(gameState.players).filter((p) => p.active);
  const totalVotesCount = activePlayers.filter((p) => p.votes[gameState.currentRoundIndex] !== null).length;
  const totalActiveCount = activePlayers.length;

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-4 bg-navy font-sans overflow-hidden">
      
      {/* Small background highlights matching brand palette */}
      <div className="absolute top-[-50px] right-[-50px] w-64 h-64 rounded-full bg-brand-purple blur-[100px] opacity-25 pointer-events-none" />
      <div className="absolute bottom-[-50px] left-[-100px] w-64 h-64 rounded-full bg-orange blur-[100px] opacity-20 pointer-events-none" />

      {/* TOP USER STATE BAR */}
      <header className="flex items-center justify-between pb-3 border-b border-brand-purple/20 mb-4 z-10">
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-xl shadow-lg relative border-2"
            style={{ borderColor: player.color, backgroundColor: player.color + "20" }}
          >
            {player.avatar}
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-navy" />
          </div>
          <div>
            <span className="block text-xs text-brand-grey font-mono uppercase tracking-widest leading-none">VOTANDO COMO</span>
            <span className="block font-bold text-sm text-brand-white leading-normal uppercase truncate max-w-[150px]">
              {player.name}
            </span>
          </div>
        </div>

        {/* Exit/Sair out button */}
        <button
          onClick={onLeave}
          title="Sair da votação"
          className="p-2 rounded-full border border-brand-purple/20 bg-[#0A123E] hover:bg-red-950/40 text-brand-grey/80 hover:text-red-400 cursor-pointer transition-all"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* ACTIVE DISPLAY FRAME BASED ON CHALLENGE PHASE */}
      <main className="my-auto py-2 z-10 w-full max-w-md mx-auto space-y-6">
        {gameState.roundPhase === "REGISTRATION" ? (
          /* REGISTRATION STATE - WAITING ON HOST TO HIT START */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center bg-[#0A123E]/75 border border-brand-purple/25 p-6 rounded-[15px] space-y-5"
          >
            <div className="text-4xl animate-bounce">⏱️</div>
            <h3 className="font-display text-2xl text-brand-white leading-none uppercase">Aguardando Início...</h3>
            <p className="text-brand-grey/80 text-xs">
              Bem-vindo ao Hackathon, <span className="text-orange font-bold font-mono">{player.name}</span>! O apresentador iniciará a votação em breve na tela principal. Fique de olho!
            </p>
            <div className="flex justify-center items-center gap-1.5 py-1.5 px-3 bg-navy/60 inline-flex rounded-full text-[10px] font-mono border border-brand-purple/10 text-orange">
              <span className="w-2.5 h-2.5 bg-brand-purple rounded-full animate-ping shrink-0" />
              <span>LOGADO COM SUCESSO</span>
            </div>
          </motion.div>
        ) : gameState.roundPhase === "COMPLETED" ? (
          /* ALL THREE ROUNDS COMPLETED LEADERBOARD STATE */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center bg-[#0A123E]/80 border border-brand-purple/20 p-6 rounded-[15px] space-y-5"
          >
            <div className="text-4xl">🏆</div>
            <h3 className="font-display text-2xl text-brand-white leading-none uppercase">HACKATHON CONCLUÍDO!</h3>
            <p className="text-brand-grey/80 text-xs">
              Sua participação nas 3 rodadas foi fundamental para escolhermos a melhor solução de IA da V360 CS! Veja o fechamento dos campeões no painel projetado.
            </p>
            <div className="p-3 bg-navy/80 border border-brand-purple/10 rounded-[10px] text-[11px] text-brand-grey font-mono text-left space-y-1">
              <span className="font-semibold block text-brand-white mb-2 uppercase">Seu boletim de votações:</span>
              {[0, 1, 2].map((idx) => {
                const vote = player.votes[idx];
                const votedGroupLabel = vote ? SOLUTIONS[idx]?.options[vote as "1" | "2"]?.group : "Sem voto";
                return (
                  <div key={idx} className="flex justify-between border-b border-brand-purple/5 py-1 last:border-0">
                    <span>M0{idx + 1}: {MISSIONS[idx].title.slice(0, 20)}...</span>
                    <span className="font-bold text-orange">{votedGroupLabel}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          /* ACTIVE VOTING GAME SCREEN */
          <div className="space-y-4">
            {/* Top Mission Pill */}
            <div className="text-center">
              <span className="px-3 py-1 rounded-[15px] bg-[#0A123E] border border-brand-purple/30 text-xs font-mono font-bold tracking-wider text-orange uppercase mb-2 inline-block">
                MISSÃO #0{gameState.currentRoundIndex + 1} de 3
              </span>
              <h2 className="font-display text-xl text-brand-white uppercase leading-normal tracking-wide">
                {currentMission.title}
              </h2>
            </div>

            {/* Continuous dynamic countdown indicator */}
            {gameState.roundPhase === "VOTING" && (
              <div className="space-y-1">
                <div className="flex justify-between items-baseline text-[10px] font-mono text-brand-grey/60">
                  <span>TEMPO PARA DECIDIR OU MUDAR:</span>
                  <span className={gameState.timerRemaining <= 5 ? "text-red-500 font-bold" : "text-orange font-bold"}>
                    {gameState.timerRemaining} segundos
                  </span>
                </div>
                <div className="w-full h-2 bg-[#0A123E] rounded-full overflow-hidden border border-brand-purple/15">
                  <div
                    className={`h-full transition-all duration-1000 ease-linear ${
                      gameState.timerRemaining <= 5 ? "bg-red-500" : "bg-gradient-to-r from-orange to-brand-purple"
                    }`}
                    style={{ width: `${(gameState.timerRemaining / 30) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* THE TWO GROUP DEALS VOTING BUTTON TARGETS */}
            <div className="space-y-3">
              <AnimatePresence mode="wait">
                {gameState.roundPhase === "VOTING" ? (
                  isParticipantOfThisMission ? (
                    /* CO-AUTHOR DETECTED during voting - SHOW DESCRIPTIVE WAITING PANEL */
                    <motion.div
                      key="coauthor-blocked"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      className="text-center py-6 px-4 bg-brand-purple/10 border border-orange/40 rounded-[15px] space-y-4"
                    >
                      <div className="flex justify-center text-4xl">
                        🧑‍💻
                      </div>
                      <div>
                        <h4 className="text-sm font-bold uppercase tracking-wider text-brand-white font-mono">
                          Mapeado como Participante
                        </h4>
                        <p className="text-xs text-brand-grey mt-2 leading-relaxed">
                          Como você atuou no desenvolvimento da <span className="font-bold text-orange">{currentMission.title}</span>, seu voto está desabilitado para garantir o fair play da premiação.
                        </p>
                        <p className="text-[11px] text-[#2563EB] mt-3 font-semibold font-mono animate-pulse">
                          Aguardando a conclusão dos votos dos outros participantes...
                        </p>
                      </div>

                      <div className="text-[10px] text-orange font-mono bg-navy px-3 py-1.5 inline-block rounded-full border border-brand-purple/15">
                        {totalVotesCount} DE {totalActiveCount} VOTOS ATIVOS REGISTRADOS
                      </div>
                    </motion.div>
                  ) : !hasVotedThisRound ? (
                    /* PHASE VOTING (USER HAS NOT VOTED YET) - SHOW BIG TAPPABLE OPTIONS ENTRANCE */
                    <motion.div
                      key="voting-options"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      className="space-y-3"
                    >
                      {/* BUTTON GROUP 1 */}
                      <button
                        onClick={() => handleVoteClick("1")}
                        disabled={isSubmitting}
                        id="vote-group-1"
                        className="w-full text-left p-4 rounded-[15px] border border-brand-purple/30 bg-[#0A123E]/70 hover:bg-[#0A123E] hover:border-[#2563EB] focus:outline-none transition-all duration-200 cursor-pointer active:scale-98 block relative group"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <span className="w-8 h-8 rounded-full bg-[#2563EB]/25 border border-[#2563EB] flex items-center justify-center text-lg shrink-0">
                            {optionData?.["1"]?.icon}
                          </span>
                          <div>
                            <span className="block text-[9px] font-bold tracking-widest text-[#2563EB] uppercase font-mono">OPÇÃO 01 — {optionData?.["1"]?.group.toUpperCase()}</span>
                            <span className="block font-bold text-base text-brand-white leading-normal">{optionData?.["1"]?.title}</span>
                          </div>
                        </div>
                        <p className="text-xs text-brand-grey/85 leading-normal font-normal pl-11 group-hover:text-brand-white transition-colors">
                          {optionData?.["1"]?.subtitle}
                        </p>
                      </button>

                      {/* BUTTON GROUP 2 */}
                      <button
                        onClick={() => handleVoteClick("2")}
                        disabled={isSubmitting}
                        id="vote-group-2"
                        className="w-full text-left p-4 rounded-[15px] border border-brand-purple/30 bg-[#0A123E]/70 hover:bg-[#0A123E] hover:border-orange focus:outline-none transition-all duration-200 cursor-pointer active:scale-98 block relative group"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <span className="w-8 h-8 rounded-full bg-orange/20 border border-orange flex items-center justify-center text-lg shrink-0">
                            {optionData?.["2"]?.icon}
                          </span>
                          <div>
                            <span className="block text-[9px] font-bold tracking-widest text-orange uppercase font-mono">OPÇÃO 02 — {optionData?.["2"]?.group.toUpperCase()}</span>
                            <span className="block font-bold text-base text-brand-white leading-normal">{optionData?.["2"]?.title}</span>
                          </div>
                        </div>
                        <p className="text-xs text-brand-grey/85 leading-normal font-normal pl-11 group-hover:text-brand-white transition-colors">
                          {optionData?.["2"]?.subtitle}
                        </p>
                      </button>
                    </motion.div>
                  ) : (
                    /* PLAYER HAS INTERACTED ALREADY AND IS NOW ON HOLD FOR TIMER */
                    <motion.div
                      key="waiting-other-players"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-6 bg-[#0E1B57]/50 border border-[#2563EB]/20 rounded-[15px] space-y-4"
                    >
                      <div className="flex justify-center">
                        <CheckCircle2 className="w-12 h-12 text-[#10B981] animate-pulse" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold uppercase tracking-wider text-brand-white font-mono">
                          Voto Registrado no Grupo {currentVote}!
                        </h4>
                        <p className="text-xs text-brand-grey mt-1 px-4">
                          Você escolheu <span className="font-bold text-orange">{optionData?.[currentVote as "1" | "2"]?.title}</span>. Aguarde os demais participantes finalizarem ou o tempo acabar para o fechamento.
                        </p>
                      </div>

                      <div className="text-[10px] text-orange font-mono bg-navy px-3 py-1 inline-block rounded-full border border-brand-purple/15">
                        {totalVotesCount} DE {totalActiveCount} VOTOS ATIVOS REGISTRADOS
                      </div>
                    </motion.div>
                  )
                ) : (
                  /* TIMER HAS ENCLOSED OR STAMP RESULTS DISPLAY ACTIVE */
                  <motion.div
                    key="results-phase-options-ready"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {/* Visual feedback on winner or user selections */}
                    <div className="bg-[#050B2E] border border-brand-purple/10 rounded-[15px] p-3 text-center text-xs font-mono">
                      {isParticipantOfThisMission ? (
                        <span className="font-bold text-brand-grey">
                          Você atuou nesta missão (Sem voto elegível)
                        </span>
                      ) : (
                        <>
                          <span>Seu voto: </span>
                          <span className="font-bold text-orange">
                            {currentVote ? `Grupo ${currentVote} (${optionData?.[currentVote as "1" | "2"]?.title})` : "Você não votou nesta rodada"}
                          </span>
                        </>
                      )}
                    </div>

                    {/* PREPARADOS ACCELERATOR TRIGGER */}
                    <div className="p-4 bg-[#0A123E] border border-brand-purple/30 rounded-[15px] space-y-4 text-center">
                      <div>
                        <h4 className="text-xs font-bold text-brand-grey uppercase tracking-widest font-mono">Próxima missão?</h4>
                        <p className="text-[11px] text-brand-grey/60 mt-1">Concluímos esta votação! Ative o botão para avançarmos de desafio na tela principal do V360.</p>
                      </div>

                      <button
                        onClick={() => onPrepare(!player.ready)}
                        id="btn-trigger-ready"
                        className={`w-full py-4 rounded-[25px] flex items-center justify-center gap-2 font-bold cursor-pointer transition-all duration-300 text-xs tracking-wider uppercase shadow-lg ${
                          player.ready
                            ? "bg-[#10B981] hover:bg-[#10B981]/80 text-brand-white shadow-emerald-500/20"
                            : "bg-orange hover:bg-orange/90 text-brand-white shadow-orange/20 animate-pulse"
                        }`}
                      >
                        {player.ready ? (
                          <>
                            <Check className="w-4 h-4 text-white stroke-[4px]" />
                            <span>Preparado! ({player.ready ? "Ok" : "Aguardando"})</span>
                          </>
                        ) : (
                          <>
                            <Flame className="w-4 h-4 text-white animate-bounce" />
                            <span>Preparados? (Clique aqui)</span>
                          </>
                        )}
                      </button>

                      <div className="text-[10px] text-brand-grey font-mono flex justify-center gap-4">
                        <span>PRONTOS: <span className="text-emerald-400 font-bold">{activePlayers.filter(p => p.ready).length}</span></span>
                        <span>FALTAM: <span className="text-orange font-bold font-mono">{activePlayers.filter(p => !p.ready).length}</span></span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="w-full text-center pt-3 border-t border-brand-purple/10 text-[9px] text-brand-grey/40 font-mono uppercase z-10">
        V360 CS Tech Experience • Inovação IA • 2026
      </footer>

    </div>
  );
}
