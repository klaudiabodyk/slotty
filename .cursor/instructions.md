# Project Instructions: SalonBooker Pro

## Tech Stack & Standards
- React 18 + TypeScript (strict mode)
- Vite + TailwindCSS (utility-first, mobile-first)
- Netlify Functions (Node.js/Express.js, <10s timeout)
- MongoDB + Mongoose (indexes na date/service)
- react-big-calendar + date-fns
- Auth: JWT (localStorage) lub Clerk
- Validation: Zod everywhere

## Coding Rules
- Wszystkie komponenty: TypeScript interfaces + JSDoc
- Error boundaries + loading spinners (React Suspense)
- API calls: axios + useQuery (TanStack Query)
- Responsive: Tailwind sm/md/lg breakpoints
- Security: helmet, rate-limiter, zod validation
- Folder structure: src/components/, src/hooks/, src/types/, netlify/functions/api/

## Features Priority
1. Public calendar + booking form (MVP)
2. Admin dashboard + manual slot editing
3. Brevo email/SMS reminders
4. iCal/Google Calendar export

Zawsze generuj kompletne pliki z imports/exports.