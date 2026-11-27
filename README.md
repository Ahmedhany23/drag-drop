# Drag & Drop Project Manager

A full-stack task board for organizing projects into custom lists and moving work between stages with drag and drop. The repository includes a TypeScript browser client, a Sass design system, and an Express API backed by Supabase.

## Features

### Project board

- Create custom lists to represent stages in a workflow.
- Add projects with a title and description, then assign them to a list.
- Drag a project card to another list to change its status.
- Edit or delete projects and lists with confirmation and form dialogs.
- Deleting a list also deletes the projects assigned to it.
- See validation feedback, alerts, confirmations, and toast messages in the interface.

### Accounts and profile

- Register and log in with email and password.
- Keep sessions with short-lived access tokens and refresh tokens stored in HTTP-only cookies.
- Recover a password through an emailed one-time code, with expiration, attempt limits, and resend cooldown.
- Change a password and upload a profile picture.
- Protect dashboard, list, project, and profile API routes with authentication.

## Screenshots

Screenshot of the existing TypeScript board components, populated with local sample data:

![Task board with sample tasks in To do, In progress, and Done](frontend/docs/screenshots/board.png)

## Technology

- **Frontend:** TypeScript, Sass, native browser drag-and-drop API
- **Backend:** Node.js, Express, TypeScript
- **Data and storage:** Supabase
- **Authentication:** bcrypt password hashing, JWT access/refresh tokens, HTTP-only cookies
- **Password reset email:** EmailJS
- **Image uploads:** Multer memory storage and Supabase storage

## Project structure

```text
frontend/
  src/scripts/       Browser logic, UI components, API clients, and state
  src/sass/          Sass entry point, layout styles, and design variables
backend/
  src/controllers/   Authentication, list, and project handlers
  src/routes/        Express API routes
  src/middleware/    Authentication and image-upload middleware
  src/services/      Email service
```

## Getting started

### Preview the frontend without backend credentials

The board has an offline preview mode that uses the same components and Sass styles as the application. From the `frontend` directory, install dependencies and start the frontend:

```bash
npm install
npm run dev
```

Open `http://localhost:3000/dashboard.html?demo=1`. The sample lists and projects are held in memory, so no Supabase, EmailJS, or backend configuration is needed. Changes made in preview mode reset when the page reloads.

### Prerequisites

- Node.js and npm
- A Supabase project with the tables and storage bucket expected by the backend
- EmailJS credentials and template for password-reset codes

### Configure the backend

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=replace-with-a-long-random-secret
SUPABASE_URL=your-supabase-project-url
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
EMAILJS_SERVICE_ID=your-emailjs-service-id
EMAILJS_TEMPLATE_ID=your-emailjs-template-id
EMAILJS_PUBLIC_KEY=your-emailjs-public-key
EMAILJS_PRIVATE_KEY=your-emailjs-private-key
```

Keep the service-role key and EmailJS private key secret. The API currently allows browser requests from `http://localhost:3000` and the frontend API client targets `http://localhost:5000/api`.

Install dependencies and start the API:

```bash
cd backend
npm install
npm run dev
```

### Build the frontend

```bash
cd frontend
npm install
npm run sass:build
npm run ts
```

The frontend development script also starts a static server and TypeScript/Sass watch processes:

```bash
npm run dev
```

The frontend includes `dashboard.html` and the component templates required by the board. The screenshot above shows its offline preview mode. The frontend API URL and backend CORS origin are currently configured for local development.

## API overview

All endpoints are prefixed with `/api`. List, project, and profile endpoints require an authenticated session.

| Area | Routes |
| --- | --- |
| Authentication | `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/refresh`, `/auth/me` |
| Password recovery | `/auth/forgot-password`, `/auth/verify-reset-otp`, `/auth/reset-password` |
| Profile | `/auth/profile-picture`, `/auth/change-password` |
| Lists | `/lists` and `/lists/:listId` |
| Projects | `/projects`, `/projects/:projectId`, `/projects/:projectId/status` |

## Development notes

- Frontend TypeScript compiles from `frontend/src/scripts` into `frontend/dist/scripts`.
- Sass is compiled from `frontend/src/sass/main.scss` to `frontend/dist/main.css`.
- The Express API defaults to port `5000`; its development CORS origin is `http://localhost:3000`.
- Backend tests can be run with `cd backend && npm test`.
