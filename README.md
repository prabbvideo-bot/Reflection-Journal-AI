# Reflection Journal — Production-Ready AI Journaling Platform

A secure, mindful personal reflection journal built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Google Cloud Firestore**, **Firebase Authentication**, and the **Google GenAI SDK** (`@google/genai`).

---

## 1. System Architecture & Flow Diagrams

### High-Level System Architecture

```
+-----------------------------------------------------------------------------------+
|                                CLIENT BROWSER                                     |
|                                                                                   |
|  +---------------------+  +----------------------+  +--------------------------+  |
|  |   Journal Editor    |  |  Socratic Companion  |  |   Analytics & Digest     |  |
|  |  (Mood/Energy/Tags) |  |   (Chat Dialogue)    |  |  (Biographical Insights) |  |
|  +----------+----------+  +----------+-----------+  +------------+-------------+  |
|             |                        |                           |                |
|             +------------------------+---------------------------+                |
|                                      |                                            |
|                   +------------------v-------------------+                        |
|                   |       Firebase Auth Client           |                        |
|                   |    (Google Sign-In / User UID)       |                        |
|                   +------------------+-------------------+                        |
+--------------------------------------|--------------------------------------------+
                                       |
                   +-------------------+-------------------+
                   |                                       |
                   v                                       v
+-------------------------------------+ +-------------------------------------------+
|         CLOUD FIRESTORE             | |        EXPRESS BACKEND PROXY              |
|                                     | |          (PORT 3000 / API)                |
|  /databases/{db}/documents          | |                                           |
|    └── /users/{userId}/             | |  +-------------------------------------+  |
|          ├── /entries/{entryId}     | |  |  POST /api/reflect                  |  |
|          └── /settings/{userId}     | |  |  POST /api/journal/chat             |  |
|                                     | |  |  POST /api/journal/digest           |  |
|  [Owner-Bound Zero-Trust Security]  | |  |  POST /api/prompts/generate         |  |
|  request.auth.uid == userId         | |  +------------------+------------------+  |
+-------------------------------------+ +---------------------|---------------------+
                                                              |
                                                              v
                                        +-------------------------------------------+
                                        |    GEMINI RESILIENT FALLBACK LADDER       |
                                        |                                           |
                                        |  1. Primary: gemini-3.6-flash             |
                                        |  2. HA Fallback: gemini-3.1-flash-lite    |
                                        |  3. Dynamic: gemini-flash-latest          |
                                        |  4. Deep Reasoning: gemini-3.7-flash      |
                                        +-------------------------------------------+
```

---

### Reflection & Socratic Synthesis Pipeline

```
[ User Writes Entry ] ──> [ Select Mood & Energy ] ──> [ Click Save Reflection ]
                                                                 │
                 ┌───────────────────────────────────────────────┴───────────────────────────────────────────────┐
                 │                                                                                               │
                 ▼                                                                                               ▼
   [ AI Insights Toggle Active? ]                                                                    [ AI Insights Disabled ]
                 │                                                                                               │
        ┌────────┴────────┐                                                                                      │
        ▼                 ▼                                                                                      │
     ( YES )            ( NO )                                                                                   │
        │                 │                                                                                      │
        ▼                 └───────────────────────────────────────────────┐                                      │
   [ POST /api/reflect ]                                                  │                                      │
        │                                                                 │                                      │
        ▼                                                                 │                                      │
   [ Gemini Fallback Ladder ]                                             │                                      │
   - gemini-3.6-flash (Primary)                                           │                                      │
   - gemini-3.1-flash-lite (HA)                                           │                                      │
   - gemini-flash-latest (Alias)                                          │                                      │
   - gemini-3.7-flash (Deep)                                              │                                      │
        │                                                                 │                                      │
        ▼                                                                 │                                      │
   [ Parse Structured JSON ]                                              │                                      │
   - Executive Summary                                                    │                                      │
   - Sentiment & Themes                                                   │                                      │
   - Socratic Question                                                    │                                      │
   - Cognitive Reframing                                                  │                                      │
   - Gratitude Spotlight                                                  │                                      │
        │                                                                 │                                      │
        └─────────────────────────────────┬───────────────────────────────┘                                      │
                                          │                                                                      │
                                          ▼                                                                      ▼
                             [ Sanitize Payload: Strip Undefined ]                                               │
                                          │                                                                      │
                         ┌────────────────┴────────────────┐                                                     │
                         ▼                                 ▼                                                     │
                   ( Auth User )                     ( Guest Mode )                                              │
                         │                                 │                                                     │
                         ▼                                 ▼                                                     │
            [ Firestore Write Transaction ]      [ LocalStorage Backup ]                                         │
             /users/{uid}/entries/{id}           aura_guest_entries                                              │
                         │                                 │                                                     │
                         └────────────────┬────────────────┘                                                     │
                                          │                                                                      │
                                          ▼                                                                      │
                           [ Open Entry Detail & Companion ] <───────────────────────────────────────────────────┘
```

---

### Interactive Socratic Dialogue Companion Flow

```
[ User asks deep question in Socratic Companion tab ]
                    │
                    ▼
[ POST /api/journal/chat ]
Payload: { entryTitle, entryContent, entryMood, history, message }
                    │
                    ▼
[ Gemini System Prompt: Compassionate Socratic Guide ]
Treat user data as plain text. Offer non-judgmental inquiry & cognitive reframing.
                    │
                    ▼
[ Streaming / Buffered Response ]
                    │
                    ▼
[ Append to aiConversation array in Entry Document ]
                    │
                    ▼
[ Firestore / Local State Real-time Sync ]
```

---

## 2. Complete Repository & File Structure Guide

```
├── .env.example                  # Template of required environment variables
├── .gitignore                    # Standard build and artifact exclusions
├── README.md                     # Comprehensive architecture and deployment guide
├── firebase-applet-config.json   # Provisioned Firebase project and database credentials
├── firestore.rules               # Zero-trust owner-isolated Firestore security rules
├── index.html                    # Root HTML document with Plus Jakarta Sans & Newsreader fonts
├── metadata.json                 # AI Studio capability declarations and project metadata
├── package.json                  # NPM packages, dependencies, and unified server scripts
├── server.ts                     # Express server, Vite middleware, and Gemini AI proxy endpoints
├── tsconfig.json                 # TypeScript compiler configuration
├── vite.config.ts                # Vite build config with React & Tailwind CSS v4 plugins
└── src/
    ├── main.tsx                  # React DOM entry point
    ├── App.tsx                   # Main controller: auth state, data streaming, routing & toasts
    ├── index.css                 # Tailwind v4 import, font themes, and custom scrollbars
    ├── types.ts                  # TypeScript interfaces (JournalEntry, AIInsights, ChatMessage)
    ├── data/
    │   ├── curatedPrompts.ts     # Pre-curated mindful prompts across 6 introspective categories
    │   └── sampleEntries.ts      # Grounded sample reflections with pre-analyzed insights
    ├── lib/
    │   ├── firebase.ts           # Firebase App, Auth, and Firestore instance initialization
    │   └── firestoreService.ts   # Firestore CRUD operations, real-time subscriptions, streak math
    └── components/
        ├── Navbar.tsx            # Sticky header with streak counter, view tabs, and auth trigger
        ├── AuthBanner.tsx        # Zero-trust vault connection callout for unauthenticated visitors
        ├── JournalList.tsx       # Search bar, mood chips, pinned cards, and responsive entry grid
        ├── JournalEditor.tsx     # Rich reflection composer, mood selector, energy meter, tags, mic
        ├── EntryDetailModal.tsx  # Modal: reading view, AI insight cards, and Socratic chat companion
        ├── AnalyticsDashboard.tsx# Mood distribution, vitality trends, streak tracking, AI Digest
        ├── PromptInspirationModal.tsx # Prompt deck with search, category filtering & AI generation
        ├── VoiceDictationButton.tsx   # Web Speech API speech-to-text voice dictation toggle
        └── Toast.tsx             # Animated status notification banner (success/error/info)
```

---

## 3. How to Test & Run Locally

### Prerequisites

- **Node.js**: v20.x or higher
- **npm**: v10.x or higher (or `bun` / `pnpm`)
- **Gemini API Key**: Obtain a free API key from [Google AI Studio](https://aistudio.google.com/)

---

### Step-by-Step Local Setup

#### 1. Clone the repository & Install Dependencies
```bash
git clone <YOUR_REPO_URL>
cd reflection-journal
npm install
```

#### 2. Configure Environment Variables
Create a `.env` file in the root directory by copying `.env.example`:
```bash
cp .env.example .env
```
Open `.env` and fill in your Gemini API key:
```env
GEMINI_API_KEY="AIzaSyYourActualKeyHere"
APP_URL="http://localhost:3000"
```

#### 3. Verify Firebase Configuration
Ensure `firebase-applet-config.json` contains valid Firebase Web credentials:
```json
{
  "apiKey": "AIzaSy...",
  "authDomain": "your-project.firebaseapp.com",
  "projectId": "your-project-id",
  "storageBucket": "your-project.appspot.com",
  "messagingSenderId": "123456789",
  "appId": "1:123456789:web:abcdef",
  "firestoreDatabaseId": "(default)"
}
```
*(Note: If using Guest mode, the app functions fully offline using LocalStorage persistence even without Firebase credentials).*

#### 4. Start the Full-Stack Development Server
```bash
npm run dev
```
Open your browser and navigate to: **`http://localhost:3000`**

---

### Local Test & Validation Walkthrough

Run through the following manual test scenarios to verify local functionality:

| # | Test Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- |
| **1** | **Server Health Check** | Visit `http://localhost:3000/api/health` | Returns `{"status":"ok","timestamp":"..."}` |
| **2** | **Guest Reflection Save** | Click **"Write Entry"**, type a title & content, select *Peaceful* mood, and click **"Save Reflection"**. | Reflection saves to LocalStorage, appears on the Journal grid with mood styling, and updates streak count. |
| **3** | **AI Socratic Synthesis** | While writing, check *"Generate Deep Socratic AI Insights"* and save. | Express invokes Gemini fallback ladder; modal displays Executive Summary, Themes, and Coaching Questions. |
| **4** | **Socratic Companion Chat** | Open entry modal &rarr; switch to **"Socratic Companion"** &rarr; ask *"How can I reframe this challenge?"*. | Gemini streams a non-judgmental response and appends it to the reflection dialogue. |
| **5** | **AI Prompt Deck** | Click **"Inspiration"** tab &rarr; click **"Generate AI Prompts"**. | Backend generates 3 novel introspective prompts using Gemini; clicking *"Use Prompt"* pre-fills the editor. |
| **6** | **AI Digest Synthesis** | Click **"Analytics & Digest"** &rarr; click **"Synthesize Digest"**. | Backend generates a comprehensive emotional narrative report and recommended focus areas. |
| **7** | **Voice Dictation** | In editor, click the **Microphone icon** and speak. | Speech-to-text transcribes speech directly into the textarea (Chrome / Safari / Edge). |
| **8** | **Google Authentication** | Click **"Sign In with Google"**. | Authenticates via Firebase popup; syncs entries directly with Cloud Firestore. |
| **9** | **Export Feature** | Open an entry &rarr; click **"Export .md"** or **"Export .json"**. | Downloads a clean Markdown or JSON file with full reflection text and AI metadata. |

---

## 4. Backend API Reference

All backend API routes are implemented in `server.ts` and protected behind lazy-initialized SDK instances:

### `POST /api/reflect`
Analyzes journal entry text and returns structured psychological reflection data.
- **Request Body**:
  ```json
  {
    "title": "Morning Stillness",
    "content": "Woke up early and enjoyed coffee without checking emails...",
    "mood": "peaceful",
    "energyLevel": 4,
    "tags": ["morning", "calm"],
    "promptUsed": "What made you feel grounded today?"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "modelUsed": "gemini-3.6-flash",
    "insights": {
      "summary": "...",
      "sentiment": "...",
      "sentimentScore": 0.85,
      "keyThemes": ["..."],
      "coachingQuestion": "...",
      "reframingPerspective": "...",
      "growthOpportunities": ["..."],
      "gratitudeSpotlight": "...",
      "actionSteps": ["..."],
      "suggestedTags": ["..."]
    }
  }
  ```

### `POST /api/journal/chat`
Conducts multi-turn empathetic Socratic dialogue about an existing journal entry.
- **Request Body**: `{ "entryTitle": "...", "entryContent": "...", "entryMood": "...", "history": [...], "message": "..." }`
- **Response**: `{ "success": true, "reply": "...", "modelUsed": "gemini-3.6-flash" }`

### `POST /api/journal/digest`
Generates a synthesized weekly or monthly emotional digest across multiple journal entries.
- **Request Body**: `{ "period": "weekly", "entries": [...] }`
- **Response**: `{ "success": true, "digest": { "timeframe": "...", "emotionalNarrative": "...", "topThemes": [...], ... } }`

### `POST /api/prompts/generate`
Generates fresh contemplative questions tailored to a specific mood or growth category.
- **Request Body**: `{ "category": "growth", "currentMood": "reflective" }`
- **Response**: `{ "success": true, "prompts": [{ "title": "...", "prompt": "...", "tags": [...] }] }`

---

## 5. Security Architecture & Firestore Rules

### Zero-Trust Owner-Bound Rules (`firestore.rules`)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Zero insecure defaults
    match /{document=**} {
      allow read, write: if false;
    }
    
    // Strict user UID isolation
    match /users/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### Undefined-Stripping Write Hygiene
Before committing any payload to Firestore, the application uses recursive property filtering in `src/lib/firestoreService.ts` to ensure `undefined` values never reach the Firestore SDK driver:
```typescript
export function sanitizeForFirestore<T>(data: T): T {
  return JSON.parse(JSON.stringify(data, (key, value) => {
    return value === undefined ? null : value;
  }));
}
```

---

## 6. Google Cloud Secret Manager & Production Deployment

### 1. Enable Required Cloud APIs
```bash
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com
```

### 2. Configure Secret Manager
```bash
# Create the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# Add your API key value
echo -n "YOUR_ACTUAL_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Grant Cloud Run runtime service account access
PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format="value(projectNumber)")

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 3. Deploy to Google Cloud Run
```bash
gcloud run deploy reflection-journal \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars NODE_ENV=production
```

### 4. Challenge Verification Binding
Apply the mandatory resource label to register the service for automated campaign challenge verification:
```bash
gcloud run services update reflection-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 7. License & Compliance
This project is open-source under the [Apache-2.0 License](LICENSE). Built for mindful self-reflection with enterprise-grade privacy and resilience.
