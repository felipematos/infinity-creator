# AI Application Development Rules

This document outlines the core technologies and best practices for developing features within this application. Adhering to these guidelines ensures consistency, maintainability, and optimal performance.

## Tech Stack Overview

*   **Frontend Framework**: Next.js 15 (React) with App Router for building the user interface.
*   **Language**: TypeScript for type safety and improved code quality.
*   **Styling**: Tailwind CSS v4 for utility-first styling and responsive design.
*   **UI Components**: shadcn/ui for pre-built, accessible, and customizable React components.
*   **Canvas Rendering**: React Konva for high-performance 2D canvas interactions.
*   **AI Integration**: fal.ai SDK for connecting with various AI models.
*   **Client-side Video Processing**: ffmpeg.wasm for in-browser video and audio manipulation.
*   **State Management**: Zustand for simple and scalable global state management.
*   **Form Management**: React Hook Form for efficient form handling, paired with Zod for schema validation.
*   **Internationalization**: i18next and react-i18next for multi-language support.
*   **Icons**: lucide-react for a consistent set of SVG icons.
*   **Notifications**: sonner for elegant and accessible toast notifications.
*   **File Compression**: JSZip for client-side ZIP archive creation and manipulation.
*   **Client-side Storage**: IndexedDB (via `idb` library) for persistent local data storage.

## Library Usage Rules

To maintain a consistent and efficient codebase, please follow these guidelines when choosing libraries for specific functionalities:

*   **UI Components**: Always prioritize `shadcn/ui` components. If a specific component is not available or doesn't meet requirements, create a new custom component using Tailwind CSS. Do not modify `shadcn/ui` source files directly.
*   **Styling**: Use Tailwind CSS classes exclusively for all styling. Avoid inline styles or custom CSS files unless absolutely necessary for complex animations or third-party library overrides.
*   **Canvas Interactions**: For all 2D canvas rendering and manipulation, use `React Konva`.
*   **AI Model Calls**: Integrate with AI models using the `@fal-ai/client` SDK.
*   **Video/Audio Processing**: For any client-side video or audio trimming, frame extraction, or format conversion, use `ffmpeg.wasm`.
*   **State Management**: For global application state, use `Zustand`. For local component state, use React's `useState` and `useReducer` hooks.
*   **Forms and Validation**: Implement all forms using `react-hook-form` and validate inputs with `zod` schemas.
*   **Internationalization**: Use `react-i18next` for all text translations. Ensure new strings are added to the appropriate JSON locale files.
*   **Icons**: Use icons from `lucide-react`.
*   **Notifications**: For user feedback messages (success, error, info), use `sonner` toasts.
*   **File Archiving**: For creating or extracting ZIP archives, use `jszip`.
*   **Persistent Client-side Data**: For storing large or structured data locally, use `idb` (IndexedDB). For simple key-value pairs, `localStorage` (via `useUserSettingStore`) is acceptable.
*   **HTTP Requests**: Use the native `fetch` API for all HTTP requests. Avoid third-party HTTP client libraries unless a specific, complex requirement dictates it.
*   **Utility Functions**: Before introducing new utility libraries, check existing `src/utils` for relevant functions. Keep utility functions small, focused, and pure.