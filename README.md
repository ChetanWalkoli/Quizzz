# 🧠 QUIZFORGE AI – TERMINAL EDITION

> A hacker-style, AI-powered quiz generation and learning system.
> Built with Next.js, Express, MongoDB, and OpenAI.

```
 ██████╗ ██╗   ██╗██╗███████╗███████╗ ██████╗ ██████╗  ██████╗ ███████╗
██╔═══██╗██║   ██║██║╚══███╔╝██╔════╝██╔═══██╗██╔══██╗██╔════╝ ██╔════╝
██║   ██║██║   ██║██║  ███╔╝ █████╗  ██║   ██║██████╔╝██║  ███╗█████╗  
██║▄▄ ██║██║   ██║██║ ███╔╝  ██╔══╝  ██║   ██║██╔══██╗██║   ██║██╔══╝  
╚██████╔╝╚██████╔╝██║███████╗██║     ╚██████╔╝██║  ██║╚██████╔╝███████╗
 ╚══▀▀═╝  ╚═════╝ ╚═╝╚══════╝╚═╝      ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚══════╝
```

---

## ⚡ Features

- **AI Quiz Generation** – Generate MCQs from any topic using GPT-4o
- **Adaptive Difficulty** – System adjusts based on your performance
- **Terminal Aesthetic** – Full hacker/CLI-style UI with neon green on black
- **Gamification** – XP points, levels, streaks, and leaderboards
- **Timed Quizzes** – Per-question timers with keyboard navigation
- **Performance Analytics** – Accuracy tracking, weak area analysis
- **Quiz Sharing** – Share quizzes via unique codes and public links
- **JWT Authentication** – Secure login and registration system

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), Tailwind CSS 3, Framer Motion |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose ODM |
| AI | OpenAI GPT-4o-mini |
| Auth | JWT (JSON Web Tokens) |
| Font | JetBrains Mono |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- OpenAI API key

### 1. Clone and Install

```bash
# Backend
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, and OpenAI API key

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

Edit `backend/.env`:

```
PORT=5000
MONGODB_URI=mongodb+srv://your-connection-string
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
OPENAI_API_KEY=sk-your-api-key
FRONTEND_URL=http://localhost:3000
```

### 3. Start Development Servers

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### 4. Open in Browser

Navigate to `http://localhost:3000`

---

## 📂 Project Structure

```
Quizzz/
├── frontend/              # Next.js App
│   ├── src/
│   │   ├── app/           # Pages (App Router)
│   │   ├── components/    # Reusable components
│   │   │   ├── terminal/  # Terminal UI components
│   │   │   ├── quiz/      # Quiz-specific components
│   │   │   ├── layout/    # Navbar, Footer
│   │   │   └── ui/        # Generic UI components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── lib/           # API client, constants
│   │   └── context/       # Auth context
│   ├── tailwind.config.js # Terminal theme config
│   └── package.json
│
├── backend/               # Express API
│   ├── src/
│   │   ├── server.js      # Entry point
│   │   ├── config/        # Database config
│   │   ├── models/        # Mongoose schemas
│   │   ├── routes/        # API routes
│   │   ├── controllers/   # Route handlers
│   │   ├── services/      # AI & quiz services
│   │   ├── middleware/     # JWT auth
│   │   └── utils/         # Helpers
│   └── package.json
│
└── README.md
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user profile |

### Quiz
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/quiz/generate` | AI-generate a quiz |
| GET | `/api/quiz/public` | List public quizzes |
| GET | `/api/quiz/my` | List user's quizzes |
| GET | `/api/quiz/:id` | Get quiz by ID |
| GET | `/api/quiz/share/:code` | Get quiz by share code |

### Attempts
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/attempt/start` | Start a quiz attempt |
| PUT | `/api/attempt/:id/answer` | Submit an answer |
| GET | `/api/attempt/:id/results` | Get attempt results |
| GET | `/api/attempt/history` | Get attempt history |

### Leaderboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leaderboard` | Global leaderboard |
| GET | `/api/leaderboard/:quizId` | Quiz-specific leaderboard |

---

## 🎨 Design System

### Color Palette
- **Background:** `#0a0a0a`
- **Primary (Neon Green):** `#33ff00`
- **Secondary (Amber):** `#ffb000`
- **Muted:** `#1f521f`
- **Error:** `#ff3333`
- **Cyan:** `#00ffff`

### Typography
- **Font:** JetBrains Mono (monospace only)
- **Glow Effect:** `text-shadow: 0 0 5px rgba(51,255,0,0.5)`

### UI Rules
- Border radius: 0 (always)
- No shadows (except glow effects)
- ASCII-style borders and decorations
- Terminal-style buttons: `[ ACTION ]`
- Progress bars: `[████████░░░░] 67%`

---

## 🚢 Deployment

### Frontend (Vercel)
```bash
cd frontend
npx vercel
```

### Backend (Render/Railway)
1. Push backend to GitHub
2. Connect to Render or Railway
3. Set environment variables
4. Deploy

### Database (MongoDB Atlas)
1. Create a cluster at mongodb.com/atlas
2. Get connection string
3. Add to `.env`

---

## 📜 License

MIT License – Do whatever you want with it.

---

**Built with ⚡ by QuizForge Team**
