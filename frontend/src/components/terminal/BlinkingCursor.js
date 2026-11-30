'use client';

export default function BlinkingCursor({ className = '' }) {
  return (
    <span className={`cursor-blink text-terminal-primary ${className}`}>█</span>
  );
}
