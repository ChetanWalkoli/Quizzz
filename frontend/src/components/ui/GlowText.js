'use client';

export default function GlowText({ 
  children, 
  color = 'green', // 'green', 'amber', 'cyan', 'error'
  size = 'base',
  className = '',
  tag = 'span',
}) {
  const glowClasses = {
    green: 'text-terminal-primary text-glow',
    amber: 'text-terminal-secondary text-glow-amber',
    cyan: 'text-terminal-cyan text-glow-cyan',
    error: 'text-terminal-error text-glow-error',
  };

  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
    '4xl': 'text-4xl',
  };

  const Tag = tag;

  return (
    <Tag className={`${glowClasses[color]} ${sizeClasses[size]} font-mono ${className}`}>
      {children}
    </Tag>
  );
}
