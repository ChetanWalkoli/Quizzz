export const ASCII_LOGO = `
 ██████╗ ██╗   ██╗██╗███████╗███████╗ ██████╗ ██████╗  ██████╗ ███████╗
██╔═══██╗██║   ██║██║╚══███╔╝██╔════╝██╔═══██╗██╔══██╗██╔════╝ ██╔════╝
██║   ██║██║   ██║██║  ███╔╝ █████╗  ██║   ██║██████╔╝██║  ███╗█████╗  
██║▄▄ ██║██║   ██║██║ ███╔╝  ██╔══╝  ██║   ██║██╔══██╗██║   ██║██╔══╝  
╚██████╔╝╚██████╔╝██║███████╗██║     ╚██████╔╝██║  ██║╚██████╔╝███████╗
 ╚══▀▀═╝  ╚═════╝ ╚═╝╚══════╝╚═╝      ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚══════╝`;

export const ASCII_DIVIDER = '═══════════════════════════════════════════════════════════════════';
export const ASCII_DIVIDER_THIN = '───────────────────────────────────────────────────────────────────';

export const BOOT_SEQUENCE = [
  '[BOOT] Initializing QUIZFORGE AI v1.0.0...',
  '[BOOT] Loading neural network modules...',
  '[BOOT] Connecting to knowledge database...',
  '[BOOT] Calibrating difficulty engine...',
  '[BOOT] AI quiz generator: ONLINE',
  '[BOOT] Authentication system: ACTIVE',
  '[BOOT] Leaderboard service: READY',
  '[BOOT] System ready. Awaiting user input...',
];

export const DIFFICULTY_LABELS = {
  easy: { label: 'EASY', color: 'text-terminal-primary', icon: '◆' },
  medium: { label: 'MEDIUM', color: 'text-terminal-secondary', icon: '◆◆' },
  hard: { label: 'HARD', color: 'text-terminal-error', icon: '◆◆◆' },
};

export const XP_PER_LEVEL = 500;

export const NAV_ITEMS = [
  { label: '~/home', href: '/', shortcut: 'H' },
  { label: '~/generate', href: '/quiz/generate', shortcut: 'G' },
  { label: '~/dashboard', href: '/dashboard', shortcut: 'D' },
  { label: '~/leaderboard', href: '/leaderboard', shortcut: 'L' },
  { label: '~/profile', href: '/profile', shortcut: 'P' },
];
