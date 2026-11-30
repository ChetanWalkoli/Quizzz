'use client';
import { useState, useRef, useEffect } from 'react';

export default function CommandInput({
  onSubmit,
  placeholder = 'type a command...',
  prefix = 'user@quizforge:~$',
  disabled = false,
  autoFocus = true,
  value: controlledValue,
  onChange: controlledOnChange,
}) {
  const [localValue, setLocalValue] = useState('');
  const inputRef = useRef(null);
  
  const value = controlledValue !== undefined ? controlledValue : localValue;
  const setValue = controlledOnChange || setLocalValue;

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (value.trim() && onSubmit) {
      onSubmit(value.trim());
      if (!controlledOnChange) {
        setLocalValue('');
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  return (
    <div 
      className="flex items-center gap-2 bg-terminal-bg border border-terminal-border p-3 cursor-text"
      onClick={() => inputRef.current?.focus()}
    >
      <span className="text-terminal-primary text-sm text-glow whitespace-nowrap select-none">
        {prefix}
      </span>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        className="terminal-input flex-1"
        autoComplete="off"
        spellCheck={false}
      />
      <span className="text-terminal-primary cursor-blink select-none">█</span>
    </div>
  );
}
