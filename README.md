# Articles API

A secure REST API for publishing articles with images. Users can register, log in, and manage their own articles. Each article can have up to 5 images, which are stored in Cloudinary.

Built with Node.js, Express, MongoDB, and JSON Web Tokens (JWT).

---

## Table of Contents

1. [What This API Does](#what-this-api-does)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Getting Started](#getting-started)
5. [How the API Works](#how-the-api-works)
6. [Quick Walkthrough](#quick-walkthrough)
7. [API Reference](#api-reference)
8. [Working With Images](#working-with-images)
9. [Errors and Status Codes](#errors-and-status-codes)
10. [Deploying to Render](#deploying-to-render)
11. [Troubleshooting](#troubleshooting)
12. [Security Notes](#security-notes)

---

## What This API Does

- **Register and log in.** Passwords are hashed, and logging in returns a token that proves who you are.
- **Create, read, update, and delete articles.** Everyone who is logged in can read all articles, but only an article's author can change or delete it.
- **Attach images to articles.** Upload up to 5 JPG or PNG images per article. Images are stored in Cloudinary, and their links are saved with the article.
- **Search and paginate.** Find articles by keyword and browse them page by page.

---

## Tech Stack

| Tool | Purpose |
|---|---|
| Node.js + Express 5 | Web server and routing |
| MongoDB + Mongoose | Database and data models |
| JSON Web Tokens | Login sessions |
| bcrypt | Password hashing |
| Joi | Validating incoming data |
| Multer | Receiving uploaded files |
| Cloudinary | Storing and serving images |
| dotenv | Loading environment variables |
| nodemon | Auto-restart during development |

---

## Project Structure

```
.
├── server.js                      # Entry point: checks env vars, connects DB, starts server
├── package.json
├── .env                           # Your secrets (never commit this file)
└── src/
    ├── app.js                     # Builds the Express app and mounts routes
    ├── config/
    │   ├── db.js                  # MongoDB connection
    │   ├── cloudinary.js          # Cloudinary setup
    │   └── environment_variable_check.js   # Stops the app if a variable is missing
    ├── routes/
    │   ├── user_routes.js         # /api/auth/...
    │   └── article_routes.js      # /api/articles/...
    ├── validators/                # Check incoming data before it reaches controllers
    ├── schemas/                   # Joi rules (what valid data looks like)
    ├── controllers/               # The actual logic for each endpoint
    ├── middlewares/
    │   ├── require_auth.js        # Blocks requests without a valid token
    │   ├── require_ownership.js   # Blocks users from editing others' articles
    │   ├── uploads.js             # Multer: receives files and checks them
    │   ├── cloudinary_upload.js   # Sends received files to Cloudinary
    │   ├── logger.js              # Logs every request
    │   └── error_handler.js       # Turns errors into clean JSON responses
    ├── models/                    # Database structure (User, Article)
    └── utils/                     # Small helpers (password hashing, temp files, etc.)
```

**How a request flows:** route → validator → middleware → controller → response. If anything fails along the way, the error handler sends a clear JSON message.

---

## Getting Started

### Prerequisites

- **Node.js** 20 or later ([nodejs.org](https://nodejs.org))
- A **MongoDB** database. The free tier of [MongoDB Atlas](https://www.mongodb.com/atlas) works well.
- A free **Cloudinary** account ([cloudinary.com](https://cloudinary.com))
- A tool for testing requests, such as [Postman](https://www.postman.com) or `curl`

### 1. Install dependencies

```bash
npm install
```

### 2. Create your `.env` file

In the project root, create a file named `.env`:

```env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/articles
JWT_SECRET=replace-with-a-long-random-string
CLOUDINARY_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

| Variable | What it is |
|---|---|
| `PORT` | The port the server listens on |
| `MONGODB_URI` | Connection string from MongoDB Atlas |
| `JWT_SECRET` | A private string used to sign login tokens. Make it long and random. |
| `CLOUDINARY_NAME` | Your Cloudinary cloud name (on your Cloudinary dashboard) |
| `CLOUDINARY_API_KEY` | Your Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Your Cloudinary API secret |

All six are required. If any is missing, the app stops at startup and tells you which one.

To generate a strong `JWT_SECRET`, run:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Run the server

```bash
npm run dev     # development: restarts automatically when you edit files
npm start       # production: runs normally
```

You should see:

```
MongoDB connected successfully
Server running on port 3000
```

Your API is now available at `http://localhost:3000/api`.

---

## How the API Works

### Base URL

```
http://localhost:3000/api
```

### Authentication in plain words

Most endpoints are protected. The flow is:

1. **Sign up** once with your name, email, and password.
2. **Log in.** The server replies with a **token**, a long string that proves who you are. It is valid for 7 days.
3. **Send the token** with every protected request in this header:

```
Authorization: Bearer <your-token>
```

If the header is missing or the token is wrong or expired, you get a `401` error. In Postman, open the **Authorization** tab, choose **Bearer Token**, and paste the token.

### What you can and cannot do

| Action | Who can do it |
|---|---|
| Sign up and log in | Anyone |
| Read articles | Any logged-in user |
| Create an article | Any logged-in user |
| Update or delete an article | Only the article's author |

### Data format

- Requests and responses use **JSON**, except when uploading images (see [Working With Images](#working-with-images)).
- Every article has an `author` (the user who created it).

---

## Quick Walkthrough

These `curl` commands go through the whole flow. Replace the token where shown.

**1. Sign up**

```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Obi","email":"ada@example.com","password":"password123"}'
```

**2. Log in and copy the `token` from the response**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","password":"password123"}'
```

**3. Create an article with two images**

```bash
curl -X POST http://localhost:3000/api/articles \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "title=My first article" \
  -F "content=This is the body of my very first article." \
  -F "images=@./photo1.jpg" \
  -F "images=@./photo2.png"
```

**4. List articles**

```bash
curl http://localhost:3000/api/articles \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## API Reference

All article routes and the upload route require the `Authorization` header.

### Authentication

#### `POST /api/auth/signup`

Creates a new account.

**Body (JSON)**

| Field | Rules |
|---|---|
| `name` | Required, at least 2 characters |
| `email` | Required, must be a valid email |
| `password` | Required, at least 8 characters |

**Success (`201`)**

```json
{ "message": "User registered successfully" }
```

**Possible errors:** `400` for invalid data or an email that is already registered.

#### `POST /api/auth/login`

Logs in and returns a token.

**Body (JSON)**

| Field | Rules |
|---|---|
| `email` | Required, valid email |
| `password` | Required |

**Success (`200`)**

```json
{
  "message": "User logged in",
  "user": { "_id": "665f...", "email": "ada@example.com", "name": "Ada Obi" },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Possible errors:** `400` for invalid data, `401` for wrong email or password.

---

### Articles

#### `POST /api/articles`

Creates an article, optionally with images.

**Body**

| Field | Rules |
|---|---|
| `title` | Required, at least 5 characters |
| `content` | Required, at least 20 characters |
| `images` | Optional, up to 5 files (JPG or PNG, 3 MB each). Requires `multipart/form-data`. |

Without images you can send normal JSON. With images, use form-data.

**Success (`201`)**

```json
{
  "message": "Article created",
  "data": {
    "_id": "6660...",
    "title": "My first article",
    "content": "This is the body of my very first article.",
    "author": "665f...",
    "images": [
      {
        "url": "https://res.cloudinary.com/.../uploads/abc123.jpg",
        "publicId": "uploads/abc123"
      }
    ],
    "createdAt": "2026-12-06T10:00:00.000Z",
    "updatedAt": "2026-12-06T10:00:00.000Z"
  }
}
```

#### `GET /api/articles`

Lists articles, newest first.

**Query parameters (all optional)**

| Parameter | Default | Meaning |
|---|---|---|
| `page` | `1` | Which page to return |
| `limit` | `10` | Articles per page |
| `search` | none | Keyword to look for in the title or content (not case-sensitive) |

Example: `GET /api/articles?search=node&page=2&limit=5`

**Success (`200`)**

```json
{
  "data": [
    {
      "_id": "6660...",
      "title": "My first article",
      "content": "This is the body of my very first article.",
      "author": { "_id": "665f...", "name": "Ada Obi", "email": "ada@example.com" },
      "images": [],
      "createdAt": "2026-12-06T10:00:00.000Z",
      "updatedAt": "2026-12-06T10:00:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 1 }
}
```

`meta.total` is the total number of matching articles, which is useful for building page controls.

#### `GET /api/articles/:id`

Returns one article.

**Success (`200`)**

```json
{ "message": "Article found", "data": { "...": "the article" } }
```

**Possible errors:** `404` if the article does not exist.

#### `PUT /api/articles/:id`

Updates an article. **Only the author can do this.** Send only the fields you want to change.

**Body**

| Field | Meaning |
|---|---|
| `title` | New title (at least 5 characters) |
| `content` | New content (at least 20 characters) |
| `images` | New image files to add |
| `removeImages` | The `publicId` of each image to remove (repeat the field for several) |

Existing images stay unless you list them in `removeImages`. The article can never hold more than 5 images in total after the update.

**Example: replace one image and change the title**

```bash
curl -X PUT http://localhost:3000/api/articles/ARTICLE_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "title=An updated title" \
  -F "removeImages=uploads/abc123" \
  -F "images=@./new-photo.jpg"
```

**Success (`200`)**

```json
{ "message": "Article updated", "data": { "...": "the updated article" } }
```

**Possible errors:** `400` for invalid data or more than 5 images in total, `403` if you are not the author, `404` if the article does not exist.

#### `DELETE /api/articles/:id`

Deletes an article and all its images from Cloudinary. **Only the author can do this.**

**Success (`200`)**

```json
{ "message": "Article deleted" }
```

**Possible errors:** `403` if you are not the author, `404` if the article does not exist.

---

### Standalone image upload

#### `POST /api/auth/uploads`

Uploads images to Cloudinary without attaching them to an article. Most users will not need this, because creating or updating an article already handles images.

**Body (form-data):** up to 5 files under the key `image`.

**Success (`201`)**

```json
{
  "message": "Files uploaded successfully",
  "files": [
    { "filename": "uploads/abc123", "url": "https://res.cloudinary.com/.../abc123.jpg" }
  ]
}
```

**Possible errors:** `400` if no file was sent or the file type or size is not allowed.

---

## Working With Images

**Rules**

| Rule | Value |
|---|---|
| Allowed types | JPG and PNG |
| Maximum size | 3 MB per file |
| Maximum per article | 5 images |

**How uploads work behind the scenes**

1. Your files arrive at the server and are saved briefly in a temporary folder.
2. The server uploads them to Cloudinary.
3. The server deletes the temporary copies, even if something goes wrong.
4. The Cloudinary link and `publicId` are saved on the article.

**Sending images in Postman**

1. Choose **Body**, then **form-data**.
2. Add the text fields (`title`, `content`).
3. Add a field named `images`, change its type from *Text* to *File*, and choose a file.
4. For more images, add another field with the same name, `images`.

**Why `publicId` matters:** it is Cloudinary's identifier for the image. You need it to remove an image through `removeImages`.

---

## Errors and Status Codes

Errors come back as JSON with a helpful message, for example:

```json
{ "error": "\"title\" length must be at least 5 characters long" }
```

| Code | Meaning | Typical cause |
|---|---|---|
| `200` | OK | Request succeeded |
| `201` | Created | Account, article, or upload created |
| `400` | Bad request | Invalid data, wrong file type, file too large, too many images |
| `401` | Unauthorized | Missing, invalid, or expired token, or wrong login details |
| `403` | Forbidden | You are trying to change someone else's article |
| `404` | Not found | The article or user does not exist |
| `500` | Server error | Something unexpected went wrong on the server |

---

## Deploying to Render

1. Push your code to GitHub. Make sure `.env` is **not** included (see [Security Notes](#security-notes)).
2. On [Render](https://render.com), create a new **Web Service** and connect your repository.
3. Use these settings:

   | Setting | Value |
   |---|---|
   | Build Command | `npm install` |
   | Start Command | `npm start` |

4. Under **Environment**, add `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Render sets `PORT` for you automatically.
5. In MongoDB Atlas, open **Network Access** and allow Render to connect. For a simple setup, allow access from anywhere (`0.0.0.0/0`), and keep a strong database password.
6. Deploy. Your base URL will look like `https://your-app.onrender.com/api`.

Render's disk is temporary, which is why images are stored in Cloudinary and not on the server. The temporary upload files are deleted right after each request.

---

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| `Missing required environment variables: ...` | A variable is missing from `.env` (or from Render's Environment tab). Add it and restart. |
| `DB connection failed` | Check `MONGODB_URI`, your database password, and that your IP is allowed in MongoDB Atlas. |
| `401` on every request | The `Authorization` header is missing, or is not in the form `Bearer <token>` (note the space). The token may also have expired, so log in again. |
| `403 Forbidden` on update or delete | You can only change articles you created. |
| `Only JPG and PNG images are allowed` | Convert the file to JPG or PNG. |
| `File too large` | Keep each image under 3 MB. |
| Images are ignored when creating an article | Make sure you chose **form-data** (not raw JSON) and the field name is exactly `images`. |
| `Unexpected field` | The file field name is wrong. Use `images` for articles and `image` for `/api/auth/uploads`. |
| Cannot reach the API on Render at first | Free instances sleep when idle, so the first request may take about a minute. |

---

## Security Notes

- **Never commit `.env`.** Add it to `.gitignore`:

  ```
  node_modules
  .env
  ```

- Use a long, random `JWT_SECRET`, and use a different one in production than in development.
- If a secret is ever exposed (for example, pushed to GitHub), replace it immediately.
- Passwords are never stored in plain text. They are hashed with bcrypt before saving.
- Users can only modify their own articles. This is enforced on the server, not just in the client.

---

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Starts the server with Node |
| `npm run dev` | Starts the server with nodemon (auto-restarts on changes) |
