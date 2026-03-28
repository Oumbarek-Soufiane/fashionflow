# 🧵 FashionFlow — Full-Stack E-Commerce Platform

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
./mvnw spring-boot:run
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

GitHub Actions pipeline on every push to `main`:

```
Push → Backend Tests → SonarQube → Trivy Scan → Docker Build
     → Frontend Build → Docker Build
     → AI Engine Tests → Docker Build
     → Deploy to Kubernetes (rolling update)
     → Auto-rollback on failure
```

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

```bash
# Backend unit + integration tests
cd backend && ./mvnw test

# Frontend unit tests
cd frontend && npm test

# AI engine tests
cd ai-engine && python -m pytest tests/ -v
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
