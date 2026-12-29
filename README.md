# AttendDesk — Attendance Monitoring System

A full-stack web-based Attendance Monitoring System built with React, Vite, Tailwind CSS, and an Express REST API. Designed to run cleanly in local development or inside a Docker container on a remote Linux server.

## Features

- Manage multiple courses/sections and student rosters (add, edit, delete)
- Create and switch between dated class sessions
- Mark attendance as **Present**, **Late**, **Absent**, or **Excused** with optional notes
- Bulk action to mark unmarked students as present
- Search, status filtering, live attendance rate calculation, and history reports
- One-click CSV export per course
- Persistent server-side JSON storage (`/app/data/attendance.json`)

## Technologies Used

- Frontend: React 19, Vite, Tailwind CSS v4, TypeScript, Lucide Icons
- Backend: Node.js, Express
- Version Control: Git & GitHub
- Containerization: Docker (multi-stage `node:20-alpine`)

## Default Port

- Internal application port: **`3000`**
- Recommended Docker host port mapping: **`-p 8080:3000`**

## Run Locally (Development)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Run with Docker

```bash
# 1. Build the Docker image
docker build -t attenddesk .

# 2. Run the container (persisting attendance data in a named volume)
docker run -d -p 8080:3000 -v attenddesk_data:/app/data --restart unless-stopped --name attenddesk-app attenddesk

# 3. Verify the container is running
docker ps
```

Open `http://localhost:8080` (or `http://SERVER-IP:8080` on a remote server).

## Useful Docker & API Checks

```bash
# Health check
curl http://localhost:8080/api/health

# View logs
docker logs attenddesk-app

# Stop / start container
docker stop attenddesk-app
docker start attenddesk-app
```

## Firewall Note (Ubuntu UFW)

Always allow SSH before enabling the firewall:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 8080/tcp
sudo ufw enable
sudo ufw status
```
