# YouTube Viral Moment Clipper

A full-stack web application that extracts 30-60 second viral clips from YouTube videos. Paste a YouTube URL, let AI detect the best moments, or manually select clips on an interactive timeline, then export directly to social platforms.

## Features

### Core Functionality
- **YouTube Video Analysis** - Paste any YouTube URL (standard, Shorts, embed links)
- **AI-Powered Viral Detection** - Analyzes transcripts for keywords, engagement patterns, and excitement signals
- **Frame-Accurate Timeline Editor** - Drag handles, keyboard shortcuts, preset durations (15s, 30s, 45s, 60s)
- **Multi-Aspect Ratio Export** - 9:16 (Shorts/Reels/TikTok), 16:9, 1:1, 4:5 with auto-crop
- **Auto-Captions** - Burned-in subtitles with karaoke-style animation options
- **Direct Platform Publishing** - YouTube Shorts, Instagram Reels, TikTok (API ready)
- **User Authentication** - JWT-based secure auth with registration/login
- **Clip History** - View, download, and manage all created clips

### Technical Highlights
- **Fastify Backend** - High-performance Node.js API with TypeScript
- **FFmpeg Processing** - Server-side video clipping with aspect ratio conversion
- **yt-dlp Integration** - Reliable YouTube video downloading and metadata extraction
- **Prisma + SQLite** - Type-safe database with easy migration to PostgreSQL
- **React + Vite Frontend** - Modern SPA with Tailwind CSS and Radix UI
- **Zustand State Management** - Lightweight global state with persistence
- **Background Job Queue** - BullMQ-style async processing for video operations

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Radix UI, Zustand, React Player |
| **Backend** | Fastify, TypeScript, Prisma ORM, SQLite |
| **Video Processing** | FFmpeg (fluent-ffmpeg), yt-dlp |
| **Auth** | JWT (jsonwebtoken), bcryptjs |
| **Queue** | Custom job queue with Prisma |
| **AI/ML** | Transcript analysis, keyword scoring (extensible for Whisper/GPT-4V) |

## Project Structure

```
clipper-app/
├── backend/                    # Fastify API server
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.ts        # JWT authentication
│   │   ├── routes/
│   │   │   ├── auth.ts        # Register, login, me
│   │   │   └── videos.ts      # Analyze, clips CRUD
│   │   ├── services/
│   │   │   ├── video.ts       # yt-dlp, FFmpeg operations
│   │   │   ├── ai.ts          # Viral moment detection
│   │   │   └── queue.ts       # Background job processing
│   │   ├── utils/
│   │   │   └── prisma.ts      # Prisma client singleton
│   │   ├── types/
│   │   │   └── index.ts       # TypeScript interfaces
│   │   └── server.ts          # App entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/                   # React + Vite application
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/            # Radix UI primitives (Button, Card, etc.)
│   │   │   ├── VideoPlayer.tsx
│   │   │   └── Timeline.tsx
│   │   ├── pages/
│   │   │   ├── Landing.tsx    # Home page with URL input
│   │   │   ├── Editor.tsx     # Video editor with timeline
│   │   │   ├── Clips.tsx      # Clip library/history
│   │   │   ├── Login.tsx
│   │   │   └── Register.tsx
│   │   ├── services/
│   │   │   └── api.ts         # Axios API client
│   │   ├── store/
│   │   │   └── index.ts       # Zustand store
│   │   ├── hooks/
│   │   │   └── use-toast.ts   # Toast notifications
│   │   ├── lib/
│   │   │   └── utils.ts       # Helpers (cn, time formatting, etc.)
│   │   ├── App.tsx            # Routing + providers
│   │   ├── main.tsx           # Entry point
│   │   └── index.css          # Tailwind + CSS variables
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── prompt.md                  # Product requirements document
└── README.md
```

## Prerequisites

