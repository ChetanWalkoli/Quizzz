'use client';
import { motion } from 'framer-motion';

export default function TerminalWindow({ 
  title = 'TERMINAL', 
  children, 
  className = '',
  maxHeight = null,
  variant = 'default' // 'default', 'amber', 'error'
}) {
  const borderColor = {
    default: 'border-terminal-border',
    amber: 'border-terminal-secondary/30',
    error: 'border-terminal-error/30',
  }[variant];

  const titleColor = {
    default: 'text-terminal-primary',
    amber: 'text-terminal-secondary',
    error: 'text-terminal-error',
  }[variant];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`border ${borderColor} bg-terminal-bg ${className}`}
    >
      {/* Title Bar */}
      <div className={`border-b ${borderColor} px-4 py-2 flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <span className="text-terminal-text-dim text-xs">+──</span>
          <span className={`${titleColor} text-xs font-bold tracking-wider text-glow`}>
            {title}
          </span>
          <span className="text-terminal-text-dim text-xs">──+</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-terminal-text-dim text-xs">[─]</span>
          <span className="text-terminal-text-dim text-xs">[□]</span>
          <span className="text-terminal-error text-xs cursor-pointer hover:text-terminal-error/80">[×]</span>
        </div>
      </div>

      {/* Content */}
      <div 
        className={`p-4 ${maxHeight ? 'overflow-y-auto' : ''}`}
        style={maxHeight ? { maxHeight } : {}}
      >
        {children}
      </div>
    </motion.div>
  );
}
