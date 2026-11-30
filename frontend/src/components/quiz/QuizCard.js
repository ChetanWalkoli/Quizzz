'use client';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QuizOption from './QuizOption';

export default function QuizCard({
  question,
  questionIndex,
  totalQuestions,
  onAnswer,
  timePerQuestion = 30,
  showExplanation = false,
  explanation = '',
  selectedAnswer = null,
  correctAnswer = null,
  isAnswered = false,
}) {
  const [timeLeft, setTimeLeft] = useState(timePerQuestion);
  const [selected, setSelected] = useState(null);

  const onAnswerRef = useRef(onAnswer);
  const selectedRef = useRef(selected);
  const isAnsweredRef = useRef(isAnswered);
  const timedOutRef = useRef(false);

  onAnswerRef.current = onAnswer;
  selectedRef.current = selected;
  isAnsweredRef.current = isAnswered;

  useEffect(() => {
    setTimeLeft(timePerQuestion);
    setSelected(null);
    timedOutRef.current = false;
  }, [questionIndex, timePerQuestion]);

  useEffect(() => {
    if (isAnswered) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [questionIndex, isAnswered]);

  useEffect(() => {
    if (
      timeLeft === 0 &&
      !isAnsweredRef.current &&
      selectedRef.current === null &&
      !timedOutRef.current
    ) {
      timedOutRef.current = true;
      onAnswerRef.current(-1, timePerQuestion);
    }
  }, [timeLeft, timePerQuestion]);

  const handleSelect = (optionIndex) => {
    if (isAnswered) return;
    setSelected(optionIndex);
    const timeTaken = timePerQuestion - timeLeft;
    onAnswer(optionIndex, timeTaken);
  };

  const timerColor = timeLeft > 15 
    ? 'text-terminal-primary' 
    : timeLeft > 5 
      ? 'text-terminal-secondary' 
      : 'text-terminal-error';

  const timerBarWidth = (timeLeft / timePerQuestion) * 100;

  return (
    <motion.div
      key={questionIndex}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="border border-terminal-border bg-terminal-bg"
    >
      {/* Header */}
      <div className="border-b border-terminal-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-terminal-muted text-xs">
            Q{String(questionIndex + 1).padStart(2, '0')}/{String(totalQuestions).padStart(2, '0')}
          </span>
          <span className="text-terminal-border">│</span>
          <span className="text-terminal-primary text-xs text-glow">
            QUESTION ACTIVE
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className={`${timerColor} text-sm font-bold`}>
            {String(Math.floor(timeLeft / 60)).padStart(2, '0')}:
            {String(timeLeft % 60).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="h-1 bg-terminal-dim">
        <motion.div
          className={`h-full ${
            timeLeft > 15 ? 'bg-terminal-primary' : 
            timeLeft > 5 ? 'bg-terminal-secondary' : 'bg-terminal-error'
          }`}
          initial={{ width: '100%' }}
          animate={{ width: `${timerBarWidth}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Question */}
      <div className="p-6">
        <div className="text-terminal-primary text-sm mb-6 leading-relaxed">
          <span className="text-terminal-secondary mr-2">{'>'}</span>
          {question.question}
        </div>

        {/* Options */}
        <div className="space-y-2">
          {question.options.map((option, index) => (
            <QuizOption
              key={index}
              option={option}
              index={index}
              isSelected={selected === index || selectedAnswer === index}
              isCorrect={isAnswered && index === correctAnswer}
              isWrong={isAnswered && (selected === index || selectedAnswer === index) && index !== correctAnswer}
              isAnswered={isAnswered}
              onClick={() => handleSelect(index)}
            />
          ))}
        </div>

        {/* Explanation */}
        <AnimatePresence>
          {showExplanation && explanation && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 border border-terminal-muted p-3"
            >
              <div className="text-terminal-secondary text-xs font-bold mb-1">
                [EXPLANATION]
              </div>
              <div className="text-terminal-text-mid text-xs leading-relaxed">
                {explanation}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Keyboard hint */}
      <div className="border-t border-terminal-border px-4 py-2">
        <span className="text-terminal-text-dim text-xs">
          Press [1-4] to select • [Enter] to confirm • [N] next question
        </span>
      </div>
    </motion.div>
  );
}
