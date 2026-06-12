# CareerPilot AI — Smart Job Application Tracker

A full-stack job application tracker built for students and developers. Track applications, store your resume on S3, and use Gemini AI to get resume match scores and improvement suggestions.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React 18, Plain CSS |
| Backend | AWS Lambda (Node.js 18), API Gateway |
| Database | AWS DynamoDB |
| File Storage | AWS S3 |
| AI | Google Gemini 1.5 Flash |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| Deployment | AWS SAM (Serverless Application Model) |

---

## Project Structure

```
CareerPilot-AI/
├── frontend/
│   ├── components/
│   │   ├── ApplicationForm.js   # Add/edit modal
│   │   ├── Layout.js            # Sidebar + header shell
│   │   ├── ProtectedRoute.js    # Auth guard
│   │   └── StatusBadge.js       # Coloured status pill
│   ├── pages/
│   │   ├── index.js             # Redirect to dashboard/login
│   │   ├── login.js             # Sign-in page
│   │   ├── register.js          # Sign-up page
│   │   ├── dashboard.js         # Overview + stat cards
│   │   ├── applications.js      # Full CRUD table
│   │   ├── resume.js            # S3 upload/view
│   │   ├── ai-analyzer.js       # Gemini AI analysis
│   │   ├── analytics.js         # Charts & insights
│   │   ├── profile.js           # User settings
│   │   └── 404.js
│   ├── services/
│   │   ├── api.js               # All API calls
│   │   └── auth.js              # Auth context + hooks
│   ├── styles/
│   │   └── globals.css          # All styles (no Tailwind)
│   ├── .env.example
│   ├── next.config.js
│   └── package.json
│
├── backend/
│   ├── lambda/
│   │   ├── auth.js              # Register, login, profile, JWT authorizer
│   │   ├── applications.js      # Full CRUD for job applications
│   │   ├── resume.js            # S3 presigned URL upload/download
│   │   └── aiAnalyzer.js        # Gemini API integration
│   ├── template.yaml            # AWS SAM deployment template
│   └── package.json
│
└── README.md
```

---

## Prerequisites

