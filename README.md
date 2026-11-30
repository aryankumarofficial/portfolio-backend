# Portfolio Backend API

A Fastify-based REST API backend for my portfolio website, built with Bun and PostgreSQL.

## Tech Stack

- **Runtime**: [Bun](https://bun.com)
- **Framework**: Fastify v5
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: JWT with httpOnly cookies
- **Password Hashing**: Argon2
- **AI Moderation**: GROQ SDK
- **Validation**: Zod

## Features

- Contact form submission with AI content moderation
- Admin authentication (login/logout)
- Message management (view and mark as read)
- Rate limiting
- CORS configuration
- JWT-based session management

## Prerequisites

- Bun runtime
- PostgreSQL database
- Optional Groq API key for moderation. Without it, saved enquiries stay pending for manual review.

## Environment Variables

Create a `.env` file with the following:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/dbname
JWT_SECRET=your-secret-key
GROQ_API_KEY=your-groq-api-key
PORT=5000
# auth - used at seeding
ADMIN_EMAIL=admin-email
ADMIN_PASSWORD=admin-password
```

## Installation

```bash
bun install
```

## Database Setup

```bash
# Apply committed migrations before deploying the API
bun run db:migrate

# (Optional) Open Drizzle Studio
bun run db:studio
```

## Running the Server

```bash
# Development (with watch mode)
bun run dev

# Production
bun run start
```

## Seed Admin User

```bash
bun run seed
```

## API Endpoints

| Method | Endpoint        | Description          | Auth |
| ------ | --------------- | -------------------- | ---- |
| POST   | `/auth/login`   | Admin login          | No   |
| POST   | `/auth/logout`  | Admin logout         | Yes  |
| POST   | `/contact`      | Submit contact form  | No   |
| GET    | `/messages`     | Read inbox enquiries     | Yes  |
| PATCH  | `/messages/:id` | Mark message as read | Yes  |

## Applications and inbox reads

The [public portfolio](https://github.com/aryankumarofficial/personal-portfolio) owns the project records, homepage and prices. Its contact form posts to `src/routes/contact.ts`. The API validates the submission and writes it to PostgreSQL before moderation. The [admin dashboard](https://github.com/aryankumarofficial/portfolio-admin) authenticates via cookie and reads or updates enquiries through `src/routes/message.ts`.

The dashboard calls `GET /messages?paged=true` for up to 25 records, newest first. Pass the returned `nextCursor` as the URL-encoded `cursor` parameter for the next page. A null cursor marks the end. Existing clients calling `GET /messages` continue to receive the original array.

## License

[MIT](LICENSE)
