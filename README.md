Krikbuzz Live 🏏

A mobile-first, real-time cricket platform built for live match updates and fan engagement.

Live Demo

- Frontend: https://krikbuzz-live-seven-bay.vercel.app
- Backend: https://krikbuzz-live-tx3u.onrender.com
- GitHub: https://github.com/Tejamadharam/krikbuzz-live

Features

Feature| Status
Live cricket scoreboard| Working
Ball-by-ball commentary| Working
User registration and login| Working
Match predictions| Submission requires further live verification
Leaderboard| Local working; live deployment needs verification
Fan chat| Working
Ask the Match| Working with fallback when AI quota is unavailable
Automatic match simulator| Implemented; verify live operation

Technology Stack

- Frontend: React, Vite, JavaScript, CSS
- Backend: Node.js, Express.js
- Database: PostgreSQL
- Authentication: JWT
- Real-time communication: WebSockets
- AI integration: Gemini API
- Frontend hosting: Vercel
- Backend hosting: Render

Local Setup

Prerequisites

- Node.js
- npm
- PostgreSQL database

1. Clone the repository

git clone https://github.com/Tejamadharam/krikbuzz-live.git
cd krikbuzz-live

2. Configure the backend

cd server
npm install

Create a ".env" file using ".env.example" and provide your own credentials.

3. Start the backend

node server.js

4. Start the frontend

Open another terminal:

cd client
npm install
npm run dev

Open the local Vite URL shown in your terminal.

Environment Variables

See ".env.example" for the required environment variable names.

Never commit real API keys, passwords, database URLs or JWT secrets.

Test Login

Create a new account using the registration form in the application. Then log in using the credentials you created.

No shared test credentials are published in this repository.

AI Usage Log

AI assistance was used during development for:

- Understanding and debugging application code.
- Developing and troubleshooting React frontend components.
- Implementing and troubleshooting Express API routes.
- Designing AI-powered match question and answer functionality.
- Improving error handling and fallback responses.
- Deployment troubleshooting and documentation.

The application integrates the Gemini API for AI match assistance. When the provider quota is unavailable, the application displays a fallback response using current match information.

Deployment

- Frontend deployed using Vercel.
- Backend deployed using Render.
- Database connection and secrets are configured through deployment environment variables.

Known Limitations

- Live prediction submission and leaderboard persistence require additional verification.
- AI-generated answers may be unavailable when the Gemini API quota is exhausted.
- Render free instances may sleep after inactivity, causing initial request delays.

Security

- Keep ".env" files out of Git.
- Use your own database credentials and API keys.
- Never publish authentication tokens or secrets.

Project

Krikbuzz Live — Real-time Cricket Centre