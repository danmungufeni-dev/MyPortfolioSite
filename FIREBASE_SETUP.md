# Firebase Auth & Cloud Firestore Setup Guide

This guide walks you through connecting your GTNationDEV portfolio site to **Google Firebase** for persistent, cloud-hosted authentication and user profile storage in **Cloud Firestore**.

---

## 🌟 Architecture Overview

- **Authentication Service**: Handles user sign-up, sign-in, session persistence, password reset emails, and Google/GitHub OAuth.
- **Database (Cloud Firestore)**: Stores detailed member profile records in the `users` collection:
  ```json
  {
    "uid": "fb_user_unique_id",
    "name": "Dan Mungufeni",
    "email": "dan.mungufeni.dan@gmail.com",
    "phone": "+256 778 625624",
    "role": "Developer",
    "provider": "password",
    "createdAt": "2026-11-09T06:00:00Z",
    "lastLoginAt": "2026-11-09T06:15:00Z"
  }
  ```
- **Dual Compatibility**: Works seamlessly for local testing with `server.ps1` and live cloud deployment on **Vercel** (`gtnationdev.vercel.app`) or **GitHub Pages**.

---

## 🚀 5-Minute Setup Instructions

### Step 1: Create a Free Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** (or **Create a project**).
3. Name your project (e.g., `GTNationDEV-Portfolio`).
4. (Optional) Disable or enable Google Analytics, then click **Create project**.

### Step 2: Register Web App & Get Config Keys
1. In the Project Overview dashboard, click the **Web icon** (`</>`) to add a web application.
2. Enter an App nickname (e.g. `GTNationDEV Web`).
3. You do not need to check Firebase Hosting unless you want to deploy there. Click **Register app**.
4. Firebase will present your `firebaseConfig` snippet:
   ```javascript
   const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "gtnationdev-portfolio.firebaseapp.com",
     projectId: "gtnationdev-portfolio",
     storageBucket: "gtnationdev-portfolio.appspot.com",
     messagingSenderId: "123456789...",
     appId: "1:123456789:web:..."
   };
   ```
5. Open [assets/js/firebase-config.js](file:///C:/Users/Students/.gemini/antigravity/scratch/MyPortfolioSite/assets/js/firebase-config.js) and paste these values into `firebaseConfig`.

### Step 3: Enable Authentication Providers
1. In the Firebase Console left sidebar, click **Build** &rarr; **Authentication**.
2. Click **Get Started**.
3. Under the **Sign-in method** tab:
   - **Email/Password**: Click it &rarr; toggle **Enable** &rarr; Click **Save**.
   - **Google**: Click it &rarr; toggle **Enable** &rarr; choose your project support email &rarr; Click **Save**.
   - **GitHub** (Optional): Click it &rarr; toggle **Enable** &rarr; enter your GitHub OAuth Client ID and Secret (or keep simulated until ready).
4. Under the **Settings** tab &rarr; **Authorized domains**:
   - Ensure `localhost` is listed (for local testing).
   - Add your live deployment domain: `gtnationdev.vercel.app`.

### Step 4: Create Cloud Firestore Database
1. In the Firebase Console left sidebar, click **Build** &rarr; **Firestore Database**.
2. Click **Create database**.
3. Choose your database location (e.g. `nam5 (us-central)` or closest to your audience) &rarr; Click **Next**.
4. Select **Start in test mode** (allows read/write during development) &rarr; Click **Enable**.
5. *(Production Security Rules)* Once ready for strict production rules, update your Firestore Rules tab to:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId} {
         // Allow users to read and update their own profile document
         allow read: if request.auth != null;
         allow write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

---

## 🧪 Testing Your Backend

1. Start your local server:
   ```powershell
   cd "C:\Users\Students\.gemini\antigravity\scratch\MyPortfolioSite"
   .\server.ps1 -Port 3000
   ```
2. Open [http://localhost:3000/auth.html#register](http://localhost:3000/auth.html#register) in your browser.
3. Fill out the registration form with your name, email, phone, and password &rarr; Click **Create Account**.
4. Go to your **Firebase Console**:
   - Check **Authentication** &rarr; **Users**: You will see the new user account and UID!
   - Check **Firestore Database** &rarr; `users` collection: You will see the user document with name, phone, role, and timestamps!
5. Log out and log back in through [http://localhost:3000/auth.html#login](http://localhost:3000/auth.html#login) or the homepage modal.
