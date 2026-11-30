'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import GlowText from '@/components/ui/GlowText';
import { leaderboardAPI } from '@/lib/api';
import { audio } from '@/lib/audioManager';

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [currentUserRank, setCurrentUserRank] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Query parameters
  const [selectedTier, setSelectedTier] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Expanded user dossier ID
  const [expandedUser, setExpandedUser] = useState(null);

  useEffect(() => {
    loadLeaderboard();
  }, [selectedTier, searchQuery]);

  const loadLeaderboard = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedTier !== 'all') params.tier = selectedTier;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const response = await leaderboardAPI.getGlobal(params);
      setLeaderboard(response.data || []);
      setCurrentUserRank(response.currentUserRank || null);
      audio.playSuccess();
    } catch (err) {
      console.error(err);
      // Fallback static demo data if backend fails
      setLeaderboard([
        { rank: 1, username: 'n3ur0h4ck', xp: 15420, level: 31, streak: 42, prestigeTier: 'Legendary Elite', favoriteTopic: 'JavaScript', badges: ['CORE_HACKER', 'STREAK_MASTER'], createdAt: '2026-01-01' },
        { rank: 2, username: 'qu4ntum_m1nd', xp: 13850, level: 28, streak: 38, prestigeTier: 'Legendary Elite', favoriteTopic: 'Python', badges: ['CORE_HACKER'], createdAt: '2026-02-15' },
        { rank: 3, username: 'c0d3_wr4ith', xp: 12100, level: 25, streak: 29, prestigeTier: 'Legendary Elite', favoriteTopic: 'C++', badges: ['SPEED_RUNNER'], createdAt: '2026-03-10' },
        { rank: 4, username: 'syn4ps3', xp: 10900, level: 22, streak: 25, prestigeTier: 'Legendary Elite', favoriteTopic: 'Rust', badges: [], createdAt: '2026-04-05' },
        { rank: 5, username: 'b1t_fl1p', xp: 9800, level: 20, streak: 21, prestigeTier: 'Neuro-Hacker', favoriteTopic: 'SQL', badges: [], createdAt: '2026-04-20' },
        { rank: 6, username: 'z3r0_d4y', xp: 8500, level: 17, streak: 18, prestigeTier: 'Neuro-Hacker', favoriteTopic: 'Networks', badges: [], createdAt: '2026-05-02' },
        { rank: 7, username: 'nul1_ptr', xp: 7200, level: 15, streak: 15, prestigeTier: 'Neuro-Hacker', favoriteTopic: 'Go', badges: [], createdAt: '2026-05-15' },
        { rank: 8, username: 'm3m_l34k', xp: 6100, level: 13, streak: 12, prestigeTier: 'Neuro-Hacker', favoriteTopic: 'Security', badges: [], createdAt: '2026-05-30' },
        { rank: 9, username: 'r00t_usr', xp: 5400, level: 11, streak: 10, prestigeTier: 'Neuro-Hacker', favoriteTopic: 'Bash', badges: [], createdAt: '2026-06-11' },
        { rank: 10, username: 'p1x3l_ph4nt0m', xp: 4800, level: 10, streak: 8, prestigeTier: 'Core Operative', favoriteTopic: 'HTML/CSS', badges: [], createdAt: '2026-06-25' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getRankDisplay = (rank) => {
    switch (rank) {
      case 1: return { label: '[★01]', color: 'text-terminal-secondary text-glow-amber' };
      case 2: return { label: '[◆02]', color: 'text-terminal-text-mid' };
      case 3: return { label: '[●03]', color: 'text-terminal-secondary/70' };
      default: return { label: `[${String(rank).padStart(2, '0')}]`, color: 'text-terminal-text-dim' };
    }
  };

  const getTierColor = (tier) => {
    switch (tier) {
      case 'Legendary Elite': return 'text-terminal-secondary text-glow-amber';
      case 'Neuro-Hacker': return 'text-terminal-cyan text-glow-cyan';
      case 'Core Operative': return 'text-terminal-primary';
      default: return 'text-terminal-text-dim';
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center border-b border-terminal-border pb-4 gap-4">
          <div>
            <GlowText color="amber" size="xl" tag="h1" className="font-bold tracking-widest text-glow-amber">
              {'>'} OPERATIVES_DATABASE // HALL OF FAME
            </GlowText>
            <div className="text-terminal-text-dim text-[11px] font-mono mt-1 uppercase">
              RANKINGS CLASSIFIED BY GLOBAL XP INDEX // SHUFFLING WEEKLY TOURNAMENT VALUES
            </div>
          </div>
          <div className="text-terminal-secondary text-xs font-mono border border-terminal-secondary/30 p-2 bg-terminal-secondary/5 animate-pulse">
            DATABASE REFRESH CYCLE ACTIVE
          </div>
        </div>

        {/* Filters and Search controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {/* Search bar */}
          <div className="md:col-span-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                audio.playKey();
                setSearchQuery(e.target.value);
              }}
              placeholder="SEARCH USER SYMBOL..."
              className="w-full bg-terminal-bg border border-terminal-border text-terminal-primary text-xs p-3 font-mono outline-none focus:border-terminal-primary transition-all uppercase"
            />
          </div>
          
          {/* Prestige Tier Filter Selector */}
          <div className="md:col-span-2 flex flex-wrap gap-1.5 justify-start md:justify-end">
            {[
              { id: 'all', label: '[ALL]' },
              { id: 'legendary', label: '[LEGENDARY]' },
              { id: 'neuro-hacker', label: '[NEURO-HACKERS]' },
              { id: 'core', label: '[CORE]' },
              { id: 'initiate', label: '[INITIATES]' }
            ].map((tier) => (
              <button
                key={tier.id}
                onClick={() => {
                  audio.playKey();
                  setSelectedTier(tier.id);
                }}
                className={`text-xs px-3 py-2 font-mono transition-all border ${
                  selectedTier === tier.id
                    ? 'bg-terminal-secondary border-terminal-secondary text-black font-bold'
                    : 'border-terminal-border text-terminal-text-dim hover:text-terminal-secondary hover:border-terminal-secondary'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
        </div>

        <TerminalWindow title="OPERATIVES DIRECTORY // LEVEL TIERS AND METRICS">
          {loading ? (
            <div className="text-terminal-text-mid text-xs py-8 animate-pulse font-mono">
              [SYS] Reading data cores...
              <span className="cursor-blink ml-1">█</span>
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="text-terminal-text-dim text-xs py-12 text-center font-mono">
              No matching records discovered in directories.
            </div>
          ) : (
            <div>
              {/* Header */}
              <div className="hidden md:flex items-center gap-4 border-b border-terminal-border pb-3 mb-2 text-terminal-text-dim text-[10px] tracking-wider font-mono font-bold uppercase">
                <span className="w-16">RANK</span>
                <span className="flex-1">CODENAME</span>
                <span className="w-40 text-center">PRESTIGE TIER</span>
                <span className="w-20 text-right">LEVEL</span>
                <span className="w-24 text-right">XP INDEX</span>
                <span className="w-24 text-right">STREAK</span>
              </div>

              {/* Rows list */}
              <div className="space-y-1">
                {leaderboard.map((entry, i) => {
                  const rankDisplay = getRankDisplay(entry.rank);
                  const isExpanded = expandedUser === entry.username;
                  
                  return (
                    <div 
                      key={entry.username} 
                      className="border border-terminal-border bg-terminal-bg-panel hover:bg-terminal-primary/5 transition-all duration-300 overflow-hidden"
                    >
                      {/* Grid Display Row */}
                      <div 
                        onClick={() => {
                          audio.playKey();
                          setExpandedUser(isExpanded ? null : entry.username);
                        }}
                        className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 py-3 px-3 cursor-pointer select-none text-xs"
                      >
                        <div className="flex items-center justify-between md:contents">
                          <span className={`font-bold font-mono ${rankDisplay.color} md:w-16 shrink-0`}>
                            {rankDisplay.label}
                          </span>
                          <span className={`font-bold font-mono text-[13px] md:flex-1 truncate ${
                            entry.rank === 1 ? 'text-terminal-secondary text-glow-amber' :
                            entry.rank <= 3 ? 'text-terminal-primary text-glow' :
                            'text-terminal-text-mid'
                          }`}>
                            {entry.username}
                          </span>
                          <span className={`md:w-40 text-left md:text-center text-[10px] font-mono tracking-wider font-bold ${getTierColor(entry.prestigeTier)}`}>
                            {entry.prestigeTier?.toUpperCase() || 'INITIATE'}
                          </span>
                          <span className="md:w-20 text-left md:text-right text-terminal-cyan font-mono font-bold">
                            LVL {entry.level}
                          </span>
                          <span className="md:w-24 text-left md:text-right text-terminal-primary font-mono font-bold">
                            {entry.xp.toLocaleString()} XP
                          </span>
                          <span className="md:w-24 text-left md:text-right text-terminal-secondary font-mono font-bold">
                            🔥 {entry.streak}
                          </span>
                        </div>
                      </div>

                      {/* Expanded dossier detail */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="border-t border-terminal-border/50 bg-black/40 p-4 font-mono text-xs text-terminal-text-mid"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="space-y-1">
                                <div className="text-[10px] text-terminal-text-dim uppercase">OPERATIVE REGISTRATION:</div>
                                <div className="text-terminal-primary">
                                  {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : 'N/A'}
                                </div>
                              </div>
                              <div className="space-y-1">
                                <div className="text-[10px] text-terminal-text-dim uppercase">FAVORITE DIAGNOSTIC PARAMETER:</div>
                                <div className="text-terminal-cyan uppercase">{entry.favoriteTopic || 'None Detected'}</div>
                              </div>
                              <div className="space-y-1">
                                <div className="text-[10px] text-terminal-text-dim uppercase">SECURITY SYSTEM BADGES:</div>
                                <div className="flex flex-wrap gap-1.5 mt-1">
                                  {entry.badges?.length > 0 ? (
                                    entry.badges.map((badge, idx) => (
                                      <span 
                                        key={idx} 
                                        className="text-[9px] px-1.5 py-0.5 border border-terminal-secondary text-terminal-secondary bg-terminal-secondary/5 font-bold uppercase"
                                        title={badge.replace('_', ' ')}
                                      >
                                        {badge}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[10px] text-terminal-text-dim uppercase">NO RECOGNIZED BADGES</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Footer status */}
              <div className="border-t border-terminal-border mt-4 pt-3 text-terminal-text-dim text-[10px] font-mono text-center uppercase tracking-widest">
                TELEMETRY SCAN MATCHED: {leaderboard.length} OPERATIVE REGISTRIES DECRYPTED
              </div>
            </div>
          )}
        </TerminalWindow>
      </motion.div>

      {/* Sticky relative position dashboard drawer */}
      <AnimatePresence>
        {currentUserRank && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="fixed bottom-0 left-0 right-0 border-t border-terminal-secondary bg-black/90 p-4 z-40 text-xs font-mono text-terminal-secondary flex justify-between items-center max-w-6xl mx-auto border-glow-amber"
          >
            <div className="flex items-center gap-2">
              <span className="animate-pulse">▶</span>
              <span>CODENAME RANK STATUS:</span>
              <span className="font-bold text-white bg-terminal-secondary/20 px-2 py-0.5 border border-terminal-secondary ml-1">
                RANK #{currentUserRank.rank}
              </span>
            </div>
            
            <div className="text-right">
              {currentUserRank.rank === 1 ? (
                <span className="text-terminal-primary text-glow font-bold uppercase animate-pulse">
                  [SECURITY APEX PRESTIGE LEVEL: SECURED]
                </span>
              ) : (
                <span>
                  NEXT THREAD FORWARD TARGET: <span className="text-white font-bold">{currentUserRank.nextOperative}</span> 
                  {` (+${currentUserRank.xpToNext} XP TO DECRYPT & OVERTAKE)`}
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
