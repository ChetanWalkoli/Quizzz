'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import ProgressBarASCII from '@/components/terminal/ProgressBarASCII';
import GlowText from '@/components/ui/GlowText';
import { attemptAPI } from '@/lib/api';
import { XP_PER_LEVEL } from '@/lib/constants';

export default function ProfilePage() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      loadHistory();
    }
  }, [isAuthenticated]);

  const loadHistory = async () => {
    try {
      const response = await attemptAPI.getHistory();
      setHistory(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <TerminalWindow title="LOADING...">
          <div className="text-terminal-text-mid text-xs animate-pulse">
            Loading profile...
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
            [ERR] Please login to access profile.
          </div>
          <Link href="/login">
            <TerminalButton variant="primary">LOGIN</TerminalButton>
          </Link>
        </TerminalWindow>
      </div>
    );
  }

  const xpInLevel = user.xp % XP_PER_LEVEL;
  const stats = history?.stats || {};

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Header */}
        <div className="mb-6">
          <GlowText color="green" size="xl" tag="h1" className="font-bold">
            {'>'} USER PROFILE
          </GlowText>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* ═══ User Info ═══ */}
          <TerminalWindow title="USER DATA">
            <div className="space-y-3">
              <div className="text-center mb-4">
                <div className="text-terminal-primary text-glow-strong text-4xl mb-2">
                  {user.username?.charAt(0).toUpperCase()}
                </div>
                <div className="text-terminal-primary text-lg font-bold text-glow">
                  {user.username}
                </div>
                <div className="text-terminal-text-dim text-xs">{user.email}</div>
              </div>

              <div className="border border-terminal-border p-3 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-terminal-text-dim">Level:</span>
                  <span className="text-terminal-primary font-bold">{user.level}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-terminal-text-dim">Total XP:</span>
                  <span className="text-terminal-secondary font-bold">{user.xp.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-terminal-text-dim">Streak:</span>
                  <span className="text-terminal-cyan font-bold">🔥 {user.streak}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-terminal-text-dim">Member Since:</span>
                  <span className="text-terminal-text-mid">
                    {new Date(user.createdAt || Date.now()).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </TerminalWindow>

          {/* ═══ Level Progress ═══ */}
          <TerminalWindow title="LEVEL PROGRESS">
            <div className="space-y-4">
              <ProgressBarASCII
                current={xpInLevel}
                total={XP_PER_LEVEL}
                label={`Level ${user.level} → Level ${user.level + 1}`}
                color="primary"
              />

              <div className="border border-terminal-border p-3">
                <div className="text-terminal-secondary text-xs font-bold mb-2">[STATS]</div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-terminal-text-dim">Total Attempts:</span>
                    <span className="text-terminal-primary">{stats.totalAttempts || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-terminal-text-dim">Completed:</span>
                    <span className="text-terminal-primary">{stats.completedAttempts || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-terminal-text-dim">Avg Accuracy:</span>
                    <span className={`font-bold ${
                      (stats.averageAccuracy || 0) >= 80 ? 'text-terminal-primary' :
                      (stats.averageAccuracy || 0) >= 50 ? 'text-terminal-secondary' :
                      'text-terminal-error'
                    }`}>
                      {stats.averageAccuracy || 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </TerminalWindow>

          {/* ═══ Weak Areas ═══ */}
          <TerminalWindow title="WEAK AREAS" variant="amber" className="md:col-span-2">
            {history?.weakAreas?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {history.weakAreas.map((area, i) => (
                  <div key={i}>
                    <ProgressBarASCII
                      current={area.accuracy}
                      total={100}
                      label={area.topic}
                      color={area.accuracy < 50 ? 'error' : area.accuracy < 75 ? 'amber' : 'primary'}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-terminal-text-dim text-xs">
                No weak areas identified yet. Take more quizzes for analysis.
              </div>
            )}
          </TerminalWindow>
        </div>

        {/* Logout */}
        <div className="mt-6 text-center">
          <TerminalButton onClick={logout} variant="error" size="sm">
            LOGOUT
          </TerminalButton>
        </div>
      </motion.div>
    </div>
  );
}
