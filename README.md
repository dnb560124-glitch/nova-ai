# Nova AI — starter app

Responsive progressive web app for Android and desktop browsers.

## Requirements
- Node.js 18 or newer
- An OpenAI API key for chat and image generation
- A separate video-generation provider and API credentials for video

## Run locally
1. Extract this folder.
2. In this folder, run `npm install`.
3. Copy `.env.example` to `.env`.
4. Add your API key to `.env` (do not share it or place it in `public/`).
5. Run `npm start`.
6. Open `http://localhost:3000`.

## Android / desktop
To install on Android or desktop, deploy behind HTTPS, open the site in Chrome/Edge, then use the browser's Install app / Add to Home Screen option.

## Current feature status
- Chat: connected to OpenAI Responses API when `OPENAI_API_KEY` is set.
- Image generation/editing: connected to OpenAI Images API when `OPENAI_API_KEY` is set.
- Video: UI and server adapter included; a compatible provider URL/key and provider-specific request/response mapping are still required.
- Gallery: saves generated images in the current browser's local storage.

This is a starter implementation, not a deployed public service. API usage may incur charges. Keep API credentials private and have a trusted adult help review any paid provider account or hosting setup.
