# 🚀 SmartCRM SaaS Backend

Multi-tenant CRM system for managing students/customers, calls, follow-ups, and team collaboration.

## 📋 Table of Contents

- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Development](#development)

## 🛠️ Tech Stack

- **Runtime**: Node.js (LTS) + TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (Supabase)
- **ORM**: Prisma
- **Authentication**: JWT (Access + Refresh tokens)
- **Validation**: Zod
- **API Docs**: Swagger/OpenAPI 3
- **Logging**: Pino
- **Security**: Helmet, CORS, bcryptjs

## 📦 Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- PostgreSQL database (or Supabase account)
- SMTP credentials (for email notifications)

## 🚀 Installation

```bash
# Install dependencies
npm install

# Generate Prisma client
npm run db:generate
```

## ⚙️ Environment Setup

1. Copy `.env` file and update with your credentials:

```bash
# The .env file is already created with defaults
# Update the following values:
```

### Required Environment Variables

```env
# Database - Update with your Supabase or PostgreSQL connection string
DATABASE_URL="postgresql://user:password@host:5432/database"

# JWT Secrets - CHANGE THESE IN PRODUCTION!
JWT_SECRET="your-super-secret-jwt-key"
REFRESH_SECRET="your-super-secret-refresh-key"

# SMTP - Update with your email service credentials
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"
```

### Generate JWT Secrets

```bash
# Generate random secrets for production
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 🗄️ Database Setup

### Option 1: Using Supabase (Recommended)

1. Create a new project at [supabase.com](https://supabase.com)
2. Get your database connection string from Settings → Database
3. Update `DATABASE_URL` in `.env`

### Option 2: Local PostgreSQL

```bash
# Create database
createdb smartcrm_dev

# Update DATABASE_URL in .env
DATABASE_URL="postgresql://postgres:password@localhost:5432/smartcrm_dev"
```

### Run Migrations

```bash
# Create and apply migrations
npm run db:migrate

# Or for production
npm run db:deploy
```

### View Database

```bash
# Open Prisma Studio
npm run db:studio
```

## 🏃 Running the Application

### Development Mode

```bash
npm run dev
```

The server will start on `http://localhost:3000`

### Production Mode

```bash
# Build the project
npm run build

# Start production server
npm start
```

## 📚 API Documentation

Once the server is running, visit:

- **Swagger UI**: `http://localhost:3000/api/docs`
- **OpenAPI JSON**: `http://localhost:3000/api/docs.json`
- **Health Check**: `http://localhost:3000/health`

## 📁 Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── migrations/            # Database migrations
│   └── seed.ts                # Seed data (optional)
├── src/
│   ├── app.ts                 # Express app setup
│   ├── server.ts              # Server entry point
│   ├── config/                # Configuration files
│   │   ├── env.ts             # Environment variables
│   │   ├── logger.ts          # Pino logger
│   │   └── swagger.ts         # Swagger setup
│   ├── db/
│   │   └── client.ts          # Prisma client singleton
│   ├── auth/
│   │   ├── jwt.ts             # JWT utilities
│   │   └── password.ts        # Password hashing
│   ├── middleware/
│   │   ├── auth-guard.ts      # Authentication middleware
│   │   ├── tenant-guard.ts    # Multi-tenant middleware
│   │   ├── error-handler.ts   # Global error handler
│   │   └── validate.ts        # Zod validation middleware
│   ├── modules/
│   │   ├── auth/              # Authentication (signup/login/refresh)
│   │   ├── workspaces/        # Workspace management
│   │   ├── groups/            # Groups/Batches
│   │   ├── students/          # Students/Customers
│   │   ├── calls/             # Call management
│   │   ├── followups/         # Follow-up scheduling
│   │   └── ...                # Other modules
│   └── utils/                 # Utility functions
├── package.json
├── tsconfig.json
└── .env
```

## 🔧 Development

### Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Type check with TypeScript
npm run db:migrate   # Create and apply migrations
npm run db:deploy    # Apply migrations (production)
npm run db:studio    # Open Prisma Studio
npm run db:generate  # Generate Prisma Client
```

### Database Operations

```bash
# Create a new migration
npm run db:migrate

# Reset database (WARNING: Deletes all data)
npx prisma migrate reset

# View database in browser
npm run db:studio
```

## 🔐 Authentication Flow

1. **Signup**: `POST /api/v1/auth/signup`
2. **Login**: `POST /api/v1/auth/login` → Returns `accessToken` and `refreshToken`
3. **Protected Routes**: Include `Authorization: Bearer <accessToken>` header
4. **Refresh Token**: `POST /api/v1/auth/refresh` → Returns new `accessToken`
5. **Get Current User**: `GET /api/v1/auth/me`

## 🧪 Testing API

### Using cURL

```bash
# Signup
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Get current user (replace TOKEN with your access token)
curl http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer TOKEN"
```

## 📝 Next Steps

1. ✅ Project initialized with Express + TypeScript + Prisma
2. ✅ Authentication system implemented
3. 🔄 Implement Workspaces module
4. 🔄 Implement Groups, Students, Calls, Follow-ups
5. 🔄 Add email notifications
6. 🔄 Add dashboard endpoints
7. 🔄 Add import/export functionality

## 🤝 Contributing

This project follows a modular architecture. Each module contains:
- `*.schemas.ts` - Zod validation schemas
- `*.service.ts` - Business logic
- `*.controller.ts` - Request handlers
- `*.router.ts` - Route definitions with Swagger docs

## 📄 License

MIT

## 👤 Author

**Avishek Devnath**
- Portfolio: [avishekdevnath.vercel.app](https://avishekdevnath.vercel.app/)
- GitHub: [@Avishekdevnath](https://github.com/Avishekdevnath)
- LinkedIn: [avishek-devnath](https://www.linkedin.com/in/avishek-devnath/)

---

Built with ❤️ for modern CRM needs

