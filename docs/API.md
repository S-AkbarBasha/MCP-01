# API Reference

Base URL: http://localhost:5000

## Auth
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me
- GET /api/auth/staff (officer only)

## Complaints
- POST /api/complaints (citizen, multipart image upload)
- GET /api/complaints
- GET /api/complaints/:id
- GET /api/complaints/:id/track (citizen)
- POST /api/complaints/:id/comments
- GET /api/complaints/:id/timeline

## Assignments and Workflow
- POST /api/assignments/assign (officer)
- PATCH /api/assignments/:id/status (staff/officer)
- GET /api/assignments/my-tasks (staff)

Workflow states:
Reported -> Assigned -> In Progress -> Resolved

## Dashboard
- GET /api/dashboard/summary (officer)

## ML
- GET /api/ml/hotspots?clusters=3 (officer)
- GET /api/ml/predictions?ward=Ward%201 (officer)

## Health
- GET /health
