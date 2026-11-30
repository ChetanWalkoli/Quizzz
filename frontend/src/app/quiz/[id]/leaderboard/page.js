'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import GlowText from '@/components/ui/GlowText';
import TerminalButton from '@/components/ui/TerminalButton';
import { leaderboardAPI, quizAPI } from '@/lib/api';

export default function QuizLeaderboardPage() {
  const params = useParams();
  const router = useRouter();
  const [leaderboard, setLeaderboard] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [params.id]);

  const loadData = async () => {
    try {
      const [quizRes, lbRes] = await Promise.all([
        quizAPI.getById(params.id),
        leaderboardAPI.getByQuiz(params.id).catch(() => ({ data: [] }))
      ]);
      setQuiz(quizRes.data);
      setLeaderboard(lbRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load leaderboard data.');
    } finally {
      setLoading(false);
    }
  };

  const getRankDisplay = (rank) => {
    switch (rank) {
      case 1: return { label: '[ ★ ]', color: 'text-terminal-secondary text-glow-amber' };
      case 2: return { label: '[ ◆ ]', color: 'text-terminal-text-mid' };
      case 3: return { label: '[ ● ]', color: 'text-terminal-secondary/70' };
      default: return { label: `[${String(rank).padStart(2, '0')}]`, color: 'text-terminal-text-dim' };
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <TerminalWindow title="LOADING RANKINGS...">
          <div className="text-terminal-text-mid text-xs animate-pulse">
            [SYS] Compiling operative scores...
            <span className="cursor-blink ml-1">█</span>
          </div>
        </TerminalWindow>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <TerminalWindow title="ERROR // DATA CORRUPT" borderColor="border-terminal-error">
          <div className="text-terminal-error text-glow-error mb-4">
            [FATAL] {error}
          </div>
          <TerminalButton onClick={() => router.push('/dashboard')} variant="secondary">
            RETURN TO BASE
          </TerminalButton>
        </TerminalWindow>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-6">
          <GlowText color="cyan" size="xl" tag="h1" className="font-bold mb-2">
            {'>'} MISSION LEADERBOARD
          </GlowText>
          <div className="text-terminal-text-dim text-xs">
            ═══ Top operatives for: <span className="text-terminal-primary">{quiz?.title}</span> ═══
          </div>
        </div>

        <TerminalWindow title={`RANKINGS // ${quiz?.shareCode || 'MISSION'}`}>
          {leaderboard.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-terminal-text-dim mb-4">No operatives have completed this mission yet.</div>
              <TerminalButton onClick={() => router.push(`/quiz/share/${quiz?.shareCode}`)} variant="amber">
                INVITE OPERATIVES
              </TerminalButton>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-4 border-b border-terminal-border pb-2 mb-2 text-terminal-text-dim text-xs font-bold">
                <span className="w-12">RANK</span>
                <span className="flex-1">OPERATIVE</span>
                <span className="w-20 text-right">SCORE</span>
                <span className="w-20 text-right">ACCURACY</span>
                <span className="w-20 text-right">XP EARNED</span>
              </div>

              <div className="space-y-1">
                {leaderboard.map((entry, i) => {
                  const rankDisplay = getRankDisplay(entry.rank);
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className={`
                        flex items-center gap-4 py-2 px-1 text-xs
                        ${entry.rank <= 3 ? 'border border-terminal-border bg-terminal-bg-panel' : ''}
                        hover:bg-terminal-primary/5 transition-colors
                      `}
                    >
                      <span className={`w-12 font-bold ${rankDisplay.color}`}>
                        {rankDisplay.label}
                      </span>
                      <span className={`flex-1 ${
                        entry.rank === 1 ? 'text-terminal-secondary text-glow-amber font-bold' :
                        entry.rank <= 3 ? 'text-terminal-primary text-glow' :
                        'text-terminal-text-mid'
                      }`}>
                        {entry.username}
                      </span>
                      <span className="w-20 text-right text-terminal-primary">
                        {entry.score}
                      </span>
                      <span className="w-20 text-right text-terminal-cyan">
                        {entry.accuracy}%
                      </span>
                      <span className="w-20 text-right text-terminal-secondary">
                        +{entry.xpEarned} XP
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </TerminalWindow>
        
        <div className="mt-6 flex justify-center gap-4">
          <TerminalButton onClick={() => router.push('/dashboard')} variant="ghost">
            [ DASHBOARD ]
          </TerminalButton>
          {quiz?.shareCode && (
            <TerminalButton 
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/quiz/share/${quiz.shareCode}`);
                alert('Join link copied to clipboard!');
              }} 
              variant="secondary"
            >
              [ COPY SHARE LINK ]
            </TerminalButton>
          )}
        </div>
      </motion.div>
    </div>
  );
}
