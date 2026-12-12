# 🧵 FashionFlow — Full-Stack E-Commerce Platform

[![Tests](https://github.com/Oumbarek-Soufiane/fashionflow/actions/workflows/tests.yml/badge.svg)](https://github.com/Oumbarek-Soufiane/fashionflow/actions/workflows/tests.yml)

> Enterprise-grade clothing store built with **Spring Boot 3.2**, **Angular 17**, **Docker**, **Kubernetes**, **Stripe payments** and an **AI recommendation engine**.

---

## 📐 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Angular 17 SPA                        │
│           Shop (GSAP animations) + Admin Panel               │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP / REST
┌──────────────────────▼──────────────────────────────────────┐
│              Spring Cloud API Gateway :8080                  │
│        JWT Validation · Rate Limiting · CORS                 │
└──┬──────────────┬──────────────┬──────────────┬─────────────┘
   │              │              │              │
   ▼              ▼              ▼              ▼
Auth Svc     Product Svc    Order Svc     Payment Svc
(JWT/BCrypt) (Filter+Cache) (Cart+Stripe) (Stripe Webhooks)
   │              │              │              │
   ▼              ▼              ▼              ▼
PostgreSQL   PostgreSQL +   PostgreSQL +   PostgreSQL +
             Redis Cache    Redis Cart     Kafka Events
                                               │
                                               ▼
                                        AI Engine (Python)
                                        FastAPI + SVD Model
```

## 🗂 Project Structure

```
fashionflow/
├── frontend/          # Angular 17 — Shop + Admin SPA
├── backend/           # Spring Boot 3.2 monolith (splits to microservices)
├── ai-engine/         # Python FastAPI — Recommendation model
├── k8s/               # Kubernetes manifests
├── docker-compose.yml # Local dev — all services
└── .github/workflows/ # CI/CD pipeline
```

## 🚀 Quick Start (Docker Compose)

### Prerequisites
- Docker Desktop ≥ 4.x
- Node.js 20+ (for local Angular dev)
- Java 21 (for local Spring Boot dev)

### 1. Clone & configure
```bash
git clone https://github.com/yourorg/fashionflow.git
cd fashionflow

# Copy env template
cp .env.example .env
# Edit .env — add your Stripe keys
```

### 2. Start all services
```bash
docker compose up -d
```

Services:
| Service    | URL                           |
|------------|-------------------------------|
| Frontend   | http://localhost:4200         |
| Backend    | http://localhost:8080         |
| AI Engine  | http://localhost:8001         |
| PostgreSQL | localhost:5432                |
| Redis      | localhost:6379                |
| Kafka      | localhost:29092               |

### 3. Demo accounts
| Role  | Email                      | Password    |
|-------|----------------------------|-------------|
| Admin | admin@fashionflow.com      | Admin1234!  |
| User  | user@fashionflow.com       | Admin1234!  |
| Guest | Browse /catalog without login |          |

---

## 🛠 Local Development

### Frontend (Angular)
```bash
cd frontend
npm install
npm start          # Dev server at http://localhost:4200
                   # Proxies /api → http://localhost:8080
```

### Backend (Spring Boot)
```bash
# Start only dependencies
docker compose up postgres redis kafka -d

cd backend
mvn spring-boot:run
# Runs at http://localhost:8080
```

### AI Engine (Python)
```bash
cd ai-engine
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
```

---

## 🔑 Environment Variables

Create `.env` in project root:
```env
# Stripe (required for payments)
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_secret_here

# JWT (change in production!)
JWT_SECRET=your-256-bit-secret-change-in-production

# Stripe public key (Angular)
# Edit frontend/src/environments/environment.ts
```

---

## 👥 User Roles

| Permission                    | Guest | User | Admin |
|-------------------------------|-------|------|-------|
| Browse catalog                |  ✓   |  ✓  |  ✓   |
| Filter by price/category      |  ✓   |  ✓  |  ✓   |
| Trending recommendations      |  ✓   |  ✓  |  ✓   |
| Add to cart                   |  ✗   |  ✓  |  ✓   |
| Checkout + Stripe payment     |  ✗   |  ✓  |  ✓   |
| Order history                 |  ✗   |  ✓  |  ✓   |
| Personalised AI picks         |  ✗   |  ✓  |  ✓   |
| Product CRUD                  |  ✗   |  ✗  |  ✓   |
| Order management              |  ✗   |  ✗  |  ✓   |
| User management               |  ✗   |  ✗  |  ✓   |
| Analytics dashboard           |  ✗   |  ✗  |  ✓   |
| Retrain AI model              |  ✗   |  ✗  |  ✓   |

---

## 💳 Stripe Payment Flow

1. User adds items to cart → clicks Checkout
2. Backend creates `PaymentIntent` via Stripe API
3. Angular mounts **Stripe Elements** card form (PCI compliant)
4. User submits → Stripe processes card (never touches our servers)
5. Stripe sends `payment_intent.succeeded` webhook
6. Backend verifies signature → marks order `PAID` → emits Kafka event
7. Email notification sent to customer

---

## 🤖 AI Recommendation Engine

**Algorithm**: Hybrid Collaborative Filtering + Content-Based

- **User signals tracked**: view (×1), wishlist (×2), cart add (×3), purchase (×5)
- **Model**: Truncated SVD (Matrix Factorisation) on user-item interaction matrix
- **Retrain**: Admin panel → "Retrain AI" button, or scheduled nightly via cron
- **Cold start**: New users / guests see trending products
- **Caching**: Results cached in Redis for 30 minutes per user

---

## ⚙️ GSAP Animations

```typescript
// Scroll-triggered product card reveal
revealProductCards('.products-grid');

// Hero title word-by-word entrance
animateHero();

// Parallax on hero image
heroParallax('.hero-image');

// Recommendation carousel slide-in
revealRecommendationCards();
```

---

## 🐳 Docker

```bash
# Build individual images
docker build -t fashionflow/backend  ./backend
docker build -t fashionflow/frontend ./frontend
docker build -t fashionflow/ai-engine ./ai-engine

# Full stack
docker compose up --build
```

---

## ⛵ Kubernetes

```bash
# Apply all manifests
kubectl apply -f k8s/manifests.yaml

# Check status
kubectl get pods -n fashionflow

# Scale backend manually
kubectl scale deployment/backend --replicas=5 -n fashionflow

# View HPA
kubectl get hpa -n fashionflow
```

---

## 🔄 CI/CD

**Tests** ([`.github/workflows/tests.yml`](.github/workflows/tests.yml)) runs the three test suites in parallel on every push to `main` and on every pull request:

```
Push / PR ─┬─ Backend   → JDK 21 · mvn test        (JUnit 5 + Mockito)
           ├─ AI engine → Python 3.12 · pytest     (FastAPI TestClient)
           └─ Frontend  → Node 20 · ng test        (Jasmine + Karma, headless Chrome)
```

**Delivery pipeline** ([`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)) on every push to `main`:

