# Team Task Manager

Full-stack team-based task management system built with React, Express, MongoDB, and JWT authentication.

This project is designed around role-based and team-based access control:

- `super-admin` manages users and creates teams
- `team-admin` manages team members and team tasks
- `team-member` works on tasks assigned within their team

## Features

- JWT-based authentication
- Bootstrap-only super admin registration
- User management for super admin
- Team creation and team member assignment
- Team-scoped task creation, update, viewing, and soft deletion
- Task filtering, search, sorting, and pagination
- Team dashboard with task summaries
- Responsive React UI with reusable components

## Tech Stack

### Frontend

- React
- React Router
- Axios
- Vite

### Backend

- Node.js
- Express
- MongoDB with Mongoose
- JWT
- bcrypt

## Project Structure

```text
.
├── client/                  # React frontend
│   ├── src/
│   │   ├── api/             # Axios client
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # Auth state
│   │   ├── pages/           # Route-level pages
│   │   └── styles.css       # Global styles
├── server/                  # Express backend
│   ├── src/
│   │   ├── config/          # Environment and DB config
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth and error handling
│   │   ├── models/          # Mongoose models
│   │   ├── routes/          # API route modules
│   │   ├── services/        # Shared access helpers
│   │   └── utils/           # Constants, token helpers, errors
├── package.json             # Root workspace scripts
└── README.md
```

## Role Model

### Super Admin

- Created only during first-time setup
- Can create, update, and delete users
- Can create teams
- Can view all teams
- Can manage tasks across teams

### Team Admin

- Assigned by the super admin as the admin of a specific team
- Can manage members in that team
- Can create, update, and delete tasks in that team

### Team Member

- Can only access teams they belong to
- Can view tasks in their team
- Can update tasks assigned to them

## Authentication Flow

Authentication uses JWT tokens stored on the frontend.

### First-time setup

1. The frontend calls `GET /api/auth/setup-status`
2. If no users exist, the app shows the bootstrap registration form
3. The first registered account becomes the `super-admin`
4. After this, public registration is blocked

### Normal login

1. The user logs in with email and password
2. The backend returns a JWT token
3. The frontend stores the token in `localStorage`
4. Authenticated requests include `Authorization: Bearer <token>`

## Access Rules

- Every task belongs to exactly one team
- Users can only access tasks for teams they are assigned to
- A task can only be assigned to a user who belongs to the same team
- Deleted tasks are soft deleted using `isDeleted: true`

## Prerequisites

Make sure you have:

- Node.js 18+ recommended
- npm 9+ recommended
- MongoDB running locally or a MongoDB Atlas connection string

## Environment Variables

Create a file at `server/.env`.

You can start from:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/team-task-manager
JWT_SECRET=replace-with-a-strong-secret
CLIENT_URL=http://localhost:5173
```

### Variable reference

- `PORT`: backend server port
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: secret used to sign JWT tokens
- `CLIENT_URL`: frontend URL allowed by CORS

## Setup Instructions

### 1. Install dependencies

From the project root:

```bash
npm install
```

If you prefer the workspace script:

```bash
npm run install:all
```

### 2. Configure environment

Copy the example file and adjust values:

```bash
cp server/.env.example server/.env
```

On Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
```

Then update `server/.env` with your MongoDB URI and JWT secret.

### 3. Start the app

Run both frontend and backend from the root:

```bash
npm run dev
```

This starts:

- frontend at `http://localhost:5173`
- backend at `http://localhost:5000`

### 4. Bootstrap the first super admin

When you open the frontend for the first time:

- if there are no users in the database, the app shows the initial setup form
- create the first account there
- that account becomes the `super-admin`

### 5. Create users and teams

After logging in as super admin:

1. Create team admins and team members from the user management panel
2. Create teams
3. Assign users to teams
4. Start creating and managing tasks

## Available Scripts

### Root

- `npm run dev` - runs frontend and backend together
- `npm run build` - builds the frontend
- `npm run install:all` - installs workspace dependencies

### Server

From `server/`:

- `npm run dev` - starts Express with nodemon
- `npm start` - starts Express with Node

### Client

From `client/`:

- `npm run dev` - starts Vite
- `npm run build` - creates production build
- `npm run preview` - previews production build

## API Overview

Base URL:

```text
http://localhost:5000/api
```

Most routes require a JWT token in the `Authorization` header:

