'use client';
import { motion } from 'framer-motion';

export default function TerminalButton({
  children,
  onClick,
  variant = 'primary', // 'primary', 'amber', 'error', 'ghost'
  size = 'md',
  disabled = false,
  className = '',
  type = 'button',
}) {
  const variants = {
    primary: 'border-terminal-primary text-terminal-primary hover:bg-terminal-primary hover:text-black',
    amber: 'border-terminal-secondary text-terminal-secondary hover:bg-terminal-secondary hover:text-black',
    error: 'border-terminal-error text-terminal-error hover:bg-terminal-error hover:text-black',
    ghost: 'border-terminal-dim text-terminal-text-mid hover:border-terminal-primary hover:text-terminal-primary',
    cyan: 'border-terminal-cyan text-terminal-cyan hover:bg-terminal-cyan hover:text-black',
  };

  const sizes = {
    sm: 'px-3 py-1 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        border font-mono uppercase tracking-wider
        transition-all duration-150
        ${variants[variant]}
        ${sizes[size]}
        ${disabled ? 'opacity-30 cursor-not-allowed pointer-events-none' : 'cursor-pointer'}
        ${className}
      `}
    >
      [ {children} ]
    </motion.button>
  );
}
