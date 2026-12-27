Krikbuzz Live — Architecture

1. System Architecture

flowchart TD
    U[User / Mobile Browser]
    F[React + Vite Frontend]
    A[Express.js REST API]
    W[WebSocket Server]
    D[(PostgreSQL Database)]
    S[Cricket Match Simulator]
    AI[Gemini AI Service]

    U --> F
    F -->|HTTP Requests| A
    F <-->|Live Updates| W
    A --> D
    W --> D
    S -->|Match and Ball Updates| D
    S -->|Broadcast Events| W
    A --> AI

2. Main Components

Frontend

- React components and application state.
- Login and registration interface.
- Live scoreboard and commentary.
- Match prediction and leaderboard interface.
- Fan chat.
- Ask the Match interface.

Backend

- Node.js and Express.js.
- REST API endpoints.
- JWT-based authentication.
- Prediction and chat processing.
- AI service integration.
- WebSocket communication.

Database

PostgreSQL stores application data, including:

- Users and authentication-related information.
- Matches and ball-by-ball information.
- Match predictions and prediction results.
- Fan chat messages.

Match Simulator

The simulator generates continuous cricket match updates and makes the application demonstrable without depending on an external live cricket feed.

AI Service

The Gemini integration provides match-related answers and AI assistance. A fallback response is provided when the AI provider is unavailable.

3. Data Model

erDiagram
    USERS ||--o{ PREDICTIONS : submits
    USERS ||--o{ CHAT_MESSAGES : sends
    MATCHES ||--o{ BALLS : contains
    MATCHES ||--o{ PREDICTIONS : receives
    MATCHES ||--o{ CHAT_MESSAGES : contains

    USERS {
        int id PK
        string name
        string email
        string password
    }

    MATCHES {
        int id PK
        string team_a
        string team_b
        string status
    }

    BALLS {
        int id PK
        int match_id FK
        int innings
        int over_number
        int runs
    }

    PREDICTIONS {
        int id PK
        int user_id FK
        int match_id FK
        int innings
        int over_number
        string bucket
    }

    CHAT_MESSAGES {
        int id PK
        int user_id FK
        int match_id FK
        string message
    }

Note: This is a conceptual data model. Refer to the actual database schema for implementation details.

4. API Design

The backend exposes endpoints for:

- Authentication and user accounts.
- Match information.
- Live scores and commentary.
- Match predictions and leaderboard.
- Fan chat.
- Ask the Match.

Existing route names and required endpoint names are maintained in the implementation. Refer to the backend route files for the exact endpoint definitions.

5. Technical Trade-offs

- React and Vite provide a lightweight frontend development and build workflow.
- Express.js provides a simple REST API architecture.
- PostgreSQL provides persistent relational data storage.
- JWT supports authenticated API requests.
- WebSockets support real-time updates.
- A custom simulator makes the live demo independent of an external cricket data provider.
- Gemini provides AI-powered match assistance, with a fallback when API quota is unavailable.
- Vercel and Render provide separate frontend and backend deployment.

6. Deployment

- Frontend: Vercel
- Backend: Render
- Database: PostgreSQL
- Environment-specific credentials are configured outside the source code.