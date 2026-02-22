# 🧑‍💼 User Management System — Backend

Built with **Node.js + Express + MongoDB** as per the Fovty Solutions task requirements.

---

## 🚀 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose)
- **Auth**: JWT + Google OAuth
- **File Storage**: Cloudinary (profile pictures)
- **Security**: Helmet, XSS-Clean, Mongo-Sanitize, Rate Limiting, bcryptjs

---

## 📁 Project Structure

```
src/
├── config/
│   ├── db.js               # MongoDB connection
│   └── cloudinary.js       # Cloudinary + Multer config
├── controllers/
│   ├── authController.js   # Register, Login, Google OAuth, Refresh
│   ├── userController.js   # Profile update, picture upload, change password
│   └── adminController.js  # CRUD, Block/Unblock, Impersonation
├── middleware/
│   ├── auth.js             # JWT protect, role-based access
│   ├── errorHandler.js     # Global error handler
│   └── validate.js         # express-validator middleware
├── models/
│   ├── User.js             # User schema with indexes
│   ├── OAuthProvider.js    # OAuth provider links
│   ├── PasswordReset.js    # Password reset tokens (TTL)
│   └── ImpersonationLog.js # Admin impersonation audit log
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   └── adminRoutes.js
├── utils/
│   ├── jwt.js              # Token generation & verification
│   └── response.js         # Standard response helpers
├── validators/
│   └── authValidators.js   # express-validator rules
├── app.js                  # Express app setup
├── server.js               # Entry point
└── seedAdmin.js            # Seed first admin
```

---

## ⚙️ Setup & Installation

### 1. Clone and install

```bash
git clone <your-repo-url>
cd backend
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in your `.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://...
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRES_IN=30d
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=https://worldnic-react.vercel.app
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin@123456
```

### 3. Seed the first admin

```bash
node src/seedAdmin.js
```

### 4. Run

```bash
# Development
npm run dev

# Production
npm start
```

---

## 🗄️ MongoDB Schema (ER Diagram)

### Users Collection
| Field                 | Type       | Notes                        |
|-----------------------|------------|------------------------------|
| _id                   | ObjectId   | Primary key                  |
| name                  | String     | Required                     |
| email                 | String     | Unique, indexed              |
| password              | String     | bcrypt hashed, optional      |
| role                  | String     | 'user' or 'admin', indexed   |
| profilePicture        | String     | Cloudinary URL               |
| profilePicturePublicId| String     | Cloudinary public_id         |
| phone                 | String     |                              |
| bio                   | String     | Max 500 chars                |
| isBlocked             | Boolean    | Default false, indexed       |
| isEmailVerified       | Boolean    |                              |
| lastLogin             | Date       |                              |
| createdBy             | ObjectId   | Ref: Users (admin created)   |
| createdAt             | Date       |                              |
| updatedAt             | Date       |                              |

### OAuthProviders Collection
| Field       | Type     | Notes                      |
|-------------|----------|----------------------------|
| userId      | ObjectId | Ref: Users                 |
| provider    | String   | 'google'                   |
| providerId  | String   | Google sub ID              |
| email       | String   |                            |

### PasswordResets Collection
| Field     | Type     | Notes                      |
|-----------|----------|----------------------------|
| userId    | ObjectId | Ref: Users                 |
| token     | String   | Random 32-byte hex         |
| expiresAt | Date     | TTL index, 15 min          |
| used      | Boolean  |                            |

### ImpersonationLogs Collection
| Field         | Type     | Notes              |
|---------------|----------|--------------------|
| adminId       | ObjectId | Ref: Users         |
| targetUserId  | ObjectId | Ref: Users         |
| startedAt     | Date     |                    |
| endedAt       | Date     | Null until stopped |
| ipAddress     | String   |                    |
| userAgent     | String   |                    |

---

## 🔗 API Documentation

### Base URL: `http://localhost:5000/api`

---

### 🔐 Auth Routes `/api/auth`

| Method | Endpoint      | Auth | Description                  |
|--------|---------------|------|------------------------------|
| POST   | /register     | ❌   | Register new user            |
| POST   | /login        | ❌   | Login with email/password    |
| POST   | /google       | ❌   | Google OAuth login/register  |
| POST   | /refresh      | ❌   | Refresh access token         |
| POST   | /logout       | ✅   | Logout & clear cookies       |
| GET    | /me           | ✅   | Get current user             |

**Register body:**
```json
{ "name": "John Doe", "email": "john@example.com", "password": "Password1" }
```

**Login body:**
```json
{ "email": "john@example.com", "password": "Password1" }
```

**Google body:**
```json
{ "token": "<google_id_token>" }
```

---

### 👤 User Routes `/api/users` (all require JWT)

| Method | Endpoint             | Description              |
|--------|----------------------|--------------------------|
| PUT    | /profile             | Update name, phone, bio  |
| PUT    | /profile/picture     | Upload profile picture   |
| PUT    | /change-password     | Change password          |

**Update profile body:**
```json
{ "name": "New Name", "phone": "+1234567890", "bio": "About me..." }
```

**Profile picture:** `multipart/form-data`, field: `profilePicture`

**Change password body:**
```json
{ "currentPassword": "OldPass1", "newPassword": "NewPass1" }
```

---

### 🛡️ Admin Routes `/api/admin` (Admin JWT required)

| Method | Endpoint                      | Description                  |
|--------|-------------------------------|------------------------------|
| GET    | /stats                        | Dashboard stats              |
| GET    | /users                        | List users (paginated)       |
| POST   | /users                        | Create user                  |
| GET    | /users/:id                    | Get single user              |
| PUT    | /users/:id                    | Update user                  |
| DELETE | /users/:id                    | Delete user                  |
| PATCH  | /users/:id/block              | Toggle block/unblock         |
| POST   | /users/:id/impersonate        | Start impersonation          |
| POST   | /impersonate/stop             | Stop impersonation           |
| GET    | /impersonation-logs           | View impersonation audit log |

**Get users query params:**
```
?page=1&limit=10&search=john&role=user&isBlocked=false&sortBy=createdAt&order=desc
```

---

## 🔒 Security Features

- JWT access tokens (7d) + refresh tokens (30d) via httpOnly cookies
- bcrypt password hashing (12 rounds)
- Rate limiting on auth routes (10 req/15min)
- Helmet HTTP headers
- MongoDB injection prevention (mongo-sanitize)
- XSS prevention (xss-clean)
- CORS restricted to frontend URL
- Input validation on all routes
- Admin-only routes with role middleware

---

## 🚢 Deployment (Render / Railway / etc.)

1. Set all environment variables
2. Set `NODE_ENV=production`
3. Run `node src/seedAdmin.js` once to create admin
4. Start command: `npm start`

---

## 📝 License

MIT