- Node.js 18+
- AWS CLI configured (`aws configure`)
- AWS SAM CLI installed ([install guide](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html))
- Google Gemini API key ([get one free](https://aistudio.google.com/app/apikey))

---

## Backend Setup (AWS)

### Step 1 — Install dependencies

```bash
cd backend
npm install
```

### Step 2 — Build & deploy with SAM

```bash
sam build
sam deploy --guided
```

During guided deploy, you'll be prompted for:

| Parameter | Description |
|-----------|-------------|
| `JwtSecret` | Any long random string (min 32 chars). E.g. `openssl rand -hex 32` |
| `GeminiApiKey` | Your Google Gemini API key |
| `FrontendUrl` | Your frontend URL (use `*` for development) |
| Stack Name | e.g. `careerpilot-ai` |
| Region | e.g. `ap-south-1` (Mumbai) |

### Step 3 — Note the API URL

After deploy, SAM will output:

```
Outputs:
  ApiUrl: https://xxxxxxxxxx.execute-api.ap-south-1.amazonaws.com/prod
```

Copy this URL — you'll need it for the frontend.

### Step 4 — S3 CORS (if needed)

If you're uploading directly from the browser, ensure the S3 bucket allows CORS. SAM template already sets this up, but if you need to set it manually:

```json
[{
  "AllowedHeaders": ["*"],
  "AllowedMethods": ["GET", "PUT"],
  "AllowedOrigins": ["https://your-frontend-domain.com"],
  "MaxAgeSeconds": 3000
}]
```

---

## Frontend Setup

### Step 1 — Install dependencies

```bash
cd frontend
npm install
```

### Step 2 — Create environment file

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_API_URL=https://xxxxxxxxxx.execute-api.ap-south-1.amazonaws.com/prod
```

### Step 3 — Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Step 4 — Build for production

```bash
npm run build
npm start
```

---

## Deployment Options

### Frontend — Vercel (Recommended)

```bash
npm install -g vercel
cd frontend
vercel
```

Set the environment variable `NEXT_PUBLIC_API_URL` in Vercel dashboard → Settings → Environment Variables.

### Frontend — AWS Amplify

1. Push code to GitHub
2. Go to AWS Amplify → New App → Host Web App
3. Connect your repo
4. Add environment variable `NEXT_PUBLIC_API_URL`
5. Deploy

---

## API Endpoints

All endpoints except `/auth/register` and `/auth/login` require:
```
Authorization: Bearer <jwt_token>
```

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Sign in, returns JWT |
| GET | `/auth/profile` | Get current user |
| PUT | `/auth/profile` | Update name |

### Applications
| Method | Path | Description |
|--------|------|-------------|
| GET | `/applications` | List all (supports `?status=` `?search=`) |
| POST | `/applications` | Create new |
| GET | `/applications/{id}` | Get one |
| PUT | `/applications/{id}` | Update |
| DELETE | `/applications/{id}` | Delete |

### Resume
| Method | Path | Description |
|--------|------|-------------|
| POST | `/resume/upload-url` | Get presigned S3 PUT URL |
| POST | `/resume/confirm` | Confirm upload, save URL |
| GET | `/resume` | Get presigned view URL |
| DELETE | `/resume` | Delete from S3 |

### AI
| Method | Path | Description |
|--------|------|-------------|
| POST | `/ai/analyze` | Analyze resume vs job description |

---

## DynamoDB Tables

### CareerPilot-Users
| Attribute | Type | Notes |
|-----------|------|-------|
| userId | String (PK) | UUID |
| name | String | |
| email | String | GSI: email-index |
| passwordHash | String | bcrypt hash |
| resumeURL | String | S3 public URL |
| resumeKey | String | S3 object key |
| createdAt | String | ISO timestamp |

### CareerPilot-Applications
| Attribute | Type | Notes |
|-----------|------|-------|
| applicationId | String (PK) | UUID |
| userId | String | GSI: userId-index |
| company | String | |
| role | String | |
| description | String | |
| jobUrl | String | |
| appliedDate | String | YYYY-MM-DD |
| status | String | Applied / Interview / Selected / Rejected |
| notes | String | |
| createdAt | String | ISO timestamp |

---

## Features

- **Authentication** — Register, login, JWT with 7-day expiry, protected routes
- **Dashboard** — Stat cards (total, applied, interview, selected, rejected) + recent apps
- **Applications** — Add, view, edit, delete, inline status change, search & filter
- **Resume** — Drag-and-drop PDF upload → S3 presigned URL → confirm flow
- **AI Analyzer** — Gemini 1.5 Flash returns match %, ATS score, missing skills, keywords, improvements
- **Analytics** — Donut chart, monthly bar chart, funnel chart, auto-generated insights
- **Profile** — Edit name, view account info

---

## Environment Variables

### Backend (SAM Parameters → Lambda env vars)
| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Secret for signing JWTs |
| `GEMINI_API_KEY` | Google Gemini API key |
| `FRONTEND_URL` | CORS allowed origin |
| `USERS_TABLE` | DynamoDB users table name |
| `APPLICATIONS_TABLE` | DynamoDB applications table name |
| `RESUME_BUCKET` | S3 bucket name |

### Frontend
| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | API Gateway base URL |

---

## Local Development with SAM

To test Lambda functions locally:

```bash
cd backend
sam local start-api --env-vars env.json
```

Create `env.json`:
```json
{
  "AuthFunction": {
    "JWT_SECRET": "your-dev-secret-min-32-chars-here",
    "USERS_TABLE": "CareerPilot-Users",
    "FRONTEND_URL": "http://localhost:3000"
  },
  "ApplicationsFunction": {
    "APPLICATIONS_TABLE": "CareerPilot-Applications"
  },
  "AiAnalyzerFunction": {
    "GEMINI_API_KEY": "your-gemini-key"
  },
  "ResumeFunction": {
    "RESUME_BUCKET": "careerpilot-resumes-YOUR_ACCOUNT_ID",
    "USERS_TABLE": "CareerPilot-Users"
  }
}
```

---

## Cost Estimate (AWS Free Tier)

For a student project / low traffic:

| Service | Free Tier | Estimated Cost |
|---------|-----------|----------------|
| Lambda | 1M requests/month | ~$0 |
| DynamoDB | 25 GB + 25 RCU/WCU | ~$0 |
| S3 | 5 GB storage | ~$0 |
| API Gateway | 1M calls/month | ~$0 |

---

## Submission Email Template

Subject: `#SDTask – web/app development`

```
Hi,

Please find my submission for the Junior Software Developer (Intern) assignment at Cybernetics Software Pvt. Ltd.

Project: CareerPilot AI – Smart Job Application Tracker

Hosted URL: https://your-app.vercel.app
GitHub: https://github.com/yourusername/careerpilot-ai

Tech Stack Used:
- Frontend: Next.js + React (hosted on Vercel)
- Backend: AWS Lambda + API Gateway (Node.js)
- Database: AWS DynamoDB
- Storage: AWS S3 (resume PDFs)
- AI: Google Gemini 1.5 Flash

Key Features:
✓ JWT Authentication (register/login/protected routes)
✓ Full CRUD job application tracking
✓ Resume PDF upload to AWS S3
✓ AI-powered resume analyzer (match %, missing skills, keywords)
✓ Analytics dashboard with charts
✓ Responsive design

Best regards,
Yogesh Ghanghav
```

---

Built with ❤ for the Cybernetics Software assignment — June 2026
