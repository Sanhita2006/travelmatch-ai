import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, `npm run dev` serves the website only.
// The /api/flights route is a Vercel serverless function (see api/flights.js).
// To test it locally use `npx vercel dev` instead (README, step 6).
export default defineConfig({ plugins: [react()] });
