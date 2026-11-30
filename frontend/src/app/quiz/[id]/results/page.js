'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import ProgressBarASCII from '@/components/terminal/ProgressBarASCII';
import GlowText from '@/components/ui/GlowText';
import { attemptAPI } from '@/lib/api';

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadResults();
  }, [params.id]);

  const loadResults = async () => {
    try {
      // In a real scenario, we'd fetch by attempt ID; for now using quiz ID
      // This page shows post-quiz analytics
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <TerminalWindow title="LOADING RESULTS...">
          <div className="text-terminal-text-mid text-xs animate-pulse">
            [SYS] Compiling results data...
            <span className="cursor-blink ml-1">█</span>
          </div>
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
          <GlowText color="green" size="xl" tag="h1" className="font-bold">
            {'>'} RESULTS ANALYSIS
          </GlowText>
        </div>

        <TerminalWindow title="POST-MISSION REPORT">
          <div className="text-center space-y-6">
            <div className="text-terminal-text-dim text-xs">
              Results for quiz {params.id} have been recorded.
            </div>
            <div className="text-terminal-primary text-sm">
              Visit your dashboard for full analytics.
            </div>
            <div className="flex gap-3 justify-center">
              <TerminalButton onClick={() => router.push('/dashboard')} variant="primary">
                DASHBOARD
              </TerminalButton>
              <TerminalButton onClick={() => router.push('/quiz/generate')} variant="amber">
                NEW QUIZ
              </TerminalButton>
              <TerminalButton onClick={() => router.push(`/quiz/${params.id}/leaderboard`)} variant="ghost">
                MISSION LEADERBOARD
              </TerminalButton>
            </div>
          </div>
        </TerminalWindow>
      </motion.div>
    </div>
  );
}