```
Push → Backend   → mvn verify → Docker build → Trivy scan → publish image
     → Frontend  → unit tests → production build → Docker build → publish image
     → AI Engine → pytest → Docker build → publish image
     → Deploy to Kubernetes (rolling update, auto-rollback on failure)
```

Images are published to GitHub Container Registry as `ghcr.io/oumbarek-soufiane/fashionflow/{backend,frontend,ai-engine}`, tagged with the commit SHA and `latest`. The Kubernetes step runs once a `KUBECONFIG` repository secret is added; until then the run summary lists the published images. SonarQube analysis runs when a `SONAR_TOKEN` secret is set.

---

## 📊 Observability

| Tool        | Purpose                        | Port  |
|-------------|-------------------------------|-------|
| Prometheus  | Metrics scraping               | 9090  |
| Grafana     | Dashboards                     | 3000  |
| Jaeger      | Distributed tracing            | 16686 |
| Loki        | Log aggregation                | 3100  |

Spring Boot exposes metrics at `/actuator/prometheus`

---

## 🧪 Testing

**69 automated tests** across the three services. External systems (PostgreSQL, Stripe, Kafka) are mocked, so the suites run in seconds with no setup.

| Service | Suite | Tests | What it checks |
|---|---|---|---|
| Backend | `JwtServiceTest` | 7 | Token claims, refresh tokens, expiry, wrong user, forged signature, malformed tokens |
| Backend | `OrderServiceTest` | 9 | Checkout totals, stock reservation (no overselling), size validation, unknown user/product, status changes, Stripe webhook confirmation |
| Backend | `ImageUploadServiceTest` | 7 | Allowed types, 10 MB limit, empty files, unique UUID file names, batch uploads, deletion |
| AI engine | `tests/test_engine.py` | 22 | SVD collaborative filter, taste-group recommendations, exclusions, score normalisation, similar items, cold-start fallback to trending, 503 when not ready, training edge cases |
| Frontend | `cart.service.spec.ts` | 11 | Signals-based basket: add/merge/remove, quantities, subtotal, localStorage persistence and corrupted data |
| Frontend | `auth.guard.spec.ts` | 7 | Customer, admin and guest route guards and redirects |
| Frontend | `jwt.interceptor.spec.ts` | 6 | Bearer header, public auth endpoints, automatic token refresh on 401, sign-out when refresh fails |

Run them locally:

```bash
# Backend
cd backend && mvn test

# AI engine
cd ai-engine && pip install -r requirements.txt pytest && pytest -q

# Frontend (headless Chrome)
cd frontend && npm ci && npm run test:ci
```

---

## 🔒 Security Highlights

- **Stateless JWT** authentication (no sessions)
- **BCrypt** password hashing (cost factor 12)
- **Distroless** Docker images (no shell, minimal attack surface)
- **NetworkPolicy** — zero-trust pod-to-pod communication
- **Stripe Elements** — PCI-compliant (card data never touches backend)
- **Trivy** container scanning in CI/CD
- **CORS** restricted to known origins
- **Rate limiting** at API Gateway level

---

Built with ❤️ by the FashionFlow engineering team.
