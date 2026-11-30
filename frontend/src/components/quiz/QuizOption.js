'use client';
import { motion } from 'framer-motion';

export default function QuizOption({
  option,
  index,
  isSelected,
  isCorrect,
  isWrong,
  isAnswered,
  onClick,
}) {
  const labels = ['A', 'B', 'C', 'D'];

  let borderClass = 'border-terminal-dim';
  let textClass = 'text-terminal-text-mid';
  let bgClass = '';
  let labelClass = 'text-terminal-text-dim';

  if (isSelected && !isAnswered) {
    borderClass = 'border-terminal-primary';
    textClass = 'text-terminal-primary';
    bgClass = 'bg-terminal-primary/5';
    labelClass = 'text-terminal-primary';
  }

  if (isCorrect) {
    borderClass = 'border-terminal-primary';
    textClass = 'text-terminal-primary';
    bgClass = 'bg-terminal-primary/10';
    labelClass = 'text-terminal-primary';
  }

  if (isWrong) {
    borderClass = 'border-terminal-error';
    textClass = 'text-terminal-error';
    bgClass = 'bg-terminal-error/10';
    labelClass = 'text-terminal-error';
  }

  return (
    <motion.button
      whileHover={!isAnswered ? { x: 4 } : {}}
      whileTap={!isAnswered ? { scale: 0.99 } : {}}
      onClick={!isAnswered ? onClick : undefined}
      className={`
        w-full flex items-center gap-3 p-3 border ${borderClass} ${bgClass}
        transition-all duration-150 text-left
        ${!isAnswered ? 'cursor-pointer hover:border-terminal-primary/50' : 'cursor-default'}
      `}
    >
      <span className={`${labelClass} text-xs font-bold w-6 text-center`}>
        [{labels[index]}]
      </span>
      <span className={`${textClass} text-sm flex-1`}>
        {option}
      </span>
      {isCorrect && (
        <span className="text-terminal-primary text-xs">✓ CORRECT</span>
      )}
      {isWrong && (
        <span className="text-terminal-error text-xs">✗ WRONG</span>
      )}
    </motion.button>
  );
}
