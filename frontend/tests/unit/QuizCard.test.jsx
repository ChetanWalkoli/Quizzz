import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import QuizCard from '@/components/quiz/QuizCard';

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

describe('QuizCard Component', () => {
  const sampleQuestion = {
    question: 'Which HTTP status code means Unauthorized?',
    options: ['200', '401', '404', '500'],
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders question, options, and calls onAnswer on selection', () => {
    const onAnswer = vi.fn();
    render(
      <QuizCard
        question={sampleQuestion}
        questionIndex={0}
        totalQuestions={3}
        onAnswer={onAnswer}
        timePerQuestion={30}
      />
    );

    expect(screen.getByText(sampleQuestion.question)).toBeInTheDocument();
    fireEvent.click(screen.getByText('401'));
    expect(onAnswer).toHaveBeenCalledWith(1, 0);
  });

  it('auto-submits -1 once when timer reaches 0', () => {
    const onAnswer = vi.fn();
    render(
      <QuizCard
        question={sampleQuestion}
        questionIndex={0}
        totalQuestions={3}
        onAnswer={onAnswer}
        timePerQuestion={3}
      />
    );

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(-1, 3);
  });

  it('displays explanation when answered and showExplanation is true', () => {
    render(
      <QuizCard
        question={sampleQuestion}
        questionIndex={0}
        totalQuestions={3}
        onAnswer={vi.fn()}
        isAnswered={true}
        selectedAnswer={1}
        correctAnswer={1}
        showExplanation={true}
        explanation="401 indicates missing or invalid authentication."
      />
    );

    expect(screen.getByText('[EXPLANATION]')).toBeInTheDocument();
    expect(screen.getByText('401 indicates missing or invalid authentication.')).toBeInTheDocument();
  });
});
