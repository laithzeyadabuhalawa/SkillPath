# SkillPath

SkillPath is a bilingual Arabic–English learning platform for building practical personal, social, and professional skills. It turns a seven-skill development framework into a guided learning experience for everyday life, study, and work.

## The learning experience

Learners can explore the skills, use a baseline assessment to find a starting point, follow the learning path, and work through practical scenarios. The framework covers:

1. Proactivity and personal responsibility
2. Strategic planning and goal setting
3. Priorities and time management
4. Win-win thinking and mutual benefit
5. Effective communication and empathic listening
6. Creative collaboration and teamwork
7. Self-renewal and continuous growth

The path groups these skills into three stages: personal independence, social effectiveness, and continuous growth. The platform also includes a skills catalog, practice activities, progress views, a printable Skill Passport, profile and appearance preferences, and an AI Coach.

The interface supports Arabic (right-to-left) and English. The AI Coach uses an Ollama model configured on the server.

## Current feature notes

- Practice scenarios support reflection, but scenario choices are not currently saved as learning progress.
- Progress records practice completion for one selected skill; it does not provide a dated activity history or a verified mastery score.
- The Skill Passport summarizes saved account activity. It is not an external certification.
- The trainer directory is not connected to verified trainer profiles, and paid plans or payment processing are not available.
- Production email verification and account-code delivery require an email provider to be configured.

## Run locally

Requirements: Node.js 22.13 or newer.

1. From the repository root, install the backend dependencies:

   ```sh
   npm run install:backend
   ```

2. Start SkillPath:

   ```sh
   npm start
   ```

This starts the server and opens the site in your browser. Keep the terminal open while using the app; press `Ctrl+C` to stop the server. To start the server without opening a browser, run `npm run start:server`.

The backend serves the frontend, API, and SQLite-backed account data. See [Backend/README.md](Backend/README.md) for server configuration, data storage, and deployment details.
