# CryptoLock - Secure File Encryption & Storage System

A production-ready web application for secure file encryption, storage, and management.

## Features

- **AES-256 Encryption** - Every file encrypted with unique key and random IV
- **JWT Authentication** - Secure access with refresh tokens
- **File Management** - Upload, download, rename, delete, search, sort
- **Drag & Drop** - Modern file upload experience
- **Audit Logging** - Track all user actions
- **Docker Ready** - Full containerized deployment

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js (Vite), Tailwind CSS, React Router |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL with Prisma ORM |
| Auth | JWT + Refresh Tokens, bcrypt |
| Encryption | AES-256-CBC with random IV |
| Deployment | Docker, Docker Compose, Nginx |

## Project Structure

```
cryptolock/
├── frontend/          # React + Vite frontend
├── backend/           # Express + TypeScript backend
│   └── src/
│       ├── controllers/   # Request handlers
│       ├── services/      # Business logic
│       ├── repositories/  # Data access layer
│       ├── middleware/    # Auth, validation, error handling
│       ├── routes/        # API route definitions
│       ├── validators/    # Input validation schemas
│       ├── utils/         # Utility functions
│       ├── config/        # App configuration
│       └── types/         # TypeScript type definitions
├── prisma/            # Database schema and migrations
├── docker/            # Dockerfiles
├── uploads/           # Encrypted file storage
│   ├── encrypted/     # Encrypted files
│   └── temp/          # Temporary upload directory
├── docs/              # API documentation
├── nginx/             # Nginx reverse proxy config
└── scripts/           # Utility scripts
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Docker & Docker Compose (for containerized deployment)

### Development Setup

```bash
# Clone the repository
git clone <repository-url>
cd cryptolock

# Backend setup
cd backend
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev

# Frontend setup (new terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

### Docker Deployment

```bash
docker-compose up -d
```

## API Documentation

See [docs/API.md](docs/API.md) for complete API documentation.

## Security

- All files encrypted with AES-256-CBC before storage
- Unique encryption key and IV per file
- JWT authentication with short-lived access tokens
- Refresh token rotation
- Rate limiting on all endpoints
- Input validation with Zod
- Secure HTTP headers with Helmet
- CORS configuration
- File type and size validation
- Audit logging for all operations

## License

MIT
