'use client';
import { useState, useEffect, useCallback } from 'react';

export function useTypingEffect(text, speed = 40, startDelay = 0) {
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [isStarted, setIsStarted] = useState(false);

  useEffect(() => {
    setDisplayedText('');
    setIsComplete(false);
    setIsStarted(false);

    const startTimeout = setTimeout(() => {
      setIsStarted(true);
    }, startDelay);

    return () => clearTimeout(startTimeout);
  }, [text, startDelay]);

  useEffect(() => {
    if (!isStarted) return;

    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
        setIsComplete(true);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed, isStarted]);

  return { displayedText, isComplete };
}

export function useSequentialTyping(lines, speed = 30, lineDelay = 200) {
  const [displayedLines, setDisplayedLines] = useState([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [isAllComplete, setIsAllComplete] = useState(false);

  useEffect(() => {
    setDisplayedLines([]);
    setCurrentLineIndex(0);
    setIsAllComplete(false);
  }, [lines]);

  useEffect(() => {
    if (currentLineIndex >= lines.length) {
      setIsAllComplete(true);
      return;
    }

    const line = lines[currentLineIndex];
    let charIndex = 0;

    const interval = setInterval(() => {
      if (charIndex < line.length) {
        setDisplayedLines(prev => {
          const newLines = [...prev];
          newLines[currentLineIndex] = line.slice(0, charIndex + 1);
          return newLines;
        });
        charIndex++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          setCurrentLineIndex(prev => prev + 1);
        }, lineDelay);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [currentLineIndex, lines, speed, lineDelay]);

  return { displayedLines, isAllComplete, currentLineIndex };
}
