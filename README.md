# Municipal Grievance Redressal and Civic Issue Tracking System

Production-ready MERN project with JWT authentication, RBAC, complaint workflow, officer analytics, and simple ML.

## Tech Stack
- Local JSON file storage
- Express.js + Node.js
- React + TypeScript
- JWT + bcrypt
- Socket.io
- Multer uploads
- Simple ML in Node.js: ml-kmeans + simple-statistics

## Roles
- Citizen
- Municipal Staff
- Ward Officer

## Features
- JWT auth with secure password hashing
- Role-based access control
- Citizen complaint reporting with image upload and geolocation
- Workflow management with comments and activity logs
- Officer dashboard with ward-wise analytics and charts
- Staff task dashboard for status updates
- Real-time updates via Socket.io
- Email notifications (SMTP or local JSON transport)
- ML APIs:
  - Hotspot detection with K-Means
  - Next-week complaint and resolution-time predictions with linear regression/statistics

## Folder Structure
- apps/backend: Express API, Mongo models, controllers, middleware, routes, services
- apps/frontend: React TypeScript app with dashboards and forms
- docs: API documentation

## Quick Start

### 1. Install dependencies
Run from project root:

npm install
npm install --prefix apps/backend
npm install --prefix apps/frontend

### 2. Configure environment
- Copy apps/backend/.env.example to apps/backend/.env
- Copy apps/frontend/.env.example to apps/frontend/.env
- Update the JWT secret in backend env if needed
- Backend data is stored locally in apps/backend/data/store.json

### 3. Seed demo users
npm run seed

Demo credentials after seed:
- citizen@example.com / password123
- staff@example.com / password123
- officer@example.com / password123

### 4. Start app
npm run dev

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## Key API Endpoints
- Auth: /api/auth/register, /api/auth/login, /api/auth/me
- Complaints: /api/complaints
- Assignments: /api/assignments/assign, /api/assignments/:id/status
- Dashboard: /api/dashboard/summary
- ML: /api/ml/hotspots, /api/ml/predictions

See docs/API.md for complete list.

## Security Notes
- Password hashing with bcrypt
- JWT token auth
- Role guards on route level
- Validation with express-validator
- Helmet + CORS enabled
- Data is persisted locally in JSON for easy demo setup

## MVP Optional Features Included
- Real-time updates (Socket.io)
- Email notifications
