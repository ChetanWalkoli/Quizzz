'use client';
import { motion } from 'framer-motion';

export default function TerminalCard({
  title,
  children,
  className = '',
  variant = 'default',
  onClick,
  hoverable = false,
}) {
  const borderColors = {
    default: 'border-terminal-border hover:border-terminal-muted',
    active: 'border-terminal-primary/40',
    amber: 'border-terminal-secondary/30',
    error: 'border-terminal-error/30',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={hoverable ? { y: -2, borderColor: 'rgba(51,255,0,0.4)' } : {}}
      onClick={onClick}
      className={`
        border ${borderColors[variant]} bg-terminal-bg-panel p-4
        transition-colors duration-200
        ${hoverable ? 'cursor-pointer' : ''}
        ${className}
      `}
    >
      {title && (
        <div className="text-terminal-primary text-xs font-bold mb-3 tracking-wider text-glow">
          {'>'} {title}
        </div>
      )}
      {children}
    </motion.div>
  );
}
