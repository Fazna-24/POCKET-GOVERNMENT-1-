# Pocket Government: Scheme Directory & Job Recommendation Platform

This is a production-ready, AI-powered **Government Scheme & Job Recommendation Platform** designed for Indian citizens to search, track, and matches welfare schemes and public vacancies. The repository details both the active preview, and the production Spring Boot + MongoDB backend code architecture.

---

## Technical Stack Architecture

The solution uses a decoupled multi-app layout:

```text
gov-platform/
├── backend/                  # Production Spring Boot 3 + Mongo Java Workspace
├── src/
│   ├── public-app/           # React - Government "Digital India" Welfare Finder (Navy Blue & Saffron)
│   ├── crm-app/              # React - Analytics & Admin Tracking CRM Dashboard (Dark Mode Slate)
│   ├── types.ts              # System-wide Shared TypeScript bindings
│   └── App.tsx               # Selector Routing Layer between the double apps
├── db.json                   # Local Mock persistent Storage
├── server.ts                 # Full-Stack Node Express Server proxies & API proxy
└── docker-compose.yml        # Docker Orchestration Configuration
```

---

## 🚀 Running the Development Preview (Vite + Node Express)

To run the local full-stack Node container representing both portals and the Gemini recommendation engine:

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Add a valid Gemini API Key**:
   Create or edit the `.env` file (based on `.env.example`) at the root:
   ```env
   GEMINI_API_KEY="AIzaSyYourKeyHere..."
   APP_URL="http://localhost:3000"
   ```

3. **Start the workspace**:
   ```bash
   npm run dev
   ```
   * Open `http://localhost:3000` to browse the **Public Schemes Directory & AI Recommender**.
   * Open `http://localhost:3000/crm` to enter the **CRM Admin Portal** (Login Credentials: `admin@schemefinder.in` / `admin123`).

---

## 🏗️ Production Java Spring Boot & Docker Deployment

Deploying the Spring Boot 3 & MongoDB stack under a scalable containerized architecture:

### Docker Compose Orchestration

Use the pre-packaged `docker-compose.yml` file to spin up MongoDB, the Spring Boot Java REST service, the Static SPA Web server, and the Admin CRM in one call:

```bash
docker-compose up -d --build
```
This deploys the isolated multi-app setup behind a standard bridge connection.

---

## 🛠️ Offline Code Base Deliverables

Complete production-grade Spring Boot artifacts can be exported immediately from the `/backend/` directory:

1. **Models and Repositories**: Annotated `@Document` classes mapping schema elements directly to MongoDB document stores under transactional safeguards.
2. **AI scoring & Sync modules**: Automatic hourly fetching of vacancies from `www.myscheme.gov.in` API paired with customizable scoring criteria matching.
3. **JWT and Security rules**: Decryption filters validating bearer assertions prior to enabling administrative CRUD.
