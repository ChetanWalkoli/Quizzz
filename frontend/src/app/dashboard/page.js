'use client';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import TerminalCard from '@/components/ui/TerminalCard';
import ProgressBarASCII from '@/components/terminal/ProgressBarASCII';
import GlowText from '@/components/ui/GlowText';
import { quizAPI, attemptAPI } from '@/lib/api';
import { XP_PER_LEVEL } from '@/lib/constants';
import { audio } from '@/lib/audioManager';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  
  const [myQuizzes, setMyQuizzes] = useState([]);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stealthMode, setStealthMode] = useState(false);
  
  // Interactive Console States
  const [consoleInput, setConsoleInput] = useState('');
  const [consoleLines, setConsoleLines] = useState([
    '[SYS] CODENAME DETECTED: OPERATIVE INITIALIZED',
    '[SYS] TYPE /help FOR LIST OF ACTIVE TERMINAL COMMANDS',
    '-------------------------------------------------------'
  ]);
  const consoleBottomRef = useRef(null);

  // Daily Missions States (Persisted in localStorage)
  const [missions, setMissions] = useState([
    { id: 'm1', title: 'CORE_OVERLOAD', desc: 'Attempt at least 2 quizzes', current: 0, target: 2, xpReward: 100, claimed: false },
    { id: 'm2', title: 'NEURAL_MASTERY', desc: 'Secure >75% accuracy on any quiz', current: 0, target: 1, xpReward: 150, claimed: false },
    { id: 'm3', title: 'DATA_MINER', desc: 'Create 1 custom AI Quiz', current: 0, target: 1, xpReward: 100, claimed: false }
  ]);

  // Selected Category diagnostic detail
  const [selectedDiagnostic, setSelectedDiagnostic] = useState(null);

  // Real-time local XP bonus offset to avoid state mutation issues
  const [xpOffset, setXpOffset] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
      loadMissions();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (consoleBottomRef.current) {
      consoleBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [consoleLines]);

  const loadData = async () => {
    try {
      const [quizzesRes, historyRes] = await Promise.all([
        quizAPI.getMine().catch(() => ({ data: [] })),
        attemptAPI.getHistory().catch(() => ({ data: { attempts: [], weakAreas: [], stats: {} } })),
      ]);
      setMyQuizzes(quizzesRes.data || []);
      setHistory(historyRes.data || { attempts: [], weakAreas: [], stats: {} });
      audio.playSuccess();
      
      // Update missions progress based on fetched history
      updateMissionsProgress(quizzesRes.data || [], historyRes.data || { attempts: [] });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadMissions = () => {
    const saved = localStorage.getItem('qf_daily_missions');
    if (saved) {
      try { setMissions(JSON.parse(saved)); } catch (e) {}
    }
  };

  const saveMissions = (newMissions) => {
    setMissions(newMissions);
    localStorage.setItem('qf_daily_missions', JSON.stringify(newMissions));
  };

  const updateMissionsProgress = (quizzes, historyData) => {
    const today = new Date().toDateString();
    const todayAttempts = (historyData.attempts || []).filter(a => {
      const dateStr = a.completedAt || a.createdAt;
      return dateStr ? new Date(dateStr).toDateString() === today : false;
    });
    const todayCreated = quizzes.filter(q => {
      const dateStr = q.createdAt;
      return dateStr ? new Date(dateStr).toDateString() === today : false;
    });
    const hasHighAccuracy = (historyData.attempts || []).some(a => a.accuracy >= 75);

    const updated = missions.map(m => {
      if (m.claimed) return m;
      let current = m.current;
      if (m.id === 'm1') current = Math.min(todayAttempts.length, m.target);
      if (m.id === 'm2') current = hasHighAccuracy ? 1 : 0;
      if (m.id === 'm3') current = Math.min(todayCreated.length, m.target);
      return { ...m, current };
    });
    saveMissions(updated);
  };

  const handleClaimXP = (id, xpReward) => {
    audio.playSuccess();
    const updated = missions.map(m => m.id === id ? { ...m, claimed: true } : m);
    saveMissions(updated);
    
    // Simulate user XP increment in UI immediately via state offset
    setXpOffset(prev => prev + xpReward);
    
    setConsoleLines(prev => [...prev, `[REWARD] ${xpReward} XP CLAIMED FOR MISSION: ${id.toUpperCase()}`]);
  };

  const handleConsoleSubmit = (e) => {
    e.preventDefault();
    if (!consoleInput.trim()) return;

    audio.playKey();
    const cmd = consoleInput.trim();
    const args = cmd.split(' ');
    const baseCmd = args[0].toLowerCase();
    
    setConsoleLines(prev => [...prev, `> ${cmd}`]);
    setConsoleInput('');

    switch (baseCmd) {
      case '/help':
        setConsoleLines(prev => [
          ...prev,
          'AVAILABLE PROTOCOLS:',
          '  /generate <topic> - Initialize quiz constructor',
          '  /join <code>      - Enter 6-digit access corridor',
          '  /leaderboard      - Access Hall of Fame Rankings',
          '  /stealth          - Toggle UI stealth mode status',
          '  /clear            - Flush console terminal logs',
          '  /logout           - Terminate command session'
        ]);
        break;
      case '/generate':
        if (args[1]) {
          router.push(`/quiz/generate?topic=${encodeURIComponent(args.slice(1).join(' '))}`);
        } else {
          router.push('/quiz/generate');
        }
        break;
      case '/join':
        if (args[1]) {
          router.push(`/quiz/share/${args[1].toUpperCase()}`);
        } else {
          setConsoleLines(prev => [...prev, '[ERR] CORRIDOR CODE REQUIRED. Syntax: /join <CODE>']);
        }
        break;
      case '/leaderboard':
        router.push('/leaderboard');
        break;
      case '/stealth':
        setStealthMode(prev => !prev);
        setConsoleLines(prev => [...prev, `[SYS] STEALTH MODE STATUS: ${!stealthMode ? 'ONLINE' : 'OFFLINE'}`]);
        break;
      case '/clear':
        setConsoleLines(['[SYS] CONSOLE BUFFER FLUSHED']);
        break;
      case '/logout':
        logout();
        break;
      default:
        audio.playFailure();
        setConsoleLines(prev => [...prev, `[ERR] COMMAND NOT RECOGNIZED: "${baseCmd}". Type /help for guidelines.`]);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <TerminalWindow title="LOADING DASHBOARD...">
          <div className="text-terminal-text-mid text-xs animate-pulse">
            [SYS] Accessing neural interface...
            <span className="cursor-blink ml-1">█</span>
          </div>
        </TerminalWindow>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <TerminalWindow title="ACCESS DENIED">
          <div className="text-terminal-error text-xs mb-4">
            [ERR] Neural handshake required. Sign-in credential validated.
          </div>
          <div className="flex gap-3 justify-center">
            <Link href="/login">
              <TerminalButton variant="primary">LOGIN</TerminalButton>
            </Link>
            <Link href="/register">
              <TerminalButton variant="amber">REGISTER</TerminalButton>
            </Link>
          </div>
        </TerminalWindow>
      </div>
    );
  }

  const displayXp = (user?.xp || 0) + xpOffset;
  const displayLevel = Math.floor(displayXp / 500) + 1;
  const xpInCurrentLevel = displayXp % XP_PER_LEVEL;
  const stats = history?.stats || {};

  return (
    <div className={`max-w-7xl mx-auto px-4 py-8 transition-all duration-300 ${stealthMode ? 'opacity-20 blur-[1px]' : ''}`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Banner Section */}
        <div className="flex justify-between items-center mb-8 border-b border-terminal-border pb-4">
          <div>
            <GlowText color="green" size="xl" tag="h1" className="font-bold tracking-widest uppercase text-glow-strong">
              {'>'} COMMAND_CENTER // {user?.username}
            </GlowText>
            <div className="text-terminal-text-dim text-[11px] mt-1 font-mono uppercase">
              Security Clearance: <span className="text-terminal-cyan font-bold">Level {displayLevel >= 10 ? 'A-Class Elite' : 'D-Class Initiate'}</span> // Status: <span className="text-terminal-primary animate-pulse text-glow">Operational</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => {
                audio.playKey();
                setStealthMode(!stealthMode);
              }}
              className={`text-xs px-3 py-1 font-mono border transition-all ${
                stealthMode 
                  ? 'bg-terminal-error/20 border-terminal-error text-terminal-error border-glow-error' 
                  : 'border-terminal-border text-terminal-text-dim hover:text-terminal-primary hover:border-terminal-primary hover:border-glow'
              }`}
            >
              [STEALTH: {stealthMode ? 'ON' : 'OFF'}]
            </button>
          </div>
        </div>

        {/* ═══ Stats Dashboard Overview ═══ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'RANK PRESTIGE', value: user?.prestigeTier || 'Initiate', color: 'text-terminal-secondary', glow: 'text-glow-amber', border: 'border-terminal-secondary/30' },
            { label: 'OPERATIVE LEVEL', value: `LVL ${displayLevel}`, color: 'text-terminal-primary', glow: 'text-glow', border: 'border-terminal-primary/30' },
            { label: 'MISSION STREAK', value: `🔥 ${user?.streak || 0} DAYS`, color: 'text-terminal-cyan', glow: 'text-glow-cyan', border: 'border-terminal-cyan/30' },
            { label: 'ACCURACY EVAL', value: `${stats.averageAccuracy || 0}%`, color: 'text-terminal-primary', glow: 'text-glow', border: 'border-terminal-primary/30' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className={`border ${stat.border} bg-terminal-bg-panel p-4 hover:bg-terminal-primary/5 transition-all duration-300 relative group overflow-hidden`}>
                {/* Micro corner accent */}
                <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-terminal-border group-hover:border-terminal-primary" />
                <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-terminal-border group-hover:border-terminal-primary" />
                
                <div className={`${stat.color} ${stat.glow} text-xl font-bold uppercase tracking-wider`}>
                  {stat.value}
                </div>
                <div className="text-terminal-text-dim text-[10px] tracking-widest mt-1 uppercase font-mono">{stat.label}</div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT PANEL: User Profile & Diagnostics */}
          <div className="space-y-6 lg:col-span-2">
            
            {/* Holographic Diagnostic & Level Bar */}
            <TerminalWindow title="NEURAL CONNECTIONS & XP MATRIX">
              <div className="space-y-3 p-1">
                <ProgressBarASCII
                  current={xpInCurrentLevel}
                  total={XP_PER_LEVEL}
                  label={`Level ${displayLevel} → Level ${displayLevel + 1}`}
                  color="primary"
                />
                <div className="flex justify-between items-center text-terminal-text-dim text-xs font-mono">
                  <span>SYSTEM PROGRESS: {Math.round((xpInCurrentLevel / XP_PER_LEVEL) * 100)}%</span>
                  <span>{XP_PER_LEVEL - xpInCurrentLevel} XP REQUIRED TO SYNC LEVEL UP</span>
                </div>
              </div>
            </TerminalWindow>

            {/* Interactive Diagnostics / Performance by Topic */}
            <TerminalWindow title="PERFORMANCE EVALUATION // TELEMETRY DIRECTIVES">
              {history?.weakAreas?.length > 0 ? (
                <div className="space-y-4">
                  <div className="text-terminal-text-mid text-xs mb-2 font-mono">
                    [INFO] Click a parameter card to display specific decryption diagnostic recommendations:
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {history.weakAreas.slice(0, 6).map((area, i) => (
                      <div 
                        key={i}
                        onClick={() => {
                          audio.playKey();
                          setSelectedDiagnostic(area);
                        }}
                        className={`cursor-pointer p-4 border transition-all duration-300 relative group overflow-hidden ${
                          selectedDiagnostic?.topic === area.topic 
                            ? 'bg-terminal-primary/10 border-terminal-primary border-glow' 
                            : 'border-terminal-border hover:border-terminal-primary bg-terminal-bg-panel'
                        }`}
                      >
                        <div className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-terminal-border group-hover:border-terminal-primary" />
                        <ProgressBarASCII
                          current={area.accuracy}
                          total={100}
                          label={area.topic}
                          color={area.accuracy < 50 ? 'error' : area.accuracy < 75 ? 'amber' : 'primary'}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Diagnostic Details Popup */}
                  <AnimatePresence mode="wait">
                    {selectedDiagnostic && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -5 }}
                        className="border border-terminal-secondary/50 bg-terminal-secondary/5 p-4 text-xs text-terminal-secondary font-mono relative"
                      >
                        <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-terminal-secondary" />
                        <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-terminal-secondary" />
                        
                        <div className="font-bold uppercase mb-1 flex items-center gap-2">
                          <span className="animate-pulse">▶</span> [DIAGNOSTIC REPORT] {selectedDiagnostic.topic}
                        </div>
                        <div className="mt-2 leading-relaxed">
                          Current efficiency index verified at <span className="font-bold underline">{selectedDiagnostic.accuracy}%</span>. 
                          {selectedDiagnostic.accuracy < 60 ? (
                            <span className="block mt-2 text-terminal-error">
                              [CRITICAL THREAD DETECTED] Subject exhibits weak syntactic memory in this category. Generate a custom {selectedDiagnostic.topic} quiz on EASY difficulty with 10 questions to recalibrate synapses.
                            </span>
                          ) : (
                            <span className="block mt-2 text-terminal-primary text-glow">
                              [SYS STATUS: STABLE] Subject demonstrates standard competency. Recommended deployment: Initiate a HARD difficulty matrix with 15 questions to expand intelligence limits.
                            </span>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="text-terminal-text-dim text-xs py-8 text-center font-mono">
                  No telemetry metrics compiled. Execute attempts to calibrate diagnostics.
                </div>
              )}
            </TerminalWindow>

            {/* Dynamic Console Module */}
            <TerminalWindow title="ACTIVE DEPLOYMENT INTERACTIVE CONSOLE">
              <div className="flex flex-col h-64 p-1">
                <div className="flex-1 overflow-y-auto font-mono text-[11px] space-y-1 mb-3 bg-black/60 p-3 border border-terminal-border text-terminal-primary scrollbar-thin">
                  {consoleLines.map((line, idx) => (
                    <div key={idx} className={
                      line.startsWith('>') ? 'text-terminal-secondary font-bold' : 
                      line.startsWith('[ERR]') ? 'text-terminal-error text-glow-error' : 
                      line.startsWith('[REWARD]') ? 'text-terminal-cyan text-glow-cyan' : ''
                    }>
                      {line}
                    </div>
                  ))}
                  <div ref={consoleBottomRef} />
                </div>
                <form onSubmit={handleConsoleSubmit} className="flex gap-2">
                  <span className="text-terminal-primary font-mono text-sm self-center animate-pulse">&gt;</span>
                  <input 
                    type="text"
                    value={consoleInput}
                    onChange={(e) => {
                      audio.playKey();
                      setConsoleInput(e.target.value);
                    }}
                    placeholder="ENTER DIRECTIVE (e.g. /help, /stealth, /leaderboard)"
                    className="flex-1 bg-black/80 border border-terminal-border text-terminal-primary text-xs p-2 font-mono outline-none focus:border-terminal-primary focus:border-glow transition-all"
                  />
                  <TerminalButton type="submit" variant="primary" size="sm">
                    EXECUTE
                  </TerminalButton>
                </form>
              </div>
            </TerminalWindow>
          </div>

          {/* RIGHT PANEL: Daily Missions, Quick Actions, History */}
          <div className="space-y-6">
            
            {/* Daily Hack Missions */}
            <TerminalWindow title="DAILY OBJECTIVES // OBJECTIVE MATRIX" variant="amber">
              <div className="space-y-4">
                {missions.map((mission) => {
                  const isCompleted = mission.current >= mission.target;
                  return (
                    <div 
                      key={mission.id}
                      className={`border p-4 flex flex-col justify-between transition-all duration-300 relative group overflow-hidden ${
                        mission.claimed 
                          ? 'border-terminal-border bg-terminal-dim/5 opacity-40' 
                          : isCompleted 
                            ? 'border-terminal-secondary bg-terminal-secondary/5 border-glow-amber' 
                            : 'border-terminal-border bg-terminal-bg-panel hover:border-terminal-secondary/50'
                      }`}
                    >
                      {/* Interactive borders */}
                      <div className="absolute top-0 right-0 w-1.5 h-1.5 border-t border-r border-terminal-border group-hover:border-terminal-secondary" />
                      
                      <div>
                        <div className="flex justify-between items-center font-mono">
                          <span className={`text-xs font-bold tracking-wider ${isCompleted ? 'text-terminal-secondary text-glow-amber animate-pulse' : 'text-terminal-text-mid'}`}>
                            {mission.title}
                          </span>
                          <span className="text-[10px] text-terminal-cyan font-bold">+{mission.xpReward} XP</span>
                        </div>
                        <div className="text-terminal-text-dim text-[10px] mt-1 font-mono">{mission.desc}</div>
                      </div>
                      
                      <div className="mt-4 flex items-center justify-between gap-4">
                        <div className="flex-1 bg-black/60 h-1.5 border border-terminal-border">
                          <div 
                            className="bg-terminal-secondary h-full transition-all duration-500"
                            style={{ width: `${(mission.current / mission.target) * 100}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-mono text-terminal-text-mid">
                          {mission.current}/{mission.target}
                        </span>
                      </div>

                      {isCompleted && !mission.claimed && (
                        <button
                          onClick={() => handleClaimXP(mission.id, mission.xpReward)}
                          className="mt-3 w-full text-[10px] font-mono py-1.5 uppercase bg-terminal-secondary text-black font-bold hover:bg-terminal-secondary/80 transition-colors border border-terminal-secondary border-glow-amber"
                        >
                          CLAIM XP BONUS
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </TerminalWindow>

            {/* Quick Link Directories */}
            <TerminalWindow title="DECRYPT DIRECTORIES">
              <div className="grid grid-cols-2 gap-2 p-1">
                <Link href="/quiz/generate">
                  <TerminalButton variant="primary" className="w-full text-xs font-mono font-bold" size="sm">
                    AI QUIZ CREATOR
                  </TerminalButton>
                </Link>
                <Link href="/leaderboard">
                  <TerminalButton variant="amber" className="w-full text-xs font-mono font-bold" size="sm">
                    HALL OF FAME
                  </TerminalButton>
                </Link>
              </div>
            </TerminalWindow>

            {/* Recent Mission Attempts */}
            <TerminalWindow title="RECENT ATTEMPTS LOG" maxHeight="300px" variant="secondary">
              {history?.attempts?.length > 0 ? (
                <div className="space-y-2">
                  {history.attempts.slice(0, 5).map((attempt, i) => (
                    <div 
                      key={attempt._id || i} 
                      className="border border-terminal-border p-3 bg-terminal-bg-panel hover:border-terminal-primary hover:bg-terminal-primary/5 transition-all duration-300 flex items-center justify-between group"
                    >
                      <div className="truncate pr-2">
                        <div className="text-terminal-primary text-[11px] font-bold truncate group-hover:text-glow">
                          {attempt.quiz?.title || 'CORRUPTED FILE'}
                        </div>
                        <div className="text-terminal-text-dim text-[9px] uppercase mt-1 font-mono">
                          {attempt.quiz?.topic || 'Unknown'}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-xs font-bold font-mono ${
                          attempt.accuracy >= 80 ? 'text-terminal-primary text-glow' :
                          attempt.accuracy >= 50 ? 'text-terminal-secondary text-glow-amber' :
                          'text-terminal-error text-glow-error'
                        }`}>
                          {attempt.accuracy}%
                        </div>
                        <div className="text-terminal-text-dim text-[9px] font-mono mt-0.5">
                          {attempt.score}/{attempt.totalQuestions} ANS
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-terminal-text-dim text-xs py-6 text-center font-mono">
                  Mission records empty. Initiate quiz sequence.
                </div>
              )}
            </TerminalWindow>
          </div>
        </div>

        {/* ═══ My Created Quizzes ═══ */}
        <div className="mt-8">
          <TerminalWindow title="CREATOR ARTIFACTS // DEPLOYED QUIZZES" maxHeight="300px">
            {myQuizzes.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myQuizzes.map((quiz) => (
                  <Link key={quiz._id} href={`/quiz/${quiz._id}`}>
                    <TerminalCard hoverable>
                      <div className="flex justify-between items-center group">
                        <div className="truncate pr-4">
                          <div className="text-terminal-primary text-xs font-bold truncate group-hover:text-glow">{quiz.title}</div>
                          <div className="text-terminal-text-dim text-[9px] mt-1.5 uppercase font-mono">
                            DIFFICULTY: {quiz.difficulty} // DEPLOYMENTS: {quiz.totalAttempts || 0}
                          </div>
                        </div>
                        <div className="text-terminal-primary text-xs shrink-0 font-bold font-mono group-hover:text-glow">[RUN]</div>
                      </div>
                    </TerminalCard>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-terminal-text-dim text-xs py-8 text-center font-mono">
                Artifacts list unpopulated. Deployed quiz schemas will register here.
              </div>
            )}
          </TerminalWindow>
        </div>
      </motion.div>
    </div>
  );
}