- **Node.js** 18+ (recommended: 20+)
- **FFmpeg** installed and in PATH
  - Windows: `winget install Gyan.FFmpeg` or download from ffmpeg.org
  - macOS: `brew install ffmpeg`
  - Linux: `apt install ffmpeg` / `yum install ffmpeg`
- **Python** 3.8+ (for yt-dlp)
- **Git**

## Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/rahulramakrishnan3/YT-Clipping.git
cd YT-Clipping/clipper-app

# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

**Backend** (`backend/.env`):
```env
DATABASE_URL="file:./dev.db"
PORT=3001
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"
STORAGE_PATH="./storage"
UPLOADS_PATH="./uploads"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
YT_DLP_COOKIES_FILE=""  # Optional: for age-restricted videos
```

**Frontend** (optional, `frontend/.env`):
```env
VITE_API_URL=http://localhost:3001/api
```

### 3. Initialize Database

```bash
cd backend
npx prisma db push
npx prisma generate
```

### 4. Run Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
# Server runs on http://localhost:3001
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# App runs on http://localhost:3000
```

### 5. Open Application

Navigate to `http://localhost:3000` in your browser.

## Usage Guide

### Creating Your First Clip

1. **Landing Page** - Paste a YouTube URL (e.g., `https://youtube.com/watch?v=dQw4w9WgXcQ`)
2. **Analyze** - Click "Analyze Video" - the AI will fetch metadata and detect viral moments
3. **Editor** - Review detected moments (highlighted on timeline) or manually scrub to find your clip
4. **Select Clip** - Drag the start/end handles or click a viral moment to auto-select
5. **Customize** - Click "Settings" to choose aspect ratio (9:16 for Shorts), quality, captions
6. **Create** - Click "Create Clip" - processing happens in background
7. **Clips Page** - View status, download when ready, or share directly

### Keyboard Shortcuts (Timeline)
- `Space` - Play/Pause
- `←` / `→` - Seek ±5 seconds
- `Shift + ←` / `Shift + →` - Seek ±1 second
- `Home` / `End` - Jump to start/end

### Supported URL Formats
- `https://youtube.com/watch?v=VIDEO_ID`
- `https://youtu.be/VIDEO_ID`
- `https://youtube.com/shorts/VIDEO_ID`
- `https://youtube.com/embed/VIDEO_ID`

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Video Analysis
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze` | Start video analysis (body: `{ url }`) |
| GET | `/api/analyze/:jobId` | Poll analysis job status |

### Clips
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/clips` | Create new clip |
| GET | `/api/clips` | List user clips (query: page, pageSize, status) |
| GET | `/api/clips/:id` | Get clip details |
| DELETE | `/api/clips/:id` | Delete clip |

### Health Check
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health |

## Database Schema

```prisma
User {
  id, email, passwordHash, name, avatarUrl
  clips[], jobs[]
}

Video {
  id, youtubeId, url, title, duration
  thumbnailUrl, channelName, channelId, metadata
  clips[], jobs[]
}

Clip {
  id, userId, videoId, startTime, endTime, duration
  aspectRatio, title, description, status
  outputUrl, outputPath, thumbnailUrl, settings
  errorMessage
}

Job {
  id, userId, videoId, type, status, progress
  input, output, errorMessage
}
```

## Deployment

### Production Build

```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
# Serve dist/ with nginx, Vercel, Netlify, etc.
```

### Docker (Recommended for Production)

```dockerfile
# backend/Dockerfile
FROM node:20-alpine
RUN apk add --no-cache ffmpeg python3 make g++
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3001
CMD ["npm", "start"]
```

### Environment Variables (Production)

```env
# Backend
DATABASE_URL="postgresql://user:pass@host:5432/db?schema=public"
PORT=3001
NODE_ENV=production
FRONTEND_URL="https://yourdomain.com"
JWT_SECRET="secure-random-string-64-chars"
STORAGE_PATH="/data/storage"
UPLOADS_PATH="/data/uploads"

# Frontend
VITE_API_URL=https://api.yourdomain.com/api
```

