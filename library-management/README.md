# Library Management System API

A RESTful backend application for managing a library with role-based authentication. Built with Node.js, Express.js, MongoDB, and JWT.

---

## Features

- **Role-based access control** — Librarian and Member roles
- **JWT Authentication** — Secure, stateless auth
- **Bcrypt password hashing** — Industry-standard security
- **Full CRUD for books** — Librarians can add, view, update, delete books
- **Borrow & Return system** — Members borrow/return with quantity tracking
- **Duplicate borrow prevention** — Can't borrow same book twice without returning
- **Pagination** — On books and members endpoints
- **Search & Filter** — Search books by title/author; filter by category
- **Input validation** — All fields validated with meaningful error messages
- **Consistent error handling** — Uniform JSON error responses

---

## Tech Stack

| Layer          | Technology              |
|----------------|-------------------------|
| Runtime        | Node.js                 |
| Framework      | Express.js              |
| Database       | MongoDB + Mongoose      |
| Authentication | JWT (jsonwebtoken)      |
| Password Hash  | bcryptjs                |
| Validation     | express-validator       |
| Environment    | dotenv                  |

---

## Project Structure

```
library-management/
├── src/
│   ├── config/
│   │   └── db.js                   # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js      # Register & Login logic
│   │   ├── book.controller.js      # Book CRUD + Borrow/Return
│   │   └── member.controller.js    # Member management + My Books
│   ├── middleware/
│   │   ├── auth.middleware.js      # JWT verification
│   │   ├── role.middleware.js      # Role-based authorization
│   │   └── validate.middleware.js  # express-validator error handler
│   ├── models/
│   │   ├── User.js                 # User schema (name, email, password, role)
│   │   ├── Book.js                 # Book schema (title, author, isbn, etc.)
│   │   └── BorrowRecord.js         # Borrow history (userId, bookId, dates)
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── book.routes.js
│   │   └── member.routes.js
│   ├── validators/
│   │   ├── auth.validators.js
│   │   └── book.validators.js
│   └── app.js                      # Express app configuration
├── scripts/
│   └── seedLibrarian.js            # Creates initial librarian account
├── .env.example                    # Environment variable template
├── .gitignore
├── package.json
├── server.js                       # Application entry point
└── README.md
```

---

## Database Design

### Collections

**users**
```
_id, name, email (unique), password (hashed), role ('librarian'|'member'), createdAt, updatedAt
```

**books**
```
_id, title, author, isbn (unique), category, quantity, availableQuantity, createdAt, updatedAt
```

**borrowrecords**
```
_id, userId (ref: User), bookId (ref: Book), borrowedAt, returnedAt (null = active borrow), createdAt, updatedAt
```

> Active borrow is determined by `returnedAt === null`. This prevents duplicate borrows and enables borrow history tracking.

---

## Installation & Setup

### Prerequisites

- Node.js v18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))
- npm

### Steps

**1. Clone the repository**
```bash
git clone <your-repo-url>
cd library-management
```

**2. Install dependencies**
```bash
npm install
```

**3. Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` with your values:
```
PORT=5000
DATABASE_URL=mongodb://localhost:27017/library_management
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d
```

**4. Seed the librarian account**
```bash
npm run seed
```
This creates a librarian with:
- Email: `librarian@library.com`
- Password: `librarian123`

**5. Start the server**

Development (auto-reload):
```bash
npm run dev
```

Production:
```bash
npm start
```

The API will be available at `http://localhost:5000`

Health check: `GET http://localhost:5000/health`

---

## Environment Variables

| Variable        | Description                         | Example                                |
|-----------------|-------------------------------------|----------------------------------------|
| `PORT`          | Server port                         | `5000`                                 |
| `DATABASE_URL`  | MongoDB connection string           | `mongodb://localhost:27017/library_db` |
| `JWT_SECRET`    | Secret key for signing JWTs         | `my_secret_key_abc123`                 |
| `JWT_EXPIRES_IN`| JWT expiry duration                 | `7d`                                   |

---

## API Documentation

All responses follow this structure:

**Success:**
```json
{ "success": true, "data": { ... } }
```

**Error:**
```json
{ "success": false, "message": "Descriptive error message." }
```

---

### Authentication

#### Register (Member only)
```
POST /api/auth/register
```
> Note: `role` in the request body is ignored. All registrations create `member` accounts.

