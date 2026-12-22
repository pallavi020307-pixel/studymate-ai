# StudyMate AI

An installable, mobile-friendly learning web app prototype for school students, college learners and lifelong learners.

## Current features
- Responsive dashboard and page navigation
- AI tutor backed by a server-side Gemini API endpoint
- Five-question practice quiz with immediate feedback
- Quiz attempt count, best score and correct-answer total saved locally in the browser
- Offline caching for the app shell (AI tutor requests require an internet connection)

## Deployment
The app is deployed on Vercel:
https://studymate-ai-pallavi020307-pixel.vercel.app/

The AI tutor requires the `GEMINI_API_KEY` environment variable to be configured in Vercel. Keep this key server-side; never place it in client-side files or commit it to Git.

## Important limitations before public launch
This is an early prototype, not a finished production education platform or native Android app. It currently has no user accounts, cloud-synced progress, teacher/parent controls, payments, subscriptions, or signed Android APK/AAB. Quiz content is a small fixed sample. Progress is stored only on the current browser/device and can be lost if browser data is cleared.

The public AI endpoint does not yet have distributed rate limiting, user authentication, or abuse monitoring. Do not enter passwords, payment details, or other sensitive personal information. AI answers can be wrong; verify important learning content. Add privacy, child-safety, security, accessibility, and platform-policy reviews before a broad public release.
