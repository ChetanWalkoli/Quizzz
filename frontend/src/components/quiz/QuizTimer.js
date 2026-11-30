'use client';
import { useState, useEffect } from 'react';

export default function QuizTimer({ 
  duration = 30, 
  onTimeUp, 
  isRunning = true,
  className = '' 
}) {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    setTimeLeft(duration);
  }, [duration]);

  useEffect(() => {
    if (!isRunning || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          if (onTimeUp) onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, timeLeft, onTimeUp]);

  const percentage = (timeLeft / duration) * 100;
  const color = timeLeft > duration * 0.5 
    ? 'text-terminal-primary' 
    : timeLeft > duration * 0.2 
      ? 'text-terminal-secondary' 
      : 'text-terminal-error';

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className={`font-mono ${className}`}>
      <div className={`${color} text-2xl font-bold text-center`}>
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </div>
      <div className="mt-2">
        <div className="h-1 bg-terminal-dim">
          <div 
            className={`h-full transition-all duration-1000 ${
              timeLeft > duration * 0.5 ? 'bg-terminal-primary' :
              timeLeft > duration * 0.2 ? 'bg-terminal-secondary' : 'bg-terminal-error'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
