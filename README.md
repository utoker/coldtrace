# ColdTrace

> Real-time vaccine cold chain monitoring platform with live IoT sensor simulation

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.5-black.svg)](https://nextjs.org/)
[![Apollo GraphQL](https://img.shields.io/badge/Apollo-GraphQL-311C87.svg)](https://www.apollographql.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748.svg)](https://www.prisma.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 🎯 Project Overview

ColdTrace is a full-stack cold chain monitoring platform designed to track vaccine storage conditions in real-time. The system simulates IoT temperature sensors deployed across multiple locations, monitors temperature excursions, battery levels, and device connectivity, and provides a comprehensive dashboard for cold chain managers.

> **Status: Archived.** The hosted demo is no longer running, so the video below shows the system working.

[![ColdTrace demo: a temperature excursion appears live on the map and as an alert](./docs/demo.gif)](https://www.utoker.com/projects/coldtrace)

▶️ [Watch the full 1-minute demo](https://www.utoker.com/projects/coldtrace)

### Key Features

- 📊 **Real-time Dashboard** - Live temperature monitoring with interactive maps and device status cards
- 🌡️ **Temperature Monitoring** - Tracks vaccine storage conditions (2-8°C) with automatic excursion detection
- 🚨 **Alert System** - Real-time alerts for temperature excursions and low battery, with device status changes streamed live
- 🎮 **Simulator Controls** - Trigger temperature excursions, low battery, device outages, and power outages from the dashboard
- 🗺️ **Geographic Tracking** - Interactive Leaflet map showing device locations and real-time status
- 📈 **Analytics Dashboard** - Historical trends, compliance rates, and device statistics
- 🔄 **Real-time Updates** - GraphQL subscriptions fanned out through Redis PubSub
- 🏗️ **Monorepo Architecture** - Scalable Turborepo structure with shared packages

## 🏛️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         ColdTrace System                         │
└─────────────────────────────────────────────────────────────────┘
                                   │
        ┌──────────────────────────┼──────────────────────────┐
        │                          │                          │
┌───────▼────────┐      ┌──────────▼───────────┐   ┌─────────▼────────┐
│   Frontend     │      │      Backend         │   │    Simulator     │
│   Next.js 15   │◄────►│   Apollo GraphQL     │◄──┤   Node.js CLI    │
│   React 19     │      │   WebSocket Subs     │   │   IoT Emulator   │
│   Port: 3000   │      │   Port: 4000         │   │   createReading  │
└────────────────┘      └──────────┬───────────┘   └──────────────────┘
                                   │
                      ┌────────────┴─────────────┐
                      │                          │
           ┌──────────▼───────────┐   ┌──────────▼───────────┐
           │   PostgreSQL 17      │   │   Redis 7            │
           │   Prisma ORM         │   │   PubSub fan-out     │
           │   Port: 5432         │   │   Port: 6379         │
           └──────────────────────┘   └──────────────────────┘
```

The backend publishes each new reading, device status change, and alert to Redis, and every connected subscription client receives it over WebSocket.

### Tech Stack

#### Frontend

- **Framework:** Next.js 15 (App Router), React 19
- **Styling:** Tailwind CSS, shadcn/ui components
- **State Management:** Zustand
- **Data Fetching:** Apollo Client with GraphQL subscriptions
- **Maps:** React Leaflet
- **Charts:** Recharts
- **UI Components:** Radix UI primitives

#### Backend

- **Server:** Node.js with Express 5
- **API:** Apollo Server (GraphQL)
- **Real-time:** GraphQL Subscriptions (WebSocket, `graphql-ws`)
- **PubSub:** Redis 7 via `graphql-redis-subscriptions` and ioredis
- **Database:** PostgreSQL 17 + Prisma ORM
- **Type Safety:** GraphQL Code Generator

#### Simulator

- **Runtime:** Node.js with TypeScript
- **GraphQL Client:** Apollo Client
- **Logging:** Chalk for colorized output

#### Infrastructure

- **Monorepo:** Turborepo with pnpm workspaces
- **Containerization:** Docker + Docker Compose
- **Database Admin:** Adminer
- **Type Checking:** TypeScript 5.7 across all packages
- **Linting:** ESLint with TypeScript rules
- **Testing:** Vitest

## 🚀 Quick Start

### Prerequisites

- **Node.js** 20+ (LTS recommended)
- **pnpm** 10.15.1 or later
- **Docker** and Docker Compose
- **Git**

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/utoker/coldtrace.git
   cd coldtrace
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Start Docker services** (PostgreSQL, Redis, Adminer)

   ```bash
   pnpm docker:up
   ```

4. **Set up the database**

   ```bash
   pnpm db:setup
   ```

   This generates the Prisma client, pushes the schema to the database (`prisma db push`), and seeds sample devices.

5. **Start all development servers**

   ```bash
   pnpm dev
   ```

6. **Access the application**
   - 🌐 **Frontend:** http://localhost:3000
   - 🔌 **GraphQL API (Apollo Sandbox in development):** http://localhost:4000/graphql
   - 🗄️ **Database Admin (Adminer):** http://localhost:8080

### The Simulator

`pnpm dev` starts the simulator along with the other apps. To run it on its own:

```bash
pnpm simulator:demo
```

It loads the devices from the backend and sends one reading per online device every `SIM_INTERVAL_MINUTES` (default 10). Demo scenarios are triggered from the **Simulator Controls** panel on the dashboard, which calls the backend's simulator mutations (see [Simulator Controls](#simulator-controls) below).

## 📁 Project Structure

```
ColdTrace/
├── apps/
│   ├── frontend/          # Next.js 15 dashboard
│   │   ├── src/
│   │   │   ├── app/       # App Router pages
│   │   │   ├── components/ # React components (46 files)
│   │   │   ├── contexts/  # React contexts
│   │   │   ├── graphql/   # GraphQL queries/mutations
│   │   │   ├── hooks/     # Custom React hooks
│   │   │   ├── lib/       # Apollo client, utilities
│   │   │   └── store/     # Zustand stores
│   │   └── package.json
│   │
│   ├── backend/           # Apollo GraphQL server
│   │   ├── src/
│   │   │   ├── graphql/   # Schema, resolvers, context
│   │   │   ├── services/  # Alert and simulator services
│   │   │   ├── lib/       # Redis PubSub, reading status rules
│   │   │   └── test/      # Vitest unit tests
│   │   └── package.json
│   │
│   ├── simulator/         # IoT sensor simulator
│   │   ├── src/
│   │   │   ├── index.ts   # Main simulator logic
│   │   │   ├── test.ts    # Smoke test against a running stack
│   │   │   └── validate.ts # Setup validation
│   │   └── package.json
│   │
│   └── stress-test/       # Load tests for writes and subscription fan-out
│
├── packages/              # Shared packages
│   ├── database/          # Prisma schema and client
│   │   ├── schema.prisma  # Database models
│   │   └── src/
│   ├── types/             # Shared TypeScript types
│   ├── env/               # Environment variable validation
│   ├── logger/            # Logging utilities
│   └── tsconfig/          # Shared TypeScript configs
│
├── scripts/               # Development scripts
├── docker-compose.yml     # PostgreSQL, Redis, Adminer
├── turbo.json             # Turborepo configuration
├── pnpm-workspace.yaml    # pnpm workspace config
└── README.md              # This file
```

## 🎮 Development

### Available Scripts

#### Root Level Commands

```bash
pnpm dev                    # Start frontend, backend, and simulator
pnpm build                  # Build all apps and packages
pnpm lint                   # Run ESLint across workspace
pnpm test                   # Run all unit tests (Vitest)
pnpm clean                  # Clean all build outputs

# Docker Management
pnpm docker:up              # Start PostgreSQL, Redis, and Adminer
pnpm docker:down            # Stop Docker containers
pnpm docker:reset           # Reset containers and volumes
pnpm docker:logs            # View container logs
pnpm docker:db              # Connect to PostgreSQL CLI

# Database Operations
pnpm db:setup               # Initialize database with schema and seed data
pnpm db:reset               # Reset database (drop + recreate + seed)

# Simulator
pnpm simulator:demo         # Run the simulator
pnpm simulator:dev          # Run the simulator with file watching
pnpm simulator:test         # Smoke test against a running stack
pnpm simulator:validate     # Validate simulator setup

# Load tests (see apps/stress-test/README.md)
pnpm stress:verify          # Check that a write reaches a subscriber
pnpm stress:publisher       # createReading throughput and latency
pnpm stress:subscriber      # Subscription fan-out to N clients
```

#### Frontend Development

```bash
cd apps/frontend
pnpm dev                    # Start Next.js dev server (localhost:3000)
pnpm build                  # Build for production
pnpm start                  # Start production server
pnpm lint                   # Run ESLint
```

#### Backend Development

```bash
cd apps/backend
pnpm dev                    # Start with tsx watch (localhost:4000)
pnpm build                  # Compile TypeScript
pnpm start                  # Run production build
pnpm generate               # Generate GraphQL types
pnpm test                   # Run Vitest tests
```

### Environment Variables

Each app reads its own env file from its own folder:

```bash
# packages/database/.env (Prisma, seed script, and the database client)
DATABASE_URL="postgresql://coldtrace:password@localhost:5432/coldtrace"

# apps/backend/.env
DATABASE_URL="postgresql://coldtrace:password@localhost:5432/coldtrace"
PORT=4000
ALLOWED_ORIGINS="http://localhost:3000"   # optional; replaces the built-in allowlist
# Redis settings can be omitted locally: the backend defaults to localhost:6379,
# which `pnpm docker:up` provides. Otherwise set REDIS_URL, or REDIS_HOST /
# REDIS_PORT / REDIS_PASSWORD.

# apps/frontend/.env.local
NEXT_PUBLIC_GRAPHQL_ENDPOINT="http://localhost:4000/graphql"
NEXT_PUBLIC_GRAPHQL_WS_ENDPOINT="ws://localhost:4000/graphql"

# apps/simulator/.env
GRAPHQL_ENDPOINT="http://localhost:4000/graphql"
SIM_INTERVAL_MINUTES=5   # default 10
```

### Database Management

**Access Adminer** (GUI database tool):

```bash
# Start Adminer
pnpm docker:up

# Open http://localhost:8080
# Server: postgres
# Username: coldtrace
# Password: password
# Database: coldtrace
```

**Prisma Commands**:

```bash
cd packages/database

pnpm db:generate            # Generate Prisma Client
pnpm db:push                # Push schema.prisma to the database
pnpm db:seed                # Seed sample devices
pnpm db:studio              # Open Prisma Studio
```

## 🧪 Testing

### Unit Tests

```bash
pnpm test                   # All Vitest suites (backend + logger)

cd apps/backend
pnpm test                   # Backend only
pnpm test:watch             # Watch mode
```

The backend suite covers how readings are classified (NORMAL, WARNING, CRITICAL) against each device's temperature range and battery level. CI runs build, lint, and these tests on Node 18 and 20 for pushes and pull requests to `main`.

### Simulator Smoke Test

```bash
pnpm simulator:test
```

Needs Postgres and the backend running. It connects to the database, queries `getDevices` over GraphQL, and creates then deletes one test reading.

### Load Tests

`apps/stress-test` measures `createReading` write throughput and latency, and subscription fan-out to many WebSocket clients. See its [README](./apps/stress-test/README.md).

## 📊 Features Deep Dive

### Real-time Dashboard

The frontend provides a comprehensive monitoring interface:

- **Map View**: Interactive Leaflet map with device markers color-coded by status
- **Device Grid**: Live cards showing temperature, battery, and connectivity status
- **Alert System**: Real-time toast notifications for new alerts
- **Analytics Page**: Historical trends, compliance rates, and statistical analysis
- **Simulator Controls**: Buttons that trigger demo scenarios on the backend

### GraphQL API

**Queries:**

- `getDevices` - Fetch devices with filtering (status, location, active)
- `getDeviceReadings` - Time-series temperature data
- `getDeviceStats` - Temperature statistics and compliance rates
- `getAlerts` - Alert history with filtering

**Mutations:**

- `createDevice`, `updateDevice` - Device management
- `createReading` - Submit new temperature reading
- `triggerExcursion`, `simulatePowerOutage`, etc. - Simulator controls
- `markAlertAsRead`, `resolveAlert` - Alert management

**Subscriptions:**

- `temperatureUpdates` - Real-time temperature readings
- `deviceStatusChanged` - Device connectivity changes
- `alertCreated` - Instant alert notifications

### Simulator Controls

Demo scenarios are GraphQL mutations on the backend. Where a mutation takes an optional `deviceId`, leaving it out picks a random device, except `returnToNormal`, which then resets every device that needs it.

| Mutation               | Effect                                                         | On dashboard |
| ---------------------- | -------------------------------------------------------------- | ------------ |
| `triggerExcursion`     | Writes a 12 °C reading (CRITICAL on a 2 to 8 °C device)        | Yes          |
| `simulateLowBattery`   | Writes a reading with battery between 5% and 20%               | Yes          |
| `takeDeviceOffline`    | Marks one device offline                                       | Yes          |
| `simulatePowerOutage`  | Marks all online devices offline for 30 seconds                | Yes          |
| `returnToNormal`       | Puts devices back online with a normal reading                 | Yes          |
| `rechargeBattery`      | Sets one device's battery to 100%                              | Yes          |
| `simulateBatchArrival` | Brings up to 3 offline devices online                          | API only     |

### Alert System

Automatic alerts are generated for:

- 🌡️ **Temperature Excursions**: WARNING when a reading is up to 2 °C outside the device's range, CRITICAL beyond that
- 🔋 **Low Battery**: below 20% (CRITICAL below 10%)

Repeat alerts for the same device are suppressed for 5 minutes (temperature) or 60 minutes (battery). Devices going offline show up live through the `deviceStatusChanged` subscription, but no alert is raised for them; the `DEVICE_OFFLINE` and `CONNECTION_LOST` alert types exist in the schema and UI, but nothing generates them.

Alerts support:

- Severity levels (WARNING, CRITICAL)
- Read/unread status
- Resolution tracking
- Real-time notifications via GraphQL subscriptions

## 🏗️ Monorepo Structure

This project uses **Turborepo** with **pnpm workspaces** for efficient monorepo management.

**Benefits:**

- Shared dependencies and type definitions
- Incremental builds with caching
- Parallel task execution
- Consistent TypeScript configuration
- Reusable packages across apps

**Shared Packages:**

- `@coldtrace/database` - Prisma client and database utilities
- `@coldtrace/types` - Shared TypeScript interfaces
- `@coldtrace/env` - Environment variable validation
- `@coldtrace/logger` - Logging utilities
- `@coldtrace/tsconfig` - Shared TypeScript configurations

## 🚢 Deployment

### Production Architecture

**Stack while it was live (now retired):**

- **Frontend**: Vercel (Next.js), auto-deployed from GitHub
- **Backend**: Self-hosted on a Raspberry Pi (systemd service, behind Caddy + Cloudflare)
- **Database**: PostgreSQL 17 on the Pi
- **Simulator**: Long-running systemd service on the Pi, writing readings continuously via GraphQL

Deployment orchestration (systemd units, Caddy config, deploy/backup scripts) lives in the separate `homelab` repo.

### Environment Setup

**Vercel (Frontend)**:

```bash
NEXT_PUBLIC_GRAPHQL_ENDPOINT=https://api.coldtrace.app/graphql
NEXT_PUBLIC_GRAPHQL_WS_ENDPOINT=wss://api.coldtrace.app/graphql
```

**Pi (Backend)**:

```bash
DATABASE_URL=<postgresql-connection-string>
ALLOWED_ORIGINS=https://coldtrace.app
PORT=4000
```

**Pi (Simulator)**:

```bash
GRAPHQL_ENDPOINT=http://localhost:4000/graphql
```

### Build Commands

```bash
# Frontend
cd apps/frontend && pnpm install && pnpm build

# Backend
cd apps/backend && pnpm install && pnpm build

# Simulator
cd apps/simulator && pnpm install && pnpm build
```

## 🎨 Screenshots

**Dashboard View:**
![Dashboard](./docs/screenshots/dashboard.png)

**Map View with Devices:**
![Map View](./docs/screenshots/map.png)

**Analytics Page:**
![Analytics](./docs/screenshots/analytics.png)

**Alert System:**
![Alerts](./docs/screenshots/alerts.png)

## 🛠️ Technical Highlights

### Type Safety

- **End-to-end TypeScript** across frontend, backend, and simulator
- **GraphQL Code Generation** for type-safe queries and resolvers
- **Prisma** for type-safe database access
- **Zod** for runtime environment validation

### Real-time Features

- **GraphQL Subscriptions** via WebSocket (`graphql-ws`)
- **Redis PubSub** (`graphql-redis-subscriptions`) for event broadcasting
- **React hooks** for subscription management
- **Alert state from subscriptions**: alert mutations don't patch the store directly; the subscription event they trigger does

### Performance Optimizations

- **Turborepo caching** for faster builds
- **Prisma indexes** on frequently queried fields
- **Next.js App Router** with server components
- **Code splitting** and lazy loading

### Developer Experience

- **Hot reload** across all apps
- **Shared ESLint config** for code consistency
- **Automated database seeding**
- **Docker Compose** for local development
- **Simulator plus dashboard controls** for demo scenarios
- **CI** (GitHub Actions) runs build, lint, and unit tests on Node 18 and 20

## 📝 API Documentation

### Apollo Sandbox

When running locally, Apollo Server serves Apollo Sandbox for exploring the API at:

```
http://localhost:4000/graphql
```

**Example Query:**

```graphql
query GetDevices {
  getDevices(status: ONLINE, limit: 10) {
    id
    name
    location
    battery
    status
    latestReading {
      temperature
      timestamp
    }
  }
}
```

**Example Mutation:**

```graphql
mutation TriggerExcursion {
  triggerExcursion(deviceId: "device_123") {
    success
    message
    affectedDevices {
      id
      name
    }
  }
}
```

**Example Subscription:**

```graphql
subscription OnTemperatureUpdate {
  temperatureUpdates {
    id
    temperature
    battery
    timestamp
    device {
      name
      location
    }
  }
}
```

## 🤝 Contributing

This is a portfolio project, but feedback and suggestions are welcome!

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👤 Author

**Umut Toker**

- Portfolio: [utoker.com](https://utoker.com)
- LinkedIn: [linkedin.com/in/utoker](https://linkedin.com/in/utoker)
- GitHub: [@utoker](https://github.com/utoker)

## 🙏 Acknowledgments

- **shadcn/ui** for beautiful React components
- **Apollo GraphQL** for the excellent GraphQL implementation
- **Vercel** for Next.js and deployment platform
- **Prisma** for the amazing database toolkit

## 📚 Additional Resources

- [Docker Setup Guide](./README-Docker.md) - Detailed Docker development setup
- [Simulator Documentation](./apps/simulator/README.md) - Simulator usage and configuration
- [Load Tests](./apps/stress-test/README.md) - Write throughput and subscription fan-out

---

**Built with ❤️ for vaccine cold chain management**

_Made with TypeScript, Next.js, Apollo GraphQL, and Prisma_