**Request:**
```json
{
  "name": "Rohith Kumar",
  "email": "rohith@example.com",
  "password": "password123"
}
```

**Response `201`:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "...", "name": "Rohith Kumar", "email": "rohith@example.com", "role": "member" }
  }
}
```

---

#### Login
```
POST /api/auth/login
```

**Request:**
```json
{
  "email": "rohith@example.com",
  "password": "password123"
}
```

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": "...", "name": "Rohith Kumar", "email": "rohith@example.com", "role": "member" }
  }
}
```

---

### Books

All book endpoints require `Authorization: Bearer <token>` header.

#### Get All Books (Both roles)
```
GET /api/books
```

**Query Parameters (all optional):**
| Param      | Description                         | Example          |
|------------|-------------------------------------|------------------|
| `search`   | Search by title or author           | `?search=harry`  |
| `category` | Filter by category                  | `?category=fiction` |
| `page`     | Page number (default: 1)            | `?page=2`        |
| `limit`    | Results per page (default: 10)      | `?limit=20`      |

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "books": [...],
    "pagination": { "total": 42, "page": 1, "limit": 10, "totalPages": 5 }
  }
}
```

---

#### Get Book by ID (Both roles)
```
GET /api/books/:id
```

---

#### Add Book (Librarian only)
```
POST /api/books
```
**Request:**
```json
{
  "title": "The Pragmatic Programmer",
  "author": "David Thomas",
  "isbn": "978-0-13-595705-9",
  "category": "Technology",
  "quantity": 5,
  "availableQuantity": 5
}
```

---

#### Update Book (Librarian only)
```
PUT /api/books/:id
```
All fields optional. Only send fields you want to update.

---

#### Delete Book (Librarian only)
```
DELETE /api/books/:id
```
> Returns `400` if the book has active borrows.

---

#### Borrow Book (Member only)
```
POST /api/books/:id/borrow
```
**Conditions:**
- Book must have `availableQuantity > 0`
- Member must not have an active borrow of the same book

---

#### Return Book (Member only)
```
POST /api/books/:id/return
```
**Conditions:**
- Member must have an active borrow of this book

---

### Members

#### Get All Members (Librarian only)
```
GET /api/members
```
Supports `?page=` and `?limit=` query parameters.

---

#### Delete Member (Librarian only)
```
DELETE /api/members/:id
```
> Returns `400` if the member has unreturned books.

---

#### My Borrowed Books (Member only)
```
GET /api/members/me/books
```
**Query Parameters (optional):**
| Param    | Description                       | Example          |
|----------|-----------------------------------|------------------|
| `status` | Filter by `active` or `returned`  | `?status=active` |

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "books": [
      {
        "borrowId": "...",
        "book": { "title": "...", "author": "...", "isbn": "...", "category": "..." },
        "borrowedAt": "2024-01-15T10:00:00.000Z",
        "returnedAt": null,
        "status": "active"
      }
    ],
    "total": 1
  }
}
```

---

## HTTP Status Codes

| Code | Meaning                              |
|------|--------------------------------------|
| 200  | OK                                   |
| 201  | Created                              |
| 400  | Bad Request / Validation Error       |
| 401  | Unauthorized (missing/invalid token) |
| 403  | Forbidden (wrong role)               |
| 404  | Not Found                            |
| 409  | Conflict (duplicate email/isbn)      |
| 500  | Internal Server Error                |

---

## Authorization Matrix

| Endpoint                   | Librarian | Member |
|----------------------------|-----------|--------|
| POST /api/auth/register    | ✅        | ✅     |
| POST /api/auth/login       | ✅        | ✅     |
| GET /api/books             | ✅        | ✅     |
| GET /api/books/:id         | ✅        | ✅     |
| POST /api/books            | ✅        | ❌ 403 |
| PUT /api/books/:id         | ✅        | ❌ 403 |
| DELETE /api/books/:id      | ✅        | ❌ 403 |
| POST /api/books/:id/borrow | ❌ 403    | ✅     |
| POST /api/books/:id/return | ❌ 403    | ✅     |
| GET /api/members           | ✅        | ❌ 403 |
| DELETE /api/members/:id    | ✅        | ❌ 403 |
| GET /api/members/me/books  | ❌ 403    | ✅     |
