# StudyMate AI

StudyMate AI is a mobile-friendly learning web app for school students, college learners and independent learners.

## Features currently implemented

- Responsive dashboard with Home, AI Tutor, Quiz and Progress sections.
- AI tutor using a server-side Gemini API endpoint. The API key stays in Vercel environment variables and is never sent to the browser.
- Subject and learning-level preferences for tutor explanations.
- Five-question quizzes across Mixed Practice, Mathematics, Physics, Chemistry, Biology, History and English.
- Easy, Medium and Hard quiz levels, with 105 fixed sample questions and explanations in total.
- Quiz attempts, best score, correct-answer totals, weaker-subject summaries, recommendations and study streaks.
- Daily study planner with add, complete and remove actions.
- Local progress and study-plan storage in the current browser/device.
- Installable web-app manifest and service-worker app-shell caching. Tutor requests still require an internet connection.
- A plain-language privacy and safe-use notice at `privacy.html`; it is not a substitute for a complete legal privacy policy.

## Live web app

https://studymate-ai-pallavi020307-pixel.vercel.app/

## Environment

The AI tutor requires the `GEMINI_API_KEY` environment variable in Vercel. Keep it server-side. Never paste it into browser code or commit it to Git.

## Important limitations before a public launch

This is a web app/PWA prototype, not a native Android application. No signed Android APK/AAB or Play Store release has been produced.

There are no user accounts, cloud-synced progress, teacher/parent controls, payments, or cross-device data sync. Quiz questions are a small fixed sample and are not a substitute for a full syllabus-aligned question bank. Progress and study-plan items are stored only in the current browser/device and may be lost if browser data is cleared.

The public AI endpoint does not yet have distributed rate limiting, user authentication, or comprehensive abuse monitoring. AI answers can be incorrect and should be checked against trusted learning materials. Do not enter passwords, payment details, health details or other sensitive personal information.

Before a broad public release, complete real-device testing, privacy and child-safety review, security/abuse protection, accessibility review, and the relevant Android packaging and store-policy work. Do not describe this prototype as a finished production education platform until those steps are complete.
