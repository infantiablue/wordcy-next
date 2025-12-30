# Wordcy Architecture Plan: Full Railway Deployment

## Decision Summary

**Recommendation:** Deploy everything on Railway with Cloudflare R2 for storage

| Approach | Effort | Verdict |
|----------|--------|---------|
| **Full Railway (Chosen)** | 40-50 hrs | Single platform, unified billing, full control |
| Hybrid (Supabase + Railway) | 25-35 hrs | Faster start, but split infrastructure |
| Full Python Migration | 60-80+ hrs | Too expensive for no user benefit |

---

## Current State → Target State

| Component | Current (Supabase) | Target (Railway) | Status |
|-----------|-------------------|------------------|--------|
| Frontend | Next.js 15 on Vercel | Next.js 15 on Railway | 🔄 To migrate |
| Database | Supabase PostgreSQL | Railway PostgreSQL + pgvector | 🔄 To migrate |
| Auth | Supabase OAuth | Auth.js v5 + PostgreSQL adapter | 🔄 To migrate |
| Storage | Supabase Storage | Cloudflare R2 | 🔄 To migrate |
| Python Backend | Not yet | Railway | ⬜ New |
| Background Jobs | Not yet | Railway Redis + Celery | ⬜ New |

---

## Target Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│                      RAILWAY PROJECT                         │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │   Next.js    │  │    Python    │  │  PostgreSQL  │       │
│  │   Frontend   │  │   Backend    │  │  (pgvector)  │       │
│  │              │  │              │  │              │       │
│  │ - Pages      │  │ - Crawling   │  │ - App tables │       │
│  │ - Auth.js    │  │ - ML/AI      │  │ - Auth tables│       │
│  │ - API routes │  │ - Celery     │  │ - Vectors    │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│         │                 │                   ▲              │
│         └─────────────────┴───────────────────┘              │
│                                                              │
│  ┌──────────────┐                                           │
│  │    Redis     │                                           │
│  │  (sessions   │                                           │
│  │   + queues)  │                                           │
│  └──────────────┘                                           │
└─────────────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────┐
│                    CLOUDFLARE R2                             │
│              Object Storage (S3-compatible)                  │
│         Avatars │ Book Covers │ Static Assets               │
└─────────────────────────────────────────────────────────────┘
```

---

## Implementation Progress

### Phase 0: Infrastructure Setup (Railway + Auth + Storage)

| Task | Status | Notes |
|------|--------|-------|
| Create Railway project | ⬜ Pending | |
| Deploy PostgreSQL with pgvector | ⬜ Pending | Use pgvector-pg17 template |
| Run `CREATE EXTENSION vector;` | ⬜ Pending | Enable vector extension |
| Deploy Redis | ⬜ Pending | For sessions + Celery queues |
| Set up Auth.js v5 in Next.js | ⬜ Pending | Replace Supabase Auth |
| Create database schema | ⬜ Pending | profiles, books, quotes, auth tables |
| Configure OAuth providers | ⬜ Pending | Google, Twitter in Auth.js |
| Create Cloudflare R2 bucket | ⬜ Pending | wordcy-storage |
| Set up R2 upload utility | ⬜ Pending | @aws-sdk/client-s3 |
| Deploy Next.js to Railway | ⬜ Pending | |
| Update environment variables | ⬜ Pending | |

### Phase 1: Python Service Setup

| Task | Status | Notes |
|------|--------|-------|
| Create `/python-backend` folder structure | ⬜ Pending | |
| Set up FastAPI with health endpoint | ⬜ Pending | |
| Create Dockerfile | ⬜ Pending | |
| Create railway.toml | ⬜ Pending | |
| Deploy to Railway | ⬜ Pending | |
| Connect to PostgreSQL | ⬜ Pending | Test read/write |

### Phase 2: Web Crawling

| Task | Status | Notes |
|------|--------|-------|
| Create base crawler class | ⬜ Pending | Rate limiting, error handling |
| Implement Goodreads scraper | ⬜ Pending | Quote pages, book pages |
| Add crawl API endpoint | ⬜ Pending | POST /crawl |
| Store results in `crawled_quotes` | ⬜ Pending | |
| Admin UI for triggering crawls | ⬜ Pending | In Next.js |

### Phase 3: Background Jobs

| Task | Status | Notes |
|------|--------|-------|
| Configure Celery with Redis | ⬜ Pending | |
| Create scheduled crawl tasks | ⬜ Pending | |
| Add job status tracking | ⬜ Pending | |
| Create jobs dashboard | ⬜ Pending | Optional |

### Phase 4: ML/AI Features

| Task | Status | Notes |
|------|--------|-------|
| Generate quote embeddings | ⬜ Pending | OpenAI or sentence-transformers |
| Create embeddings column | ⬜ Pending | Migration with vector type |
| Implement similarity search | ⬜ Pending | Vector query |
| Build recommendation endpoint | ⬜ Pending | GET /recommendations |
| Display in frontend | ⬜ Pending | Explore page |

### Phase 5: Integration & Polish

| Task | Status | Notes |
|------|--------|-------|
| Next.js API routes to Python | ⬜ Pending | Proxy endpoints |
| Error handling & retries | ⬜ Pending | |
| Logging & monitoring | ⬜ Pending | |
| Documentation | ⬜ Pending | |

---

## Repository Structure

```text
/wordcy
├── app/                        # Next.js pages
├── components/                 # React components
├── lib/
│   ├── db.js                   # PostgreSQL client (pg or Drizzle)
│   ├── auth.js                 # Auth.js configuration
│   └── r2.js                   # Cloudflare R2 client
├── auth.ts                     # Auth.js v5 config (root)
│
├── python-backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py             # FastAPI entrypoint
│   │   ├── config.py           # Environment config
│   │   ├── crawlers/
│   │   │   ├── __init__.py
│   │   │   ├── base.py         # Abstract crawler
│   │   │   └── goodreads.py    # Goodreads scraper
│   │   ├── ml/
│   │   │   ├── __init__.py
│   │   │   ├── embeddings.py   # Generate embeddings
│   │   │   └── recommend.py    # Recommendation engine
│   │   ├── tasks/
│   │   │   ├── __init__.py
│   │   │   └── worker.py       # Celery tasks
│   │   └── db/
│   │       ├── __init__.py
│   │       └── postgres.py     # PostgreSQL client
│   ├── requirements.txt
│   ├── Dockerfile
│   └── railway.toml
│
├── package.json
├── next.config.js
└── .env.local
```

---

## Database Schema

### Auth.js Tables (auto-created by adapter)

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  "emailVerified" TIMESTAMPTZ,
  image TEXT
);

-- Accounts table (OAuth providers)
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(255) NOT NULL,
  provider VARCHAR(255) NOT NULL,
  "providerAccountId" VARCHAR(255) NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type VARCHAR(255),
  scope VARCHAR(255),
  id_token TEXT,
  session_state VARCHAR(255),
  UNIQUE(provider, "providerAccountId")
);

-- Sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "sessionToken" VARCHAR(255) NOT NULL UNIQUE,
  "userId" UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires TIMESTAMPTZ NOT NULL
);

-- Verification tokens
CREATE TABLE verification_tokens (
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL UNIQUE,
  expires TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (identifier, token)
);
```

