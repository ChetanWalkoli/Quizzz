'use client';
import { ASCII_LOGO } from '@/lib/constants';

export default function ASCIIArt({ className = '' }) {
  return (
    <pre className={`text-terminal-primary text-glow-strong text-[6px] sm:text-[8px] md:text-[10px] lg:text-xs leading-tight select-none ${className}`}>
      {ASCII_LOGO}
    </pre>
  );
}

export function ASCIIDivider({ char = '═', length = 60, className = '' }) {
  return (
    <div className={`text-terminal-border text-xs overflow-hidden ${className}`}>
      {char.repeat(length)}
    </div>
  );
}

export function ASCIIBox({ title, children, className = '' }) {
  const titleLen = title ? title.length + 2 : 0;
  const totalWidth = Math.max(titleLen + 4, 40);
  const padding = totalWidth - titleLen - 4;

  return (
    <div className={`font-mono text-sm ${className}`}>
      <div className="text-terminal-muted">
        ┌{'─'.repeat(totalWidth)}┐
      </div>
      {title && (
        <>
          <div className="text-terminal-muted">
            │ <span className="text-terminal-primary text-glow">{title}</span>
            {' '.repeat(Math.max(0, padding))} │
          </div>
          <div className="text-terminal-muted">
            ├{'─'.repeat(totalWidth)}┤
          </div>
        </>
      )}
      <div className="text-terminal-primary">
        {children}
      </div>
      <div className="text-terminal-muted">
        └{'─'.repeat(totalWidth)}┘
      </div>
    </div>
  );
}
