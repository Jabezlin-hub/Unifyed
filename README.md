# Unifyed

A student chat app built with React, TypeScript and Supabase. Students sign up with their
year and department, edit a profile, and talk in real-time chat rooms.

## Features

- **Authentication**: email and password sign-up and sign-in through Supabase Auth
- **Student profiles**: display name, year of study and department, editable after sign-up
- **Chat rooms**: messages are stored in Supabase and appear live for everyone in the room
  through Supabase Realtime subscriptions
- **Six topic rooms**: General, Doubts, Notes Exchange, Placement Prep, Hangout and Ask Seniors,
  where helpful messages in Ask Seniors can be pinned to the top

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS · Supabase (Auth, Postgres, Realtime) · lucide-react

## Getting started

Requires Node.js 18 or newer and a Supabase project.

```bash
npm install
cp .env.example .env     # then fill in your Supabase URL and anon key
npm run dev
```

The app expects `profiles` and `messages` tables in your Supabase database (messages carry a
`room_id`). Chat rooms are defined in `src/components/ChatPage.tsx`. Enable Row Level Security
on both tables.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

## Structure

```
src/
  components/   LoginPage, ChatPage, ProfilePage
  contexts/     AuthContext (session and profile state)
  lib/          Supabase client
```