### Application Tables

```sql
-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- User profiles (extends auth users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  username VARCHAR(50) UNIQUE,
  avatar_url TEXT,
  display_font VARCHAR(100) DEFAULT 'Inter',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Books
CREATE TABLE books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  isbn VARCHAR(20) UNIQUE,
  title VARCHAR(500) NOT NULL,
  author VARCHAR(500),
  cover_url TEXT,
  thumbnail_url TEXT,
  google_books_id VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quotes
CREATE TABLE quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES books(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  page_number INTEGER,
  is_public BOOLEAN DEFAULT false,
  embedding vector(1536),  -- For similarity search
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crawled quotes (for discovery)
CREATE TABLE crawled_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  author VARCHAR(500),
  book_title VARCHAR(500),
  category VARCHAR(100),
  source_url TEXT,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_quotes_user_id ON quotes(user_id);
CREATE INDEX idx_quotes_book_id ON quotes(book_id);
CREATE INDEX idx_crawled_quotes_category ON crawled_quotes(category);
CREATE INDEX idx_crawled_quotes_author ON crawled_quotes(author);
```

---

## Deployment Configuration

### Services (All on Railway)

| Service | Type | Trigger |
|---------|------|---------|
| Next.js | Web Service | Push to main |
| Python API | Web Service | Push to main |
| PostgreSQL | Database | pgvector-pg17 template |
| Redis | Database | Railway Redis template |

