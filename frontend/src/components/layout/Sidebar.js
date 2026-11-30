'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const sidebarItems = [
  { icon: '⌂', label: 'Home', href: '/', shortcut: 'Ctrl+H' },
  { icon: '⚡', label: 'Generate', href: '/quiz/generate', shortcut: 'Ctrl+G' },
  { icon: '◨', label: 'Dashboard', href: '/dashboard', shortcut: 'Ctrl+D' },
  { icon: '▤', label: 'Leaderboard', href: '/leaderboard', shortcut: 'Ctrl+L' },
  { icon: '◉', label: 'Profile', href: '/profile', shortcut: 'Ctrl+P' },
];

export default function Sidebar({ isOpen = false, onClose }) {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 z-40"
          />

          {/* Sidebar panel */}
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: 'tween', duration: 0.2 }}
            className="fixed top-0 left-0 h-full w-[280px] bg-terminal-bg border-r border-terminal-border z-50"
          >
            {/* Header */}
            <div className="border-b border-terminal-border p-4 flex items-center justify-between">
              <div>
                <span className="text-terminal-primary text-sm font-bold text-glow">QUIZFORGE</span>
                <span className="text-terminal-secondary text-xs ml-1">AI</span>
              </div>
              <button
                onClick={onClose}
                className="text-terminal-error text-xs hover:text-terminal-error/80"
              >
                [×]
              </button>
            </div>

            {/* User info */}
            {isAuthenticated && user && (
              <div className="border-b border-terminal-border p-4">
                <div className="text-terminal-primary text-xs text-glow mb-1">
                  user@quizforge:~$
                </div>
                <div className="text-terminal-secondary text-xs">
                  {user.username} | LVL {user.level} | XP {user.xp}
                </div>
              </div>
            )}

            {/* Navigation */}
            <nav className="p-2">
              <div className="text-terminal-text-dim text-[10px] px-2 py-1 mb-1">
                NAVIGATION
              </div>
              {sidebarItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`
                      flex items-center gap-3 px-3 py-2 text-xs transition-all
                      ${isActive
                        ? 'text-terminal-primary text-glow bg-terminal-primary/5 border-l-2 border-terminal-primary'
                        : 'text-terminal-text-mid hover:text-terminal-primary hover:bg-terminal-primary/5 border-l-2 border-transparent'
                      }
                    `}
                  >
                    <span className="text-base">{item.icon}</span>
                    <span className="flex-1">{item.label}</span>
                    <span className="text-terminal-text-dim text-[10px]">{item.shortcut}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 border-t border-terminal-border p-3">
              <div className="text-terminal-text-dim text-[10px]">
                QUIZFORGE AI v1.0.0
              </div>
              <div className="text-terminal-muted text-[10px]">
                Terminal Edition
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
