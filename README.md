# Assignment – TypeScript Monorepo

This repository is a TypeScript monorepo managed with Turborepo.
It contains two backend services:

### auth-server

handles basic authentication and issues JWTs.

### task-server

handles file uploads, runs whitelisted commands, streams logs via SSE, and manages task termination.

## Project Structure

```
ASSIGNMENT-MONOREPO/
├── apps/
│ ├── auth-server/
│ └── task-server/
├── packages/
│ ├── eslint-config/
│ ├── jest-presets/
│ ├── logger/
│ └── typescript-config/
├── docker-compose.yml
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

## Setup Requirements

Node.js 20+

pnpm 9+

## Install Dependencies

`pnpm install`

## Environment Variables

### apps/auth-server/.env

```
PORT=4000
JWT_SECRET=supersecret
```

### apps/task-server/.env

```
PORT=5000
JWT_SECRET=supersecret
STORAGE_DIR=../../storage
```

## Development

`pnpm dev`

Runs both services concurrently using Turborepo.
Each app can also be started individually using --filter.

## Tech Stack

TypeScript

Express

JWT Authentication

Multer (file uploads)

child_process.spawn

Server-Sent Events (SSE)

Turborepo + pnpm
