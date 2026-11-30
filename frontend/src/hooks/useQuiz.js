'use client';
import { useState, useCallback } from 'react';
import { quizAPI, attemptAPI } from '@/lib/api';

export function useQuiz() {
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const generateQuiz = useCallback(async (options) => {
    setLoading(true);
    setError(null);
    try {
      const response = await quizAPI.generate(options);
      setQuiz(response.data);
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const loadQuiz = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      const response = await quizAPI.getById(id);
      setQuiz(response.data);
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const startAttempt = useCallback(async (quizId) => {
    try {
      const response = await attemptAPI.start(quizId);
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  const submitAnswer = useCallback(async (attemptId, answerData) => {
    try {
      const response = await attemptAPI.submitAnswer(attemptId, answerData);
      return response.data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  return {
    quiz,
    loading,
    error,
    generateQuiz,
    loadQuiz,
    startAttempt,
    submitAnswer,
    setQuiz,
    setError,
  };
}
