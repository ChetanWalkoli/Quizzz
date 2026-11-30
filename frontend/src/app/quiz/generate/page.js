'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import TerminalWindow from '@/components/terminal/TerminalWindow';
import CommandInput from '@/components/terminal/CommandInput';
import TerminalButton from '@/components/ui/TerminalButton';
import ProgressBarASCII from '@/components/terminal/ProgressBarASCII';
import GlowText from '@/components/ui/GlowText';
import { quizAPI, parseCustomQuestions } from '@/lib/api';

export default function GenerateQuizPage() {
  const [genMode, setGenMode] = useState('ai'); // 'ai' or 'manual'
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [questionCount, setQuestionCount] = useState(10);
  const [timePerQuestion, setTimePerQuestion] = useState(30);
  const [manualData, setManualData] = useState('');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState([]);
  const [generatedQuiz, setGeneratedQuiz] = useState(null);
  const [error, setError] = useState('');
  const [validationCount, setValidationCount] = useState(0);
  const router = useRouter();

  const addLog = (message, type = 'info') => {
    setLogs(prev => [...prev, { 
      message, 
      type, 
      time: new Date().toLocaleTimeString('en-US', { hour12: false }) 
    }]);
  };

  // Real-time validation for manual data
  useEffect(() => {
    if (genMode === 'manual' && manualData.trim().length > 10) {
      const parsed = parseCustomQuestions(manualData);
      setValidationCount(parsed ? parsed.length : 0);
    } else {
      setValidationCount(0);
    }
  }, [manualData, genMode]);

  const handleGenerate = async () => {
    if (genMode === 'ai' && !topic.trim()) {
      setError('Topic is required for AI generation.');
      return;
    }
    if (genMode === 'manual' && manualData.trim().length < 20) {
      setError('Please provide more question data for manual deployment.');
      return;
    }

    setError('');
    setGenerating(true);
    setProgress(0);
    setLogs([]);
    setGeneratedQuiz(null);

    addLog(`[INIT] ${genMode === 'ai' ? 'NEURAL_GEN_AI' : 'DATA_MATRIX_DEPLOY'} process starting...`);
    setProgress(10);

    await new Promise(r => setTimeout(r, 300));
    
    if (genMode === 'ai') {
      addLog(`[CONFIG] Target Topic: "${topic}"`);
      addLog(`[CONFIG] Neural Depth: ${difficulty.toUpperCase()}`);
      addLog(`[AI] Handshaking with OpenAI neural engine...`);
      setProgress(30);
    } else {
      addLog(`[CONFIG] Data Source: USER_INPUT_BUFFER`);
      addLog(`[SYS] Parsing local question matrix...`);
      addLog(`[SYS] Identified ${validationCount} potential test nodes.`);
      setProgress(40);
    }

    try {
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 5, 85));
      }, 500);

      const response = await quizAPI.generate({
        topic: genMode === 'ai' ? topic : 'User Provided Data',
        difficulty,
        questionCount: genMode === 'ai' ? questionCount : validationCount,
        timePerQuestion,
        context: genMode === 'manual' ? manualData : undefined,
      });

      clearInterval(progressInterval);

      setProgress(90);
      addLog(`[SYS] Mission ${response.data.shareCode} successfully compiled.`, 'success');
      addLog(`[AI] Neural explanations generated for all nodes.`, 'success');
      
      setProgress(100);
      addLog('[OK] Quiz deployed to local buffer.', 'success');
      
      setGeneratedQuiz(response.data);
    } catch (err) {
      addLog(`[ERR] ${err.message}`, 'error');
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const difficulties = [
    { value: 'easy', label: 'EASY', color: 'text-terminal-primary' },
    { value: 'medium', label: 'MEDIUM', color: 'text-terminal-secondary' },
    { value: 'hard', label: 'HARD', color: 'text-terminal-error' },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Header */}
        <div className="mb-6">
          <GlowText color="green" size="xl" tag="h1" className="font-bold mb-2 uppercase tracking-widest">
            {'>'} MISSION_CREATION_HUB
          </GlowText>
          <div className="text-terminal-text-dim text-[10px] font-mono">
            ═══ SELECT DEPLOYMENT PROTOCOL ═══
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => { setGenMode('ai'); setGeneratedQuiz(null); }}
            className={`flex-1 py-3 border text-xs font-bold transition-all duration-200 relative overflow-hidden
              ${genMode === 'ai' 
                ? 'border-terminal-primary text-terminal-primary bg-terminal-primary/10' 
                : 'border-terminal-border text-terminal-text-dim hover:border-terminal-text-mid'
              }`}
          >
            {genMode === 'ai' && <motion.div layoutId="tab-glow" className="absolute inset-0 bg-terminal-primary/5" />}
            [ MODE_01: AI_GEN ]
          </button>
          <button
            onClick={() => { setGenMode('manual'); setGeneratedQuiz(null); }}
            className={`flex-1 py-3 border text-xs font-bold transition-all duration-200 relative overflow-hidden
              ${genMode === 'manual' 
                ? 'border-terminal-secondary text-terminal-secondary bg-terminal-secondary/10' 
                : 'border-terminal-border text-terminal-text-dim hover:border-terminal-text-mid'
              }`}
          >
            {genMode === 'manual' && <motion.div layoutId="tab-glow" className="absolute inset-0 bg-terminal-secondary/5" />}
            [ MODE_02: DATA_UPLOAD ]
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* ═══ Configuration Panel ═══ */}
          <div className="space-y-4">
            <TerminalWindow title={`${genMode.toUpperCase()}_CONFIG`}>
              <div className="space-y-4">
                
                {genMode === 'ai' ? (
                  <>
                    {/* Topic Input */}
                    <div>
                      <label className="text-terminal-text-mid text-xs block mb-2 uppercase tracking-tighter">
                        Target Topic / Subject:
                      </label>
                      <CommandInput
                        value={topic}
                        onChange={setTopic}
                        placeholder="e.g., javascript, space history..."
                        prefix="topic:~$"
                        autoFocus
                      />
                      <div className="flex flex-wrap gap-2 mt-2">
                        {['JavaScript', 'Python', 'General CS', 'Mixed'].map((t) => (
                          <button
                            key={t}
                            onClick={() => setTopic(t.toLowerCase() === 'mixed' ? 'all' : t.toLowerCase())}
                            className="text-[10px] border border-terminal-border px-2 py-0.5 text-terminal-text-dim hover:text-terminal-primary hover:border-terminal-primary transition-colors"
                          >
                            [ {t} ]
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Difficulty */}
                    <div>
                      <label className="text-terminal-text-mid text-xs block mb-2 uppercase tracking-tighter">
                        Neural Complexity:
                      </label>
                      <div className="flex gap-2">
                        {difficulties.map((d) => (
                          <button
                            key={d.value}
                            onClick={() => setDifficulty(d.value)}
                            className={`
                              flex-1 py-2 border text-xs font-bold transition-all duration-150
                              ${difficulty === d.value
                                ? `${d.color} border-current bg-current/10`
                                : 'text-terminal-text-dim border-terminal-dim hover:border-terminal-text-mid'
                              }
                            `}
                          >
                            {d.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Question Count */}
                    <div>
                      <label className="text-terminal-text-mid text-xs block mb-2 uppercase tracking-tighter">
                        Question Matrix Count: <span className="text-terminal-primary">{questionCount}</span>
                      </label>
                      <input
                        type="range"
                        min={5}
                        max={30}
                        value={questionCount}
                        onChange={(e) => setQuestionCount(parseInt(e.target.value))}
                        className="w-full accent-[#33ff00] bg-terminal-dim h-1"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    {/* Manual Data Input */}
                    <div>
                      <label className="text-terminal-secondary text-xs block mb-2 uppercase tracking-tighter">
                        Raw Data Matrix (Paste your list):
                      </label>
                      <div className="border border-terminal-secondary/30 p-2 bg-terminal-bg/50">
                        <textarea
                          value={manualData}
                          onChange={(e) => setManualData(e.target.value)}
                          placeholder="Example Format:\n1. Question?\nA) Opt 1\nB) Opt 2\nAnswer: A\nExplanation: Why its right..."
                          rows={12}
                          className="terminal-input text-xs w-full resize-none font-mono text-terminal-secondary"
                        />
                      </div>
                      
                      {/* Validation Status */}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[10px] text-terminal-text-dim">
                          STATUS: {validationCount > 0 ? 'VALID_DATA_DETECTED' : 'AWAITING_DATA'}
                        </span>
                        <span className="text-[10px] text-terminal-secondary font-bold">
                          NODES DETECTED: {validationCount}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                {/* Time Per Question */}
                <div>
                  <label className="text-terminal-text-mid text-xs block mb-2 uppercase tracking-tighter">
                    Timer per Node: <span className="text-terminal-secondary">{timePerQuestion}s</span>
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={120}
                    step={5}
                    value={timePerQuestion}
                    onChange={(e) => setTimePerQuestion(parseInt(e.target.value))}
                    className="w-full accent-[#ffb000] bg-terminal-dim h-1"
                  />
                </div>

                {/* Deploy Button */}
                <div className="pt-2">
                  <TerminalButton
                    onClick={handleGenerate}
                    variant={genMode === 'ai' ? 'primary' : 'secondary'}
                    size="lg"
                    disabled={generating}
                    className="w-full"
                  >
                    {generating ? 'PROCESSING...' : genMode === 'ai' ? 'GENERATE NEURAL QUIZ' : 'DEPLOY DATA MATRIX'}
                  </TerminalButton>
                </div>
              </div>
            </TerminalWindow>
          </div>

          {/* ═══ Output Panel ═══ */}
          <div className="space-y-4">
            {/* System Log */}
            <TerminalWindow title="TERMINAL_OUTPUT" maxHeight="350px">
              <div className="space-y-1">
                {logs.length === 0 ? (
                  <div className="text-terminal-text-dim text-xs">
                    <span className="text-terminal-muted">{'>'}</span> System idle. Select mode and configure...
                    <span className="cursor-blink ml-1">█</span>
                  </div>
                ) : (
                  logs.map((log, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`text-xs ${
                        log.type === 'success' ? 'text-terminal-primary text-glow' :
                        log.type === 'error' ? 'text-terminal-error text-glow-error' :
                        'text-terminal-text-mid'
                      }`}
                    >
                      <span className="text-terminal-text-dim">[{log.time}]</span> {log.message}
                    </motion.div>
                  ))
                )}
              </div>
            </TerminalWindow>

            {/* Error */}
            {error && (
              <div className="border border-terminal-error/30 p-3 bg-terminal-error/5">
                <div className="text-terminal-error text-xs text-glow-error font-bold">
                  [FATAL] {error}
                </div>
              </div>
            )}

            {/* Result */}
            <AnimatePresence>
              {generatedQuiz && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <TerminalWindow title="DEPLOYMENT_READY" variant="primary">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center border-b border-terminal-border pb-2">
                        <span className="text-[10px] text-terminal-text-dim">MISSION_ID</span>
                        <span className="text-xs text-terminal-primary font-bold">{generatedQuiz.shareCode}</span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2 border border-terminal-border">
                          <div className="text-[10px] text-terminal-text-dim uppercase">Nodes</div>
                          <div className="text-sm text-terminal-cyan font-bold">{generatedQuiz.questionCount}</div>
                        </div>
                        <div className="p-2 border border-terminal-border">
                          <div className="text-[10px] text-terminal-text-dim uppercase">Protocol</div>
                          <div className="text-[10px] text-terminal-secondary font-bold">{genMode === 'ai' ? 'NEURAL_GEN' : 'DATA_DEPLOY'}</div>
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <TerminalButton
                          onClick={() => router.push(`/quiz/${generatedQuiz.id}`)}
                          variant="primary"
                          className="flex-1"
                        >
                          INITIALIZE MISSION
                        </TerminalButton>
                        <TerminalButton
                          onClick={() => {
                            navigator.clipboard.writeText(
                              `${window.location.origin}/quiz/share/${generatedQuiz.shareCode}`
                            );
                            addLog('[SYS] Share link copied to clipboard.', 'success');
                          }}
                          variant="ghost"
                          className="px-4"
                        >
                          COPY LINK
                        </TerminalButton>
                      </div>
                    </div>
                  </TerminalWindow>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
