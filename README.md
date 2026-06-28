# Task Tracker

A simple MERN task tracker with CRUD, form validation, MongoDB integration, REST APIs, and a clean responsive UI.

## Project Structure

```text
Task Tracker/
├─ package.json
├─ package-lock.json
├─ README.md
├─ .gitignore
├─ backend/
│  ├─ package.json
│  ├─ server.js
│  ├─ .env.example
│  └─ src/
│     ├─ models/
│     │  └─ Task.js
│     ├─ routes/
│     │  └─ taskRoutes.js
│     └─ store/
│        └─ taskStore.js
└─ frontend/
   ├─ package.json
   ├─ vite.config.js
   ├─ index.html
   ├─ .env.example
   └─ src/
      ├─ App.jsx
      ├─ main.jsx
      └─ styles.css
```

## Setup

1. Install dependencies from the project root:

   ```bash
   npm install
   ```

2. Create environment files:

   - `backend/.env` from `backend/.env.example`
   - `frontend/.env` from `frontend/.env.example`

3. Start both apps in development:

   ```bash
   npm run dev
   ```

## Environment Variables

### Backend

- `PORT` defaults to `5000`
- `MONGODB_URI` defaults to `mongodb://127.0.0.1:27017/task-tracker`
- `CLIENT_URL` should match the frontend URL in production

### Frontend

- `VITE_API_URL` should point to the backend in production
- Leave it empty for local development with the Vite proxy

## Deployment

- Deploy the backend to a platform such as Render or Railway.
- Deploy the frontend to a platform such as Netlify or Vercel.
- Set the frontend `VITE_API_URL` to the deployed backend URL.