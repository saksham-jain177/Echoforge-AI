# EchoForge AI

**EchoForge AI** is a browser-native voice agent designed to simulate a professional interview candidate ("<PLACEHOLDER>"). It features a futuristic, cyber-themed UI, offline speech-to-text, and integration with OpenRouter for LLM responses.

![EchoForge AI UI](https://via.placeholder.com/800x450.png?text=EchoForge+AI+Preview)

## Features

-   **Futuristic UI**: Cyber-themed interface with glassmorphism, neon accents, and smooth animations.
-   **Voice Interaction**:
    -   **STT**: Offline Speech-to-Text using `vosk-browser` (WASM).
    -   **TTS**: Native browser Text-to-Speech.
-   **LLM Integration**: Powered by OpenRouter (supports GPT-4o, Claude 3.5, Llama 3, etc.).
-   **Advanced Settings**:
    -   **Dynamic Model Switching**: Choose between Free and Premium models.
    -   **BYO Key**: Securely input your own OpenRouter API key for premium models (session-only).
-   **Guardrails**:
    -   **Rate Limiting**: Backend protection against spam.
    -   **Input Sanitization**: Prevents XSS and injection attacks.
    -   **No Synthetic Data**: Strict adherence to using placeholders for personal data.

## Tech Stack

-   **Frontend**: React, Vite, TypeScript, Zustand, Tailwind (custom CSS variables).
-   **Backend**: Python Flask, Flask-Limiter.
-   **AI/ML**: Vosk (STT), OpenRouter (LLM).

## Setup & Installation

### Prerequisites
-   Node.js (v16+)
-   Python (v3.8+)
-   OpenRouter API Key (Optional for free models, required for premium)

### 1. Backend Setup

```bash
cd backend
python -m venv venv
# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file in `backend/`:
```env
OPENROUTER_API_KEY=your_key_here
YOUR_SITE_URL=http://localhost:5173
YOUR_SITE_NAME=EchoForge AI
ENABLE_CACHING=true
PORT=5000
```

Run the server:
```bash
python app.py
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Usage

1.  **Microphone Access**: Allow microphone permissions when prompted.
2.  **Voice Input**: Click the **Mic** button and speak. The live transcript will appear in the left sidebar.
3.  **Text Input**: Alternatively, type your message in the input field.
4.  **Settings**:
    -   Press `Shift + Tab` to open the sidebar.
    -   Navigate to the **SETTINGS** tab.
    -   Select a model or enter your API key.
5.  **Theme**: Toggle between Day/Night mode using the Sun/Moon icon in the header.

## Deployment

### Frontend (Static)
Run `npm run build`. The `dist` folder can be deployed to Vercel, Netlify, or Render Static Sites.

### Backend (Web Service)
Deploy the `backend` folder to Render, Heroku, or Railway. Ensure environment variables are set.

## License
MIT