### Environment Variables

```env
# Database (Railway provides)
DATABASE_URL=postgresql://user:pass@host:5432/railway

# Auth.js
AUTH_SECRET=<generate-with-openssl-rand-base64-32>
AUTH_URL=https://wordcy.railway.app

# OAuth Providers
AUTH_GOOGLE_ID=<google-client-id>
AUTH_GOOGLE_SECRET=<google-client-secret>
AUTH_TWITTER_ID=<twitter-client-id>
AUTH_TWITTER_SECRET=<twitter-client-secret>

# Cloudflare R2
R2_ACCOUNT_ID=<cloudflare-account-id>
R2_ACCESS_KEY_ID=<r2-access-key>
R2_SECRET_ACCESS_KEY=<r2-secret-key>
R2_BUCKET_NAME=wordcy-storage
R2_PUBLIC_URL=https://pub-xxx.r2.dev

# Python Service
PYTHON_API_URL=https://wordcy-api.railway.app
PYTHON_API_KEY=<generate-secure-key>

# AI/ML
OPENAI_API_KEY=sk-...

# Redis (Railway provides)
REDIS_URL=redis://default:pass@host:6379
```

### Railway Config Files

**Next.js** (`railway.toml` in root):

```toml
[build]
builder = "nixpacks"

[deploy]
startCommand = "npm run start"
healthcheckPath = "/"
restartPolicyType = "on_failure"
```

**Python** (`python-backend/railway.toml`):

```toml
[build]
builder = "dockerfile"
dockerfilePath = "Dockerfile"

[deploy]
startCommand = "uvicorn app.main:app --host 0.0.0.0 --port $PORT"
healthcheckPath = "/health"
restartPolicyType = "on_failure"
restartPolicyMaxRetries = 3
```

---

## Auth.js Configuration

**`auth.ts`** (root of Next.js app):

```typescript
import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Twitter from "next-auth/providers/twitter"
import PostgresAdapter from "@auth/pg-adapter"
import { Pool } from "pg"

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PostgresAdapter(pool),
  providers: [
    Google,
    Twitter,
  ],
  callbacks: {
    session({ session, user }) {
      session.user.id = user.id
      return session
    },
  },
})
```

---

## Cloudflare R2 Setup

**`lib/r2.js`**:

```javascript
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3"

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
})

export async function uploadFile(key, body, contentType) {
  await r2.send(new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
    Body: body,
    ContentType: contentType,
  }))
  return `${process.env.R2_PUBLIC_URL}/${key}`
}

export async function deleteFile(key) {
  await r2.send(new DeleteObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: key,
  }))
}
```

---

## Cost Estimate

| Service | Monthly Cost |
|---------|-------------|
| Railway (Next.js) | ~$5-10 |
| Railway (Python + Celery) | ~$5-10 |
| Railway (PostgreSQL) | ~$5-10 |
| Railway (Redis) | ~$3-5 |
| Cloudflare R2 | ~$0-5 (10GB free, then $0.015/GB) |
| OpenAI API | ~$5-20 (usage-based) |
| **Total** | **~$25-60/month** |

---

## Next Action

Start with Phase 0, Task 1: Create Railway project and deploy PostgreSQL with pgvector.

```bash
# 1. Go to railway.com and create new project
# 2. Add PostgreSQL service using pgvector-pg17 template
# 3. Connect and run:
psql $DATABASE_URL -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

---

## References

- [Railway PostgreSQL pgvector](https://railway.com/deploy/postgres-with-pgvector-engine)
- [Auth.js PostgreSQL Adapter](https://authjs.dev/getting-started/adapters/pg)
- [Auth.js v5 Migration Guide](https://authjs.dev/getting-started/migrating-to-v5)
- [Cloudflare R2 Documentation](https://developers.cloudflare.com/r2/)
- [Railway vs Cloudflare Architecture](https://blog.railway.com/p/railway-vs-cloudflare-how-their-architectures-differ-and-when-to-use-each)