### Reverse Proxy (Nginx Example)

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /var/www/clipper/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Static files (clips, thumbnails)
    location /storage/ {
        alias /data/storage/;
        expires 30d;
    }
}
```

## Extending the Application

### Adding Whisper Transcription

```typescript
// backend/src/services/ai.ts
import { spawn } from 'child_process'

async function transcribeWithWhisper(videoPath: string): Promise<TranscriptSegment[]> {
  // Use whisper.cpp or OpenAI Whisper API
  // Return segments with { text, start, duration }
}
```

### Adding GPT-4V Visual Analysis

```typescript
// backend/src/services/ai.ts
import OpenAI from 'openai'

async function analyzeFramesWithGPT4V(frames: Buffer[]): Promise<ViralMoment[]> {
  const openai = new OpenAI()
  const response = await openai.chat.completions.create({
    model: "gpt-4-vision-preview",
    messages: [{
      role: "user",
      content: [
        { type: "text", text: "Analyze these frames for viral moments..." },
        ...frames.map(f => ({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${f.toString('base64')}` }}))
      ]
    }],
    max_tokens: 1000
  })
  // Parse and return moments
}
```

### Adding Platform Publishing

```typescript
// backend/src/services/publish.ts
async function publishToYouTubeShorts(clipPath: string, metadata: ClipMetadata) {
  // Use YouTube Data API v3 with OAuth2
  // Upload video with shorts hashtag
}

async function publishToTikTok(clipPath: string, metadata: ClipMetadata) {
  // Use TikTok Creator API
}
```

## Troubleshooting

### Common Issues

**FFmpeg not found:**
```bash
# Verify installation
ffmpeg -version
# Add to PATH if needed
```

**yt-dlp fails on age-restricted videos:**
```bash
# Export cookies from browser
# Set YT_DLP_COOKIES_FILE=/path/to/cookies.txt
```

**Database locked (SQLite):**
```bash
# Only one process can write at a time
# Use PostgreSQL for production
```

**CORS errors:**
```bash
# Ensure FRONTEND_URL matches your frontend origin exactly
# Include protocol (http:// or https://)
```

**Out of memory during FFmpeg processing:**
```bash
# Limit concurrent jobs
# Use -preset ultrafast for faster, lower quality
# Add swap space on server
```

## Performance Optimization

1. **Enable GPU Acceleration** - Use `-c:v h264_nvenc` (NVIDIA) or `-c:v h264_videotoolbox` (macOS)
2. **Use Object Storage** - S3/R2 for clip storage instead of local filesystem
3. **Redis Queue** - Replace in-memory queue with BullMQ + Redis for scaling
4. **CDN** - Serve clips/thumbnails via CloudFront/Cloudflare
5. **Database Indexing** - Add indexes on frequently queried fields

## Security Considerations

- **Rate Limiting** - Add `@fastify/rate-limit` to prevent abuse
- **Input Validation** - All inputs validated with Zod schemas
- **JWT Security** - Use strong secrets, rotate periodically
- **File Upload Limits** - Multipart size limited to 50MB
- **CORS** - Configured for specific frontend origin only
- **Helmet** - Add `@fastify/helmet` for security headers

## Roadmap

- [ ] **Phase 1 (MVP)** ✅ - Core clipping, manual selection, basic export
- [ ] **Phase 2** - Whisper transcription, GPT-4V analysis, auto-reframe (9:16)
- [ ] **Phase 3** - Direct publishing to YouTube/TikTok/Instagram APIs
- [ ] **Phase 4** - Team workspaces, analytics dashboard, webhook integrations
- [ ] **Phase 5** - Mobile app (React Native), browser extension

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

MIT License - see LICENSE file for details.

## Support

- **Issues**: [GitHub Issues](https://github.com/rahulramakrishnan3/YT-Clipping/issues)
- **Discussions**: [GitHub Discussions](https://github.com/rahulramakrishnan3/YT-Clipping/discussions)

---

Built with ❤️ for content creators who want to clip viral moments effortlessly.