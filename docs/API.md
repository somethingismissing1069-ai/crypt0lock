# CryptoLock API Documentation

Base URL: `http://localhost:5000/api`

## Authentication

All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <access_token>
```

---

## Auth Endpoints

### POST /auth/register
Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass1!",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": { "id": "uuid", "email": "user@example.com", "firstName": "John", "lastName": "Doe" },
    "accessToken": "jwt...",
    "refreshToken": "jwt..."
  }
}
```

### POST /auth/login
Authenticate user and receive tokens.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass1!"
}
```

### POST /auth/logout (Protected)
Revoke refresh token and end session.

### POST /auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{ "refreshToken": "jwt..." }
```

### POST /auth/change-password (Protected)
Change user password.

**Request Body:**
```json
{
  "currentPassword": "OldPass1!",
  "newPassword": "NewPass1!"
}
```

### POST /auth/forgot-password
Request password reset email.

**Request Body:**
```json
{ "email": "user@example.com" }
```

### POST /auth/reset-password
Reset password with token.

**Request Body:**
```json
{
  "token": "reset-token-hex",
  "password": "NewPass1!"
}
```

---

## User Endpoints

### GET /user/profile (Protected)
Get current user profile.

### PUT /user/profile (Protected)
Update user profile.

**Request Body:**
```json
{
  "firstName": "Jane",
  "lastName": "Smith"
}
```

### GET /user/dashboard (Protected)
Get dashboard statistics.

---

## File Endpoints

### POST /files/upload (Protected)
Upload and encrypt files. Uses multipart/form-data.

**Form Data:**
- `files` - One or more files (max 10 files, 100MB each)

**Response (201):**
```json
{
  "success": true,
  "message": "2 file(s) uploaded successfully",
  "data": [
    {
      "id": "uuid",
      "originalName": "document.pdf",
      "mimeType": "application/pdf",
      "originalSize": 1048576,
      "status": "ENCRYPTED",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### GET /files (Protected)
List user files with pagination, search, and sorting.

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `search` - Search by filename
- `sortBy` - Sort field: createdAt, originalName, originalSize, mimeType
- `sortOrder` - asc or desc (default: desc)
- `mimeType` - Filter by MIME type prefix

### GET /files/:id (Protected)
Get file details.

### GET /files/:id/download (Protected)
Download and decrypt a file. Returns the decrypted file as a stream.

### PUT /files/:id (Protected)
Rename a file.

**Request Body:**
```json
{ "name": "new-filename.pdf" }
```

### DELETE /files/:id (Protected)
Delete a file (removes encrypted file and metadata).

---

## Health Check

### GET /health
Check API status.

**Response:**
```json
{
  "success": true,
  "message": "CryptoLock API is running",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "environment": "development"
}
```

---

## Error Responses

All errors follow this format:
```json
{
  "success": false,
  "message": "Error description",
  "errors": [] // Optional validation errors
}
```

**Status Codes:**
- 200 - Success
- 201 - Created
- 400 - Bad Request
- 401 - Unauthorized
- 403 - Forbidden
- 404 - Not Found
- 409 - Conflict
- 422 - Validation Error
- 429 - Too Many Requests
- 500 - Internal Server Error

---

## Rate Limits

- General: 100 requests per 15 minutes
- Auth endpoints: 10 requests per 15 minutes
- File uploads: 50 requests per hour
