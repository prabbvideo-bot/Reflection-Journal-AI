# Reflection Journal — Production-Ready AI Journaling Platform

A secure, mindful personal reflection journal built with **React**, **TypeScript**, **Tailwind CSS**, **Google Cloud Firestore**, and the **Google GenAI SDK** (`@google/genai`).

---

## 1. System Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons, Motion animations.
- **Backend API**: Node.js Express server with resilient Gemini AI fallback ladder (`gemini-3.6-flash` &rarr; `gemini-3.1-flash-lite` &rarr; `gemini-flash-latest` &rarr; `gemini-3.7-flash`).
- **Authentication**: Firebase Authentication with Google Sign-In (`signInWithPopup`).
- **Database**: Cloud Firestore with user UID isolation under `/users/{userId}/entries`.
- **Security**: Strict zero-trust Firestore security rules, server-side secret protection, recursive undefined payload sanitization.

---

## 2. Cloud Firestore Security Configuration

The application implements zero-insecure defaults with strict owner-bound data isolation:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Root level fallback restriction
    match /{document=**} {
      allow read, write: if false;
    }
    
    // Strictly isolate user data under their own UID
    match /users/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 3. Google Secret Manager Setup

To securely inject the `GEMINI_API_KEY` into Cloud Run without exposing secrets:

```bash
# 1. Enable Secret Manager API
gcloud services enable secretmanager.googleapis.com

# 2. Create the secret in Secret Manager
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"

# 3. Add your Gemini API Key as a secret version
echo -n "YOUR_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# 4. Grant Cloud Run default service account permission to read the secret
PROJECT_NUMBER=$(gcloud projects describe $(gcloud config get-value project) --format="value(projectNumber)")

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 4. Google Cloud Run Deployment

Deploy the containerized full-stack application to Cloud Run with Secret Manager environment injection:

```bash
# Build and deploy service
gcloud run deploy reflection-journal \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=GEMINI_API_KEY:latest \
  --set-env-vars NODE_ENV=production
```

### Campaign Challenge Verification Label

Apply the required challenge verification label:

```bash
gcloud run services update reflection-journal \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## 5. End-to-End Testing Walkthrough

| Test Case | Steps to Execute | Expected Verification Outcome |
| :--- | :--- | :--- |
| **TC-01: Google Authentication** | 1. Click "Google Sign In" in header.<br>2. Select Google account in popup. | User profile avatar & email appear in header; isolated Firestore collection `/users/{uid}/entries` initializes. |
| **TC-02: Compose Reflection with AI** | 1. Click "Write Entry".<br>2. Select a mood (e.g., *Reflective*), set energy level.<br>3. Enter title, body text, and tags.<br>4. Keep "Generate Deep Socratic AI Insights" checked.<br>5. Click "Save Reflection". | Entry saves to Firestore; modal opens displaying Executive Summary, Socratic Inquiry, and Cognitive Reframing. |
| **TC-03: Socratic Dialogue Companion** | 1. In the entry modal, switch to "Socratic Companion" tab.<br>2. Type a question (e.g., "How can I apply this tomorrow?").<br>3. Click send. | Gemini streams an empathetic, non-judgmental response; dialogue is persisted in Firestore. |
| **TC-04: Voice Dictation** | 1. Click "Voice Dictate" button in editor.<br>2. Speak into microphone. | Spoken words transcribe directly into the reflection textarea. |
| **TC-05: Filter, Search, & Vault Organization** | 1. Use the search bar to search by keyword or tag.<br>2. Click "Favorites" or "Pinned" toggle.<br>3. Toggle mood filter pills. | Real-time filtered grid displays only matching entries; pinned reflections stay at top. |
| **TC-06: Synthesis Digest Report** | 1. Navigate to "AI Digest" tab.<br>2. Choose "Weekly Digest" or "Monthly Digest".<br>3. Click "Synthesize Digest". | Gemini analyzes entry history and generates emotional narrative, breakthroughs, and recommended focus. |
| **TC-07: Prompt Inspiration Deck** | 1. Click "Inspiration" tab or "Prompt Ideas" in editor.<br>2. Click "Generate AI Prompts".<br>3. Click "Use Prompt". | Fresh prompts appear dynamically; selected prompt is pre-filled in the editor. |
| **TC-08: Export Markdown & JSON** | 1. Open an entry detail modal.<br>2. Click "Export .md". | A formatted `.md` file with reflection text and AI insights downloads instantly. |
