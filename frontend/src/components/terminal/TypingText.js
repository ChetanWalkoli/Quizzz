'use client';
import { useTypingEffect } from '@/hooks/useTypingEffect';

export default function TypingText({
  text,
  speed = 40,
  className = '',
  showCursor = true,
  startDelay = 0,
  onComplete,
}) {
  const { displayedText, isComplete } = useTypingEffect(text, speed, startDelay);

  if (isComplete && onComplete) {
    onComplete();
  }

  return (
    <span className={className}>
      {displayedText}
      {showCursor && !isComplete && (
        <span className="cursor-blink text-terminal-primary">█</span>
      )}
    </span>
  );
}