```http
Authorization: Bearer <token>
```

## API Endpoints

### Auth

#### `GET /auth/setup-status`

Returns whether the app still needs the first super admin account.

Response:

```json
{
  "requiresSetup": true
}
```

#### `POST /auth/register`

Bootstrap-only registration for the first super admin.

Request:

```json
{
  "name": "Owner",
  "email": "owner@example.com",
  "password": "secret123"
}
```

#### `POST /auth/login`

Logs in an existing user.

Request:

```json
{
  "email": "member@example.com",
  "password": "secret123"
}
```

Response:

```json
{
  "token": "jwt-token",
  "user": {
    "_id": "user-id",
    "name": "Member Name",
    "email": "member@example.com",
    "role": "team-member",
    "teams": []
  }
}
```

#### `GET /auth/me`

Returns the currently authenticated user.

### Users

All user management routes are intended for super admin, except the assignable-user lookup which is used by team managers.

#### `GET /users`

Returns all users.

#### `POST /users`

Creates a new user.

Request:

```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "temp1234",
  "role": "team-member"
}
```

#### `PATCH /users/:userId`

Updates an existing user.

Request:

```json
{
  "name": "Alice Johnson",
  "role": "team-admin",
  "password": "newpassword123"
}
```

#### `DELETE /users/:userId`

Deletes a user.

Notes:

- cannot delete the last super admin
- cannot delete a user who still owns a team
- cannot delete a user who still has active assigned tasks

#### `GET /users/assignable?teamId=<teamId>`

Returns users available for team membership management for a given team.

### Teams

#### `GET /teams`

Returns teams visible to the current user.

- super admin sees all teams
- team admin and team member see only their assigned teams

#### `POST /teams`

Creates a team.

Request:

```json
{
  "name": "Product Team",
  "description": "Handles roadmap and delivery",
  "adminId": "user-id",
  "memberIds": ["user-a", "user-b"]
}
```

#### `PATCH /teams/:teamId/members`

Updates team membership and admin ownership.

Request:

```json
{
  "adminId": "user-id",
  "memberIds": ["user-a", "user-b", "user-c"]
}
```

#### `GET /teams/:teamId/dashboard`

Returns:

- team info
- task summary counts
- recent tasks

### Tasks

#### `GET /tasks`

Returns a paginated list of tasks.

Supported query params:

- `teamId` required
- `search`
- `status`
- `priority`
- `assignedTo`
- `sortBy`
- `order`
- `page`
- `limit`

Example:

```text
/api/tasks?teamId=abc123&status=todo&priority=high&search=api&page=1&limit=10
```

#### `POST /tasks`

Creates a task inside a team.

Request:

```json
{
  "title": "Prepare sprint board",
  "description": "Add backlog items and estimates",
  "status": "todo",
  "priority": "high",
  "dueDate": "2026-05-10",
  "teamId": "team-id",
  "assignedTo": "user-id"
}
```

#### `PATCH /tasks/:taskId`

Updates a task.

Notes:

- team members can only update tasks assigned to them
- only admins can reassign tasks

#### `DELETE /tasks/:taskId`

Soft deletes a task by setting `isDeleted` to `true`.

## Data Model Summary

### User

- `name`
- `email`
- `password`
- `role`
- `teams[]`

### Team

- `name`
- `description`
- `admin`
- `members[]`

### Task

- `title`
- `description`
- `status`
- `priority`
- `dueDate`
- `team`
- `assignedTo`
- `createdBy`
- `isDeleted`

## UI Notes

- The auth screen supports first-time bootstrap setup and normal login
- The dashboard changes based on the authenticated user role
- The user management panel is visible only to the super admin
- Team and task actions are shown only when the current user has permission

## Current Limitations

- No automated test suite is included yet
- No Docker setup is included
- User deletion requires clearing team ownership and active task assignments first

## Troubleshooting

### MongoDB connection fails

Check:

- MongoDB is running
- `MONGODB_URI` is correct
- your IP/network is allowed if using Atlas

### Login does not work

Check:

- the user exists in MongoDB
- the password is correct
- the first super admin has already been created if setup is complete

### CORS errors

Check:

- `CLIENT_URL` matches your frontend URL
- backend is running on the expected port

## Future Improvements

- Add automated tests
- Add activity audit logs
- Add due-date reminders
- Add file attachments and comments
- Add deployment configuration
