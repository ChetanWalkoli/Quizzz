'use client';
import { motion } from 'framer-motion';

export default function ProgressBarASCII({ 
  current, 
  total, 
  width = 30,
  label = '',
  showPercentage = true,
  color = 'primary', // 'primary', 'amber', 'cyan', 'error'
  animate = true,
}) {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
  const filled = total > 0 ? Math.round((current / total) * width) : 0;
  const empty = width - filled;

  const colorClasses = {
    primary: 'text-terminal-primary',
    amber: 'text-terminal-secondary',
    cyan: 'text-terminal-cyan',
    error: 'text-terminal-error',
  };

  const bar = `[${'█'.repeat(filled)}${'░'.repeat(empty)}]`;

  return (
    <div className="font-mono">
      {label && (
        <div className="text-terminal-text-mid text-xs mb-1">{label}</div>
      )}
      <div className="flex items-center gap-2">
        <motion.span
          className={`${colorClasses[color]} text-sm`}
          initial={animate ? { opacity: 0 } : {}}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {bar}
        </motion.span>
        {showPercentage && (
          <span className={`${colorClasses[color]} text-xs font-bold`}>
            {percentage}%
          </span>
        )}
      </div>
      {total > 0 && (
        <div className="text-terminal-text-dim text-xs mt-1">
          {current}/{total}
        </div>
      )}
    </div>
  );
}
