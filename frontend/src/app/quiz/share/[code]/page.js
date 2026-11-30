'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { quizAPI } from '@/lib/api';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import GlowText from '@/components/ui/GlowText';
import TerminalButton from '@/components/ui/TerminalButton';

export default function ShareCodePage({ params }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quiz, setQuiz] = useState(null);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const res = await quizAPI.getByShareCode(params.code);
        setQuiz(res.data);
      } catch (err) {
        setError(err.message || 'Invalid share code or quiz not found.');
      } finally {
        setLoading(false);
      }
    };
    fetchQuiz();
  }, [params.code]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="text-terminal-primary text-xs animate-pulse">
          {'>'} LOCATING QUIZ TRANSMISSION...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <TerminalWindow title="ERROR // INVALID CODE" borderColor="border-terminal-error">
          <div className="text-terminal-error text-glow-error mb-4">
            [FATAL] {error}
          </div>
          <TerminalButton onClick={() => router.push('/dashboard')} variant="secondary">
            RETURN TO DASHBOARD
          </TerminalButton>
        </TerminalWindow>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <GlowText color="green" size="xl" tag="h1" className="font-bold mb-6">
          {'>'} INCOMING TRANSMISSION
        </GlowText>

        <TerminalWindow title="QUIZ INTEL">
          <div className="space-y-4">
            <div>
              <div className="text-terminal-text-dim text-xs">TITLE:</div>
              <div className="text-terminal-primary text-lg">{quiz.title}</div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-terminal-text-dim text-xs">TOPIC:</div>
                <div className="text-terminal-secondary">{quiz.topic}</div>
              </div>
              <div>
                <div className="text-terminal-text-dim text-xs">DIFFICULTY:</div>
                <div className={`
                  ${quiz.difficulty === 'hard' ? 'text-terminal-error' : 
                    quiz.difficulty === 'medium' ? 'text-terminal-secondary' : 
                    'text-terminal-primary'}
                `}>
                  {quiz.difficulty.toUpperCase()}
                </div>
              </div>
              <div>
                <div className="text-terminal-text-dim text-xs">QUESTIONS:</div>
                <div className="text-terminal-cyan">{quiz.questionCount}</div>
              </div>
              <div>
                <div className="text-terminal-text-dim text-xs">TIME LIMIT:</div>
                <div className="text-terminal-text-mid">{quiz.timePerQuestion}s / q</div>
              </div>
            </div>

            <div className="pt-6">
              <TerminalButton 
                onClick={() => router.push(`/quiz/${quiz.id || quiz._id}`)} 
                variant="primary" 
                size="lg" 
                className="w-full"
              >
                JOIN MISSION
              </TerminalButton>
            </div>
          </div>
        </TerminalWindow>
      </motion.div>
    </div>
  );
}
