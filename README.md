# Harmoniq

## About the Project

**Harmoniq** is a team Fullstack project developed as part of the GoIT educational program.

The team's goal is to implement the project according to the technical requirements while following a consistent development process, coding standards, and team collaboration rules.

---

## Links

### GitHub

https://github.com/yulia-fig/harmoniq-project

## Technology Stack

| Category | Technologies |
| --- | --- |
| Frontend | HTML5, CSS3, TypeScript, React, Next.js (App Router), CSS Modules |
| Frontend API Layer | Next.js Route Handlers (proxy/BFF to Express Backend) |
| Backend | Node.js, Express, JavaScript |
| Database | MongoDB, Mongoose |
| API | REST API, Axios, TanStack Query |
| Authentication | JWT, Bcrypt |
| Forms | Formik |
| Validation | Yup |
| Global State | Zustand |
| Notifications | react-hot-toast |
| Upload | Multer, Cloudinary |
| Tools | Git, GitHub, npm, ESLint, Prettier, VS Code |
| Design | Figma |
| Deployment | Vercel / Render |

### Usage Rules

- Axios is used in the frontend service/API layer for requests to `/api/...`.
- TanStack Query is used for server state, caching, and mutations.
- Next.js Route Handlers use `fetch` / `proxyToBackend` to proxy requests to the Express Backend.
- Formik + Yup are used for forms and their validation.
- Zustand is used for global client state.
- react-hot-toast is used for toast notifications.
- `alert()` is not used for user-facing notifications.
- Multer + Cloudinary are used for image uploads.

---

## Architecture

The project is organized as a monorepo and consists of two main parts:

- `frontend/` — a Next.js application based on the App Router;
- `backend/` — a separate REST API built with Node.js and Express.

Next.js Route Handlers are located in the frontend and are used as a proxy/BFF between the client application and the Express Backend.

The Express Backend is responsible for business logic, authentication, data processing, and interaction with MongoDB through Mongoose.

## Core Principles

- A modern technology stack is used to develop the Fullstack application.
- The frontend is implemented with Next.js (App Router), while the backend is a separate REST API built with Node.js + Express.
- Communication between the client and server is handled through a REST API.
- Version control is managed with Git and GitHub.
- ESLint and Prettier are used to maintain a consistent code style.

---

## Documentation

Before starting work, every team member should review the current documentation. Canonical file names:

| Document | Purpose |
| --- | --- |
| `README.md` | General project information and documentation navigation |
| `TEAM_RULES.md` | Team workflow rules |
| `GIT_WORKFLOW.md` | Git, Pull Request, and production workflow |
| `OWNERSHIP_MAP.md` | Canonical ownership zones and project structure |
| `API_CONTRACT.md` | Canonical REST API endpoints and request/response contracts |
| `API_CONVENTIONS.md` | Shared HTTP/API conventions |
| `DATABASE_ARTICLE_CONTRACT.md` | MongoDB/Mongoose Article contract and legacy data migration |
| `FRONTEND_LAYOUT_GUIDE.md` | Shared UI, layout, responsive, and frontend integration rules |
| `TL_MASTER_LIST.md` | Centralized TL/shared-core project state |

---

## Getting Started

1. Review the documentation.
2. Create your own feature branch.
3. Start working on your assigned task.

---

## Communication

The team's primary communication channel is **Slack**.
The backup communication channel is **Telegram**.
If questions arise regarding implementation, architecture, or project organization, contact the Team Lead or discuss the matter in the team chat.

---

## Canonical API and Validation Contract

Base path for the Express Backend:

```text
/api
```

Canonical rules:

- API responses use `id`; MongoDB `_id` remains an internal field.
- User API responses use `avatarUrl`, rather than mixing `avatar` / `avatarUrl`.
- An invalid MongoDB ObjectId returns `400`.
- An unauthorized private request returns `401`.
- An attempt to modify or delete someone else's resource returns `403`.
- A missing resource returns `404`.
- Upload/Multer validation errors must return a controlled `4xx`, not `500`.
- Private endpoints use a Bearer access token through the shared API client.
- Frontend validation must match Backend validation.

### Pagination

Canonical parameter names:

```text
page
perPage
```

For:

```text
GET /api/users
```

use:

```text
page
perPage
sort
```

`limit` is not part of the canonical `/users` contract.

Top Creators:

```http
GET /api/users?page=1&perPage=6&sort=articlesAmount
```

For:

```text
GET /api/articles
```

the current implementation additionally supports `filter`, `authorId`, `excludeId`, and `limit`.

### Bookmarks

Canonical bookmark deletion:

```http
DELETE /api/users/me/bookmarks/:articleId
```

`articleId` is not passed in the DELETE body.

### Create Article

Canonical `multipart/form-data`:

```text
title             required, 3..48
article           required, 100..4000
publicationDate   required, YYYY-MM-DD
image             required, JPEG/PNG/WEBP, max 1 MB
```

The client does not send:

```text
authorId
description
category
viewsCount
imageUrl
imagePublicId
```

The author is determined from the authenticated user.

`description` is generated by the Backend from `article`.

### PATCH Article

Client-editable fields:

```text
title
article
publicationDate
image
```

All fields are optional, but at least one field or an image must be provided.

If a field is provided, it uses the same validation constraints as Create Article.

---

## API Ownership

| Owner | Endpoint |
| --- | --- |
| #2 | `POST /api/auth/register`, check-email mode |
| #3 | `POST /api/auth/login` |
| #4 | `POST/DELETE /api/auth/session` |
| #5 | `GET/PATCH /api/users/me` |
| #6 | `GET /api/users` |
| #7 | `GET /api/users/:userId` |
| #8 | `GET /api/users/:userId/articles` |
| #9 | `GET/POST /api/users/me/bookmarks`, `DELETE /api/users/me/bookmarks/:articleId` |
| #10 | `GET /api/articles/:articleId` |
| #11 | `GET /api/articles` |
| #12 | `PATCH/DELETE /api/articles/:articleId` |
| #13 | `POST /api/articles` |
| Team Lead / shared | `GET /api/health`, shared API/auth/validation infrastructure |

---

## Contract Change Rule

During stabilization, route, query parameter, body/FormData field, response field, validation rule, or status code must not be changed unilaterally.

Process:

1. Verify the rule against the actual `develop` branch.
2. Discuss any discrepancy with the Team Lead before implementation.
3. After approval, update the Backend, Frontend, shared types, QA cases, and documentation synchronously.
4. Do not add aliases or duplicate parameters solely for compatibility with outdated documentation.

---

## Documentation Currency

Documentation is part of the project.

If development processes or architecture change, the relevant documents should be updated accordingly.
