
# AuthPro — Authentication & Identity Management System

AuthPro is a modular backend REST API designed for secure
authentication, authorization, multi-device session management,
cloud-based profile image storage, and AI-assisted account
security analysis.

Built using Node.js, Express.js, MongoDB, Redis, Amazon S3,
and locally hosted large language models.

![Node.js](https://img.shields.io/badge/Node.js-24-339933)
![Express](https://img.shields.io/badge/Express.js-5-black)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248)
![Redis](https://img.shields.io/badge/Redis-Cache-DC382D)
![AWS](https://img.shields.io/badge/AWS-S3-FF9900)
![AI](https://img.shields.io/badge/AI-Ollama-blue)
![Tests](https://img.shields.io/badge/Smoke_Tests-9%2F9-brightgreen)
![Audit](https://img.shields.io/badge/Last_Audit-0_Vulnerabilities-brightgreen)

## Overview

AuthPro demonstrates practical backend engineering concepts,
including authentication workflows, session lifecycle management,
role-based access control, caching, API security, cloud storage,
external service integration, and automated API testing.

## Key Features

### Authentication & Authorization

- User registration and login
- JWT access and refresh tokens
- Refresh token rotation
- Password hashing using bcrypt
- Role-based access control (RBAC)
- Protected API endpoints
- Email verification
- Secure password recovery
- Email address change verification

### Session Management

- Multi-device authentication
- Database-backed session tracking
- Hashed refresh token storage
- Individual session logout
- Logout from all devices
- Session expiration and revocation
- Session invalidation after password reset

### Redis Integration

- User profile caching
- Cache expiration using TTL
- Cache invalidation after profile updates
- MongoDB fallback when caching is unavailable
- Cache recovery after Redis reconnection
- Redis-backed API rate limiting

### Amazon S3 Integration

- Private profile image storage
- Image upload, retrieval, replacement, and deletion
- Presigned URLs with limited validity
- File size restrictions
- File signature validation
- Restricted IAM permissions
- Server-side encryption

### AI Security Analysis

- Local LLM integration using Ollama
- Qwen3 4B model
- Account security observations
- Session-based security analysis
- Structured JSON responses
- Zod schema validation
- AI inference performance metadata
- Request timeout and error handling
- AI endpoint rate limiting

### API Security

- Helmet security headers
- CORS configuration
- Request validation
- MongoDB query injection sanitization
- Environment variable validation using Zod
- Centralized error handling
- Sensitive endpoint rate limiting
- Graceful application shutdown

## Technology Stack

| Category | Technology |
|---|---|
| Runtime | Node.js 24 |
| Framework | Express.js 5 |
| Language | JavaScript (ES Modules) |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Cache | Redis, ioredis |
| Authentication | JWT, bcryptjs |
| Cloud Storage | Amazon S3, AWS SDK v3 |
| Email | Nodemailer, Brevo SMTP |
| AI | Ollama, Qwen3 4B |
| Validation | Zod, express-validator |
| File Upload | Multer, file-type |
| Security | Helmet, CORS, express-rate-limit |
| Testing | Postman, Node.js Test Runner |
| Infrastructure | Docker, Redis |
| Version Control | Git |

## System Architecture

```mermaid
flowchart TD
    Client[Client / Postman] --> API[Express REST API]
    API --> MW[Security and Validation Middleware]
    MW --> Controllers[Controllers]
    Controllers --> Services[Service Layer]
    Controllers --> Mongo[(MongoDB Atlas)]
    Services --> Redis[(Redis)]
    Services --> S3[Amazon S3]
    Controllers --> Mail[Brevo SMTP]
    Services --> AI[Ollama - Qwen3]
```

## Project Structure

```text
AuthPro/
├── postman/
│   ├── AuthPro.postman_collection.json
│   └── AuthPro-Local.postman_environment.json
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── validators/
│   ├── app.js
│   └── server.js
├── tests/
│   └── integration/
│       └── smoke.test.js
├── .env.example
├── .env.test.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24
- npm
- MongoDB Atlas account
- Docker or an existing Redis instance
- Brevo SMTP credentials
- AWS account with a private S3 bucket
- Configured AWS credentials profile
- Ollama
- Postman (optional)

### 1. Install Dependencies

```bash
npm ci
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Update the environment variables with your own credentials.

Generate two independent JWT secrets by running the following
command twice:

```bash
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Use a different secret for access and refresh tokens.

Never commit the .env file.

### 3. Start Redis

For a new local Redis container:

```bash
docker run -d \
  --name authpro-redis \
  -p 127.0.0.1:6379:6379 \
  --restart unless-stopped \
  redis:7-alpine
```

If the container already exists:

```bash
docker start authpro-redis
```

Verify the connection:

```bash
docker exec authpro-redis redis-cli ping
```

Expected response:

```text
PONG
```

### 4. Configure Amazon S3

- Create a private S3 bucket.
- Enable Block Public Access.
- Enable server-side encryption.
- Configure restricted IAM permissions for profile objects.
- Configure a local AWS credentials profile.
- Set AWS_PROFILE, AWS_REGION, and AWS_S3_BUCKET in .env.

The application uses GetObject, PutObject, and DeleteObject
permissions for profile image storage.

AWS credentials must remain outside the repository.

AWS usage may incur charges depending on the account plan,
available credits, storage, and request volume.

### 5. Configure Local AI

Install Ollama and download the model:

```bash
ollama pull qwen3:4b
```

Start Ollama if it is not already running:

```bash
ollama serve
```

The default local service address is:

```text
http://127.0.0.1:11434
```

Local inference does not require a paid external LLM API key.

### 6. Start the Application

Development mode:

```bash
npm run dev
```

Standard execution:

```bash
npm start
```

API base URL:

```text
http://localhost:5001/api/v1
```

Health check:

```bash
curl http://localhost:5001/api/v1/health
```

## API Reference

All paths below are relative to /api/v1.

### Health

| Method | Endpoint | Access |
|---|---|---|
| GET | /health | Public |

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | /auth/register | Public |
| POST | /auth/login | Public |
| POST | /auth/refresh-token | Refresh token |
| POST | /auth/logout | Refresh token |
| POST | /auth/logout-all | Authenticated |
| GET | /auth/me | Authenticated |

### Email Verification

| Method | Endpoint | Access |
|---|---|---|
| GET | /auth/verify-email/:token | Verification token |
| POST | /auth/verify-email/:token | Verification token |
| GET | /auth/verify-pending-email/:token | Verification token |
| POST | /auth/verify-pending-email/:token | Verification token |
| POST | /email/resend-verification | Public |

### Password Recovery

| Method | Endpoint | Access |
|---|---|---|
| POST | /password/forgot-password | Public |
| POST | /password/reset-password | Reset token |

### User Profile

| Method | Endpoint | Access |
|---|---|---|
| GET | /user/dashboard | User |
| PATCH | /user/profile | Authenticated |
| POST | /user/profile-image | Authenticated |
| GET | /user/profile-image | Authenticated |
| DELETE | /user/profile-image | Authenticated |

### Administration

| Method | Endpoint | Access |
|---|---|---|
| GET | /admin/dashboard | Admin |

### AI Security Analysis

| Method | Endpoint | Access |
|---|---|---|
| POST | /ai/security-analysis | Authenticated |

## Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as AuthPro API
    participant D as MongoDB

    C->>A: Login with email and password
    A->>D: Validate user credentials
    A->>D: Create session
    A-->>C: Access token and refresh token
    C->>A: Protected request with access token
    A->>D: Validate active session
    A-->>C: Protected response
    C->>A: Refresh token request
    A->>D: Validate and rotate refresh token
    A-->>C: Updated token pair
    C->>A: Logout
    A->>D: Revoke session
    A-->>C: Logout successful
```

## Profile Image Storage

Profile images are stored in a private Amazon S3 bucket.

Supported formats:

- JPEG
- PNG
- WebP

Maximum upload size: 2 MiB.

The upload endpoint accepts multipart/form-data using the
field name profileImage.

MongoDB stores the S3 object key instead of a permanent
public image URL.

Presigned URLs expire after 300 seconds.

## AI Security Analysis

The AI endpoint analyzes limited account security information:

- Email verification status
- Account activation status
- Active session count
- Other active session count

The local model generates a structured security report
containing observations, potential exposures, recommendations,
and a final assessment.

AI responses are validated against a Zod schema.

Response metadata includes model information, inference time,
token usage, and schema validation status.

AI-generated recommendations are advisory and are not a
replacement for deterministic security controls.

## API Testing with Postman

The repository includes a Postman collection containing
38 saved requests organized into 11 folders.

Import both JSON files from the postman directory.

Select the local development environment and configure
your test credentials locally.

Run the "00 Smoke test" folder for basic API verification.

Other requests may require manual email tokens, administrator
credentials, image files, or additional setup.

Do not run the complete collection against production data.

## Automated Integration Testing

AuthPro uses the native Node.js Test Runner, strict assertions,
and the built-in Fetch API without additional testing packages.

Configure test credentials:

```bash
cp .env.test.example .env.test
```

Use a dedicated verified account with the user role.

Start the backend in a separate terminal and run:

```bash
npm run test:smoke
```

The test suite covers:

- API health
- User login
- JWT pair response
- Authenticated profile access
- User dashboard access
- Missing token rejection
- Invalid token rejection
- Unauthorized admin access rejection
- Test session logout

The suite creates a test session and attempts to revoke it
after execution.

## Verified Development Results

Recorded during local development on December 21, 2026.

| Metric | Result |
|---|---|
| API method/path combinations | 21 |
| Postman saved requests | 38 |
| Postman smoke assertions | 12/12 passed |
| Native test runner results | 9/9 passed |
| Native test duration | 874.14 ms |
| Reported npm vulnerabilities | 0 |
| AI model | Qwen3 4B |
| Observed AI inference speed | 20.68 tokens/sec |

Native test results include eight subtests and one parent test.

These results represent individual local development runs,
not production performance benchmarks or complete API coverage.

## Dependency Audit

```bash
npm audit
```

Production dependencies only:

```bash
npm audit --omit=dev
```

The last recorded audit reported zero vulnerabilities.

Dependency audit results may change as new advisories appear.

## Security and Known Limitations

- This is a portfolio backend project, not an independently
  audited production identity provider.
- Smoke tests do not cover every API workflow.
- Redis cache recovery is designed for the current local
  deployment and is not a distributed consistency guarantee.
- MongoDB and S3 operations are not a single atomic transaction.
  Failed object cleanup may require manual recovery.
- File signature validation is not a full malware scan.
- AI schema validation checks response structure, not factual
  correctness or the accuracy of every recommendation.
- Production deployment requires HTTPS, secret management,
  protected Redis networking, monitoring, and further testing.
- AWS and external service usage limits depend on account plans.

## License

ISC — see the license information in package.json.
