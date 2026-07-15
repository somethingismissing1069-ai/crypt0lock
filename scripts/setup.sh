#!/bin/bash
# CryptoLock Setup Script

set -e

echo "=========================================="
echo "  CryptoLock - Development Setup"
echo "=========================================="
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "ERROR: Node.js is not installed. Please install Node.js 18+"
  exit 1
fi

echo "Node.js version: $(node -v)"
echo ""

# Backend setup
echo "[1/4] Setting up backend..."
cd backend
if [ ! -f .env ]; then
  cp .env.example .env
  echo "  Created .env file (please update with your values)"
fi
npm install
echo "  Backend dependencies installed"
cd ..

# Frontend setup
echo "[2/4] Setting up frontend..."
cd frontend
if [ ! -f .env ]; then
  cp .env.example .env
  echo "  Created .env file"
fi
npm install
echo "  Frontend dependencies installed"
cd ..

# Database setup
echo "[3/4] Setting up database..."
cd backend
npx prisma generate --schema=../prisma/schema.prisma
echo "  Prisma client generated"
echo "  NOTE: Run 'npx prisma migrate dev' after starting PostgreSQL"
cd ..

# Create upload directories
echo "[4/4] Creating upload directories..."
mkdir -p uploads/encrypted uploads/temp
echo "  Upload directories created"

echo ""
echo "=========================================="
echo "  Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "  1. Start PostgreSQL (or run: docker-compose up postgres)"
echo "  2. Update backend/.env with your database URL"
echo "  3. Run database migrations: cd backend && npx prisma migrate dev"
echo "  4. Start backend: cd backend && npm run dev"
echo "  5. Start frontend: cd frontend && npm run dev"
echo ""
echo "Or use Docker: docker-compose up"
echo ""
