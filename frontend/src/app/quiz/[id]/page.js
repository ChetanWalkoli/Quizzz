'use client';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import QuizCard from '@/components/quiz/QuizCard';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import ProgressBarASCII from '@/components/terminal/ProgressBarASCII';
import GlowText from '@/components/ui/GlowText';
import { quizAPI, attemptAPI } from '@/lib/api';

export default function QuizPlayPage() {
  const params = useParams();
  const router = useRouter();
  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quizStarted, setQuizStarted] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [currentResult, setCurrentResult] = useState(null);
  const [isComplete, setIsComplete] = useState(false);
  const [finalResults, setFinalResults] = useState(null);

  // Load quiz
  useEffect(() => {
    const loadQuiz = async () => {
      try {
        const response = await quizAPI.getById(params.id);
        setQuiz(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadQuiz();
  }, [params.id]);

  // Start attempt
  const handleStart = async () => {
    try {
      const response = await attemptAPI.start(params.id);
      setAttempt(response.data);
      setQuizStarted(true);
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle answer
  const handleAnswer = async (selected, timeTaken) => {
    if (!attempt) return;

    try {
      const response = await attemptAPI.submitAnswer(attempt.attemptId, {
        questionIndex: currentQuestion,
        selected,
        timeTaken,
      });

      const result = response.data;
      setCurrentResult(result);
      setShowExplanation(true);

      setAnswers(prev => [...prev, {
        questionIndex: currentQuestion,
        selected,
        correct: result.correct,
        timeTaken,
      }]);

      if (result.isComplete) {
        setIsComplete(true);
        setFinalResults({
          score: result.score,
          accuracy: result.accuracy,
          xpEarned: result.xpEarned,
        });
      }
    } catch (err) {
      setError(err.message);
    }
  };

  // Next question
  const handleNext = () => {
    setShowExplanation(false);
    setCurrentResult(null);

    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!quizStarted || !quiz) return;

      if (showExplanation && (e.key === 'n' || e.key === 'N' || e.key === 'Enter')) {
        if (isComplete) {
          router.push(`/quiz/${params.id}/results`);
        } else {
          handleNext();
        }
      }

      if (!showExplanation && ['1', '2', '3', '4'].includes(e.key)) {
        handleAnswer(parseInt(e.key) - 1, 0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [quizStarted, quiz, showExplanation, isComplete, currentQuestion]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <TerminalWindow title="LOADING...">
          <div className="text-terminal-text-mid text-xs animate-pulse">
            [SYS] Fetching quiz data...
            <span className="cursor-blink ml-1">█</span>
          </div>
        </TerminalWindow>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <TerminalWindow title="ERROR" variant="error">
          <div className="text-terminal-error text-xs">[ERR] {error}</div>
          <TerminalButton onClick={() => router.push('/quiz/generate')} variant="ghost" className="mt-4">
            BACK TO GENERATOR
          </TerminalButton>
        </TerminalWindow>
      </div>
    );
  }

  // Pre-start screen
  if (!quizStarted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <TerminalWindow title="QUIZ BRIEFING">
          <div className="space-y-4">
            <div className="text-xs space-y-2">
              <div>
                <span className="text-terminal-text-dim">Title: </span>
                <span className="text-terminal-primary text-glow">{quiz.title}</span>
              </div>
              <div>
                <span className="text-terminal-text-dim">Topic: </span>
                <span className="text-terminal-secondary">{quiz.topic}</span>
              </div>
              <div>
                <span className="text-terminal-text-dim">Difficulty: </span>
                <span className={`font-bold ${
                  quiz.difficulty === 'easy' ? 'text-terminal-primary' :
                  quiz.difficulty === 'medium' ? 'text-terminal-secondary' :
                  'text-terminal-error'
                }`}>
                  {quiz.difficulty.toUpperCase()}
                </span>
              </div>
              <div>
                <span className="text-terminal-text-dim">Questions: </span>
                <span className="text-terminal-cyan">{quiz.questions.length}</span>
              </div>
              <div>
                <span className="text-terminal-text-dim">Time/Question: </span>
                <span className="text-terminal-secondary">{quiz.timePerQuestion}s</span>
              </div>
              {quiz.creator && (
                <div>
                  <span className="text-terminal-text-dim">Creator: </span>
                  <span className="text-terminal-primary">{quiz.creator.username}</span>
                </div>
              )}
            </div>

            <div className="border border-terminal-border p-3">
              <div className="text-terminal-secondary text-xs font-bold mb-2">[RULES]</div>
              <div className="text-terminal-text-mid text-xs space-y-1">
                <div>• Each question has a time limit</div>
                <div>• Use keys [1-4] to select options</div>
                <div>• Press [N] or [Enter] for next question</div>
                <div>• XP awarded based on accuracy + difficulty</div>
              </div>
            </div>

            <TerminalButton onClick={handleStart} variant="primary" size="lg" className="w-full">
              INITIALIZE QUIZ
            </TerminalButton>
          </div>
        </TerminalWindow>
      </div>
    );
  }

  // Completion screen
  if (isComplete && finalResults) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <TerminalWindow title="MISSION COMPLETE">
            <div className="space-y-6 text-center">
              <div className="text-terminal-primary text-glow-strong text-4xl font-bold">
                {finalResults.accuracy}%
              </div>
              <div className="text-terminal-text-mid text-sm">ACCURACY</div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-terminal-primary text-xl font-bold">{finalResults.score}</div>
                  <div className="text-terminal-text-dim text-xs">SCORE</div>
                </div>
                <div>
                  <div className="text-terminal-secondary text-xl font-bold">+{finalResults.xpEarned}</div>
                  <div className="text-terminal-text-dim text-xs">XP EARNED</div>
                </div>
                <div>
                  <div className="text-terminal-cyan text-xl font-bold">{quiz.questions.length}</div>
                  <div className="text-terminal-text-dim text-xs">QUESTIONS</div>
                </div>
              </div>

              <ProgressBarASCII
                current={finalResults.score}
                total={quiz.questions.length}
                label="Performance"
                color={finalResults.accuracy >= 80 ? 'primary' : finalResults.accuracy >= 50 ? 'amber' : 'error'}
              />

              <div className="flex gap-3 justify-center pt-4">
                <TerminalButton onClick={() => router.push('/dashboard')} variant="primary">
                  DASHBOARD
                </TerminalButton>
                <TerminalButton onClick={() => router.push('/quiz/generate')} variant="amber">
                  NEW QUIZ
                </TerminalButton>
                <TerminalButton onClick={() => router.push('/leaderboard')} variant="ghost">
                  LEADERBOARD
                </TerminalButton>
              </div>
            </div>
          </TerminalWindow>
        </motion.div>
      </div>
    );
  }

  // Quiz playing screen
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Progress header */}
      <div className="mb-4">
        <ProgressBarASCII
          current={currentQuestion + 1}
          total={quiz.questions.length}
          label={`Progress: Question ${currentQuestion + 1} of ${quiz.questions.length}`}
          color="primary"
        />
      </div>

      {/* Quiz Card */}
      <AnimatePresence mode="wait">
        <QuizCard
          key={currentQuestion}
          question={quiz.questions[currentQuestion]}
          questionIndex={currentQuestion}
          totalQuestions={quiz.questions.length}
          onAnswer={handleAnswer}
          timePerQuestion={quiz.timePerQuestion}
          showExplanation={showExplanation}
          explanation={currentResult?.explanation}
          correctAnswer={currentResult?.correctAnswer}
          isAnswered={showExplanation}
        />
      </AnimatePresence>

      {/* Next button */}
      {showExplanation && !isComplete && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-4 text-center"
        >
          <TerminalButton onClick={handleNext} variant="primary" size="md">
            NEXT QUESTION [N]
          </TerminalButton>
        </motion.div>
      )}
    </div>
  );
}
