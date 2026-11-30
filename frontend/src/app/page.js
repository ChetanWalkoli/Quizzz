'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import ASCIIArt, { ASCIIDivider } from '@/components/ui/ASCIIArt';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import TerminalButton from '@/components/ui/TerminalButton';
import GlowText from '@/components/ui/GlowText';
import TerminalCard from '@/components/ui/TerminalCard';
import ProgressBarASCII from '@/components/terminal/ProgressBarASCII';
import { BOOT_SEQUENCE } from '@/lib/constants';

export default function HomePage() {
  const [bootLines, setBootLines] = useState([]);
  const [bootComplete, setBootComplete] = useState(false);
  const [showContent, setShowContent] = useState(false);
  const [stats] = useState({
    quizzesGenerated: 12847,
    questionsAnswered: 384291,
    activeUsers: 2341,
    aiAccuracy: 97.3,
  });

  // Boot sequence animation
  useEffect(() => {
    let currentIndex = 0;
    setBootLines([]);
    setBootComplete(false);

    const interval = setInterval(() => {
      if (currentIndex < BOOT_SEQUENCE.length) {
        const lineToAdd = BOOT_SEQUENCE[currentIndex];
        currentIndex++;
        if (lineToAdd) {
          setBootLines(prev => [...prev, lineToAdd]);
        }
      } else {
        clearInterval(interval);
        setTimeout(() => {
          setBootComplete(true);
          setTimeout(() => setShowContent(true), 300);
        }, 500);
      }
    }, 200);

    return () => clearInterval(interval);
  }, []);

  const features = [
    {
      title: 'AI QUIZ GENERATOR',
      description: 'Generate intelligent MCQs from any topic, text, or document using GPT-4o',
      icon: '⚡',
      stat: 'GPT-4o Powered',
      color: 'primary',
    },
    {
      title: 'ADAPTIVE DIFFICULTY',
      description: 'System learns your level and adjusts question difficulty in real-time',
      icon: '🧠',
      stat: 'Neural Engine',
      color: 'amber',
    },
    {
      title: 'PERFORMANCE ANALYTICS',
      description: 'Track accuracy, weak areas, and progress with terminal-style dashboards',
      icon: '📊',
      stat: 'Real-time Stats',
      color: 'cyan',
    },
    {
      title: 'GAMIFICATION',
      description: 'Earn XP, maintain streaks, climb leaderboards. Knowledge is power.',
      icon: '🏆',
      stat: 'XP & Streaks',
      color: 'primary',
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Boot Sequence */}
      <AnimatePresence>
        {!showContent && (
          <motion.div
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="max-w-4xl mx-auto px-4 py-8"
          >
            <TerminalWindow title="SYSTEM BOOT">
              <div className="space-y-1 min-h-[200px]">
                {bootLines.filter(Boolean).map((line, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.1 }}
                    className={`text-xs ${
                      (typeof line === 'string' && (line.includes('ONLINE') || line.includes('ACTIVE') || line.includes('READY')))
                        ? 'text-terminal-primary text-glow'
                        : 'text-terminal-text-mid'
                    }`}
                  >
                    {line}
                  </motion.div>
                ))}
                {bootComplete && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-terminal-primary text-xs mt-2 text-glow"
                  >
                    [OK] All systems operational. Loading interface...
                    <span className="cursor-blink ml-1">█</span>
                  </motion.div>
                )}
              </div>
            </TerminalWindow>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      {showContent && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* ═══════════════════════════════════════════
              HERO SECTION
              ═══════════════════════════════════════════ */}
          <section className="py-12 sm:py-20 px-4">
            <div className="max-w-6xl mx-auto">
              {/* ASCII Logo */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-center mb-8"
              >
                <ASCIIArt className="mx-auto" />
              </motion.div>

              {/* Tagline */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-center mb-8"
              >
                <div className="text-terminal-secondary text-sm sm:text-base text-glow-amber mb-2">
                  ▓▓ TERMINAL EDITION ▓▓
                </div>
                <h1 className="text-terminal-text-mid text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
                  {'>'} A hacker console for generating and mastering knowledge using AI.
                  <br />
                  {'>'} Powered by neural networks. Designed for the command line.
                </h1>
              </motion.div>

              <ASCIIDivider className="text-center mb-8 opacity-30" />

              {/* CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
              >
                <Link href="/quiz/generate">
                  <TerminalButton variant="primary" size="lg">
                    START GENERATING
                  </TerminalButton>
                </Link>
                <Link href="/register">
                  <TerminalButton variant="amber" size="lg">
                    CREATE ACCOUNT
                  </TerminalButton>
                </Link>
                <Link href="/leaderboard">
                  <TerminalButton variant="ghost" size="lg">
                    VIEW LEADERBOARD
                  </TerminalButton>
                </Link>
              </motion.div>

              {/* Live Stats */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                <TerminalWindow title="SYSTEM STATUS // LIVE METRICS">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-terminal-primary text-2xl font-bold text-glow-strong">
                        {stats.quizzesGenerated.toLocaleString()}
                      </div>
                      <div className="text-terminal-text-dim text-xs mt-1">QUIZZES GENERATED</div>
                    </div>
                    <div className="text-center">
                      <div className="text-terminal-secondary text-2xl font-bold text-glow-amber">
                        {stats.questionsAnswered.toLocaleString()}
                      </div>
                      <div className="text-terminal-text-dim text-xs mt-1">QUESTIONS ANSWERED</div>
                    </div>
                    <div className="text-center">
                      <div className="text-terminal-cyan text-2xl font-bold text-glow-cyan">
                        {stats.activeUsers.toLocaleString()}
                      </div>
                      <div className="text-terminal-text-dim text-xs mt-1">ACTIVE USERS</div>
                    </div>
                    <div className="text-center">
                      <div className="text-terminal-primary text-2xl font-bold text-glow-strong">
                        {stats.aiAccuracy}%
                      </div>
                      <div className="text-terminal-text-dim text-xs mt-1">AI ACCURACY</div>
                    </div>
                  </div>
                </TerminalWindow>
              </motion.div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════
              FEATURES SECTION
              ═══════════════════════════════════════════ */}
          <section className="py-12 px-4 border-t border-terminal-border">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-8">
                <GlowText color="green" size="lg" tag="h2" className="font-bold">
                  {'>'} SYSTEM CAPABILITIES
                </GlowText>
                <div className="text-terminal-text-dim text-xs mt-2">
                  ═══ Core modules powering the QUIZFORGE engine ═══
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {features.map((feature, index) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 * index }}
                  >
                    <TerminalCard
                      title={feature.title}
                      hoverable
                      className="h-full"
                    >
                      <div className="space-y-3">
                        <div className="text-3xl">{feature.icon}</div>
                        <p className="text-terminal-text-mid text-xs leading-relaxed">
                          {feature.description}
                        </p>
                        <div className={`text-xs ${
                          feature.color === 'amber' ? 'text-terminal-secondary' :
                          feature.color === 'cyan' ? 'text-terminal-cyan' :
                          'text-terminal-primary'
                        }`}>
                          ◆ {feature.stat}
                        </div>
                      </div>
                    </TerminalCard>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* ═══════════════════════════════════════════
              HOW IT WORKS SECTION
              ═══════════════════════════════════════════ */}
          <section className="py-12 px-4 border-t border-terminal-border">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-8">
                <GlowText color="amber" size="lg" tag="h2" className="font-bold">
                  {'>'} EXECUTION PIPELINE
                </GlowText>
              </div>

              <TerminalWindow title="WORKFLOW // HOW IT WORKS">
                <div className="space-y-4">
                  {[
                    { step: '01', cmd: 'quizforge generate --topic "quantum physics"', desc: 'Input your topic or paste text content' },
                    { step: '02', cmd: 'quizforge config --difficulty hard --count 10', desc: 'Configure difficulty and question count' },
                    { step: '03', cmd: 'quizforge run --ai-engine gpt4o --output json', desc: 'AI generates structured quiz questions' },
                    { step: '04', cmd: 'quizforge attempt --mode timed --keyboard-nav', desc: 'Take the quiz with timer and keyboard controls' },
                    { step: '05', cmd: 'quizforge results --analytics --weak-areas', desc: 'Review performance analytics and weak areas' },
                  ].map((item, i) => (
                    <motion.div
                      key={item.step}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 * i }}
                      className="flex items-start gap-4"
                    >
                      <span className="text-terminal-secondary text-xs font-bold min-w-[24px]">
                        [{item.step}]
                      </span>
                      <div className="flex-1">
                        <div className="text-terminal-primary text-xs mb-1">
                          <span className="text-terminal-text-dim">$ </span>
                          {item.cmd}
                        </div>
                        <div className="text-terminal-text-dim text-xs">
                          # {item.desc}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </TerminalWindow>
            </div>
          </section>

          {/* ═══════════════════════════════════════════
              DEMO PROGRESS SECTION
              ═══════════════════════════════════════════ */}
          <section className="py-12 px-4 border-t border-terminal-border">
            <div className="max-w-4xl mx-auto">
              <TerminalWindow title="DEMO // PERFORMANCE METRICS">
                <div className="space-y-4">
                  <ProgressBarASCII current={87} total={100} label="AI Generation Accuracy" color="primary" />
                  <ProgressBarASCII current={23} total={30} label="Questions Mastered" color="amber" />
                  <ProgressBarASCII current={15} total={20} label="Daily Streak" color="cyan" />
                  <ProgressBarASCII current={4200} total={5000} label="XP Progress (Level 9)" color="primary" />
                </div>
              </TerminalWindow>
            </div>
          </section>

          {/* ═══════════════════════════════════════════
              FINAL CTA
              ═══════════════════════════════════════════ */}
          <section className="py-16 px-4 border-t border-terminal-border">
            <div className="max-w-4xl mx-auto text-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <div className="text-terminal-primary text-glow-strong text-lg font-bold mb-4">
                  {'>'} READY TO BEGIN?
                </div>
                <div className="text-terminal-text-mid text-sm mb-6">
                  Initialize your learning sequence. No credits required to start.
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Link href="/quiz/generate">
                    <TerminalButton variant="primary" size="lg">
                      INITIALIZE QUIZ ENGINE
                    </TerminalButton>
                  </Link>
                </div>
                <div className="text-terminal-text-dim text-xs mt-6">
                  user@quizforge:~$ echo "Knowledge is the ultimate exploit"
                  <span className="cursor-blink ml-1">█</span>
                </div>
              </motion.div>
            </div>
          </section>
        </motion.div>
      )}
    </div>
  );
}
