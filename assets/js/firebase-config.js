/**
 * GTNationDEV - Firebase Authentication & Cloud Firestore Storage
 * Project: Dan Mungufeni Portfolio & Client Hub
 * 
 * Provides client-side cloud authentication, real-time Firestore database storage,
 * and user profile management for both local development and live Vercel/GitHub Pages deployment.
 */

// =============================================================================
// 1. FIREBASE CONFIGURATION
// Replace the placeholder values below with your credentials from the Firebase Console:
// https://console.firebase.google.com/ -> Project Settings -> General -> Your apps
// =============================================================================
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "gtnationdev-portfolio.firebaseapp.com",
  projectId: "gtnationdev-portfolio",
  storageBucket: "gtnationdev-portfolio.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890abcdef"
};

// Check if credentials have been plugged in
function isFirebaseConfigured() {
  return (
    typeof firebase !== 'undefined' &&
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.includes('YOUR_FIREBASE') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.includes('gtnationdev-portfolio')
  );
}

// =============================================================================
// 2. FIREBASE INITIALIZATION
// =============================================================================
let auth = null;
let db = null;
let isInitialized = false;

try {
  if (typeof firebase !== 'undefined') {
    // Only initialize real Firebase if configuration is provided
    if (isFirebaseConfigured()) {
      firebase.initializeApp(firebaseConfig);
      auth = firebase.auth();
      db = firebase.firestore();
      isInitialized = true;
      console.log('GTNationDEV: Firebase Auth and Firestore initialized successfully.');
    } else {
      console.warn('GTNationDEV: Firebase credentials not yet configured. Running in Local Demo Persistence mode. See FIREBASE_SETUP.md.');
    }
  }
} catch (err) {
  console.error('GTNationDEV: Firebase initialization warning:', err);
}

// =============================================================================
// 3. LOCAL DEMO FALLBACK DATABASE (Used when Firebase keys are pending setup)
// =============================================================================
const DemoStorage = {
  getAccounts() {
    try {
      return JSON.parse(localStorage.getItem('gtnation_registered_accounts') || '[]');
    } catch {
      return [];
    }
  },
  saveAccount(account) {
    const accounts = this.getAccounts();
    const existingIndex = accounts.findIndex(a => a.email.toLowerCase() === account.email.toLowerCase());
    if (existingIndex >= 0) {
      accounts[existingIndex] = { ...accounts[existingIndex], ...account };
    } else {
      accounts.push(account);
    }
    localStorage.setItem('gtnation_registered_accounts', JSON.stringify(accounts));
  },
  findAccount(identifier) {
    const id = identifier.toLowerCase().trim();
    return this.getAccounts().find(a => 
      (a.email && a.email.toLowerCase() === id) || 
      (a.phone && a.phone.replace(/\s+/g, '') === id.replace(/\s+/g, ''))
    );
  }
};

// =============================================================================
// 4. GTNationAuth SERVICE API
// =============================================================================
const GTNationAuth = {
  isConfigured() {
    return isInitialized && isFirebaseConfigured();
  },

  /**
   * Register a new user account with Firebase Auth and Firestore
   */
  async register({ fullName, email, phone, password, role }) {
    if (this.isConfigured()) {
      try {
        // 1. Create user in Firebase Authentication
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const fbUser = userCredential.user;

        // 2. Update display name in Firebase Auth
        if (fullName) {
          await fbUser.updateProfile({ displayName: fullName });
        }

        // 3. Store full profile document in Cloud Firestore
        const profileData = {
          uid: fbUser.uid,
          name: fullName,
          email: email.toLowerCase(),
          phone: phone || '',
          role: role || 'Member',
          provider: 'password',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        await db.collection('users').doc(fbUser.uid).set(profileData);

        const session = {
          uid: fbUser.uid,
          name: fullName,
          email: email,
          phone: phone || '',
          role: role || 'Member',
          provider: 'firebase',
          loggedInAt: new Date().toISOString()
        };

        localStorage.setItem('gtnation_user', JSON.stringify(session));
        return { success: true, user: session };
      } catch (error) {
        return { success: false, error: this.formatErrorMessage(error) };
      }
    } else {
      // Local Demo Mode
      const existing = DemoStorage.findAccount(email);
      if (existing) {
        return { success: false, error: 'An account with this email already exists.' };
      }

      const newAccount = {
        uid: 'demo_' + Date.now(),
        name: fullName,
        email: email.toLowerCase(),
        phone: phone || '',
        passwordHash: btoa(password), // Obfuscated for local demo
        role: role || 'Member',
        provider: 'local_demo',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString()
      };

      DemoStorage.saveAccount(newAccount);

      const session = {
        uid: newAccount.uid,
        name: fullName,
        email: email,
        phone: phone || '',
        role: role || 'Member',
        provider: 'local_demo',
        loggedInAt: new Date().toISOString()
      };

      localStorage.setItem('gtnation_user', JSON.stringify(session));
      return { 
        success: true, 
        user: session, 
        isDemo: true,
        message: 'Account stored in local demo database. Add Firebase keys in assets/js/firebase-config.js to sync with Cloud Firestore.' 
      };
    }
  },

  /**
   * Log in an existing user
   */
  async login(identifier, password) {
    if (this.isConfigured()) {
      try {
        let email = identifier.trim();
        // If identifier doesn't contain @, check Firestore for matching phone
        if (!email.includes('@')) {
          const phoneSnap = await db.collection('users').where('phone', '==', email).limit(1).get();
          if (!phoneSnap.empty) {
            email = phoneSnap.docs[0].data().email;
          } else {
            return { success: false, error: 'No account registered with that phone number. Please use your email.' };
          }
        }

        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const fbUser = userCredential.user;

        // Fetch user data from Cloud Firestore
        let userData = {
          uid: fbUser.uid,
          name: fbUser.displayName || email.split('@')[0],
          email: fbUser.email,
          role: 'Member'
        };

        try {
          const userDoc = await db.collection('users').doc(fbUser.uid).get();
          if (userDoc.exists) {
            userData = { ...userData, ...userDoc.data() };
            // Update last login timestamp
            await db.collection('users').doc(fbUser.uid).update({
              lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
        } catch (dbErr) {
          console.warn('Could not read user profile from Firestore:', dbErr);
        }

        const session = {
          uid: fbUser.uid,
          name: userData.name || fbUser.displayName || 'GTNation Member',
          email: fbUser.email,
          phone: userData.phone || '',
          role: userData.role || 'Member',
          provider: 'firebase',
          loggedInAt: new Date().toISOString()
        };

        localStorage.setItem('gtnation_user', JSON.stringify(session));
        return { success: true, user: session };
      } catch (error) {
        return { success: false, error: this.formatErrorMessage(error) };
      }
    } else {
      // Local Demo Mode
      const account = DemoStorage.findAccount(identifier);
      if (!account) {
        return { success: false, error: 'Account not found. Please create an account first or check your spelling.' };
      }

      if (account.passwordHash && account.passwordHash !== btoa(password)) {
        return { success: false, error: 'Incorrect password. Please try again or click Forgot password.' };
      }

      const session = {
        uid: account.uid,
        name: account.name || 'GTNation Member',
        email: account.email,
        phone: account.phone || '',
        role: account.role || 'Member',
        provider: 'local_demo',
        loggedInAt: new Date().toISOString()
      };

      localStorage.setItem('gtnation_user', JSON.stringify(session));
      return { 
        success: true, 
        user: session, 
        isDemo: true 
      };
    }
  },

  /**
   * Google OAuth Sign-In
   */
  async loginWithGoogle() {
    if (this.isConfigured()) {
      try {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const userCredential = await auth.signInWithPopup(provider);
        const fbUser = userCredential.user;

        // Sync with Cloud Firestore
        const userRef = db.collection('users').doc(fbUser.uid);
        const userDoc = await userRef.get();
        let role = 'Member';

        if (!userDoc.exists) {
          await userRef.set({
            uid: fbUser.uid,
            name: fbUser.displayName || 'Google User',
            email: fbUser.email,
            photoURL: fbUser.photoURL || '',
            role: 'Client',
            provider: 'google.com',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        } else {
          role = userDoc.data().role || 'Member';
          await userRef.update({
            lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        }

        const session = {
          uid: fbUser.uid,
          name: fbUser.displayName || fbUser.email.split('@')[0],
          email: fbUser.email,
          role: role,
          provider: 'google',
          photoURL: fbUser.photoURL || '',
          loggedInAt: new Date().toISOString()
        };

        localStorage.setItem('gtnation_user', JSON.stringify(session));
        return { success: true, user: session };
      } catch (error) {
        return { success: false, error: this.formatErrorMessage(error) };
      }
    } else {
      // Local Demo Mode Google simulation
      const session = {
        uid: 'demo_google_' + Date.now(),
        name: 'Google User',
        email: 'user@gmail.com',
        role: 'Client',
        provider: 'google_demo',
        loggedInAt: new Date().toISOString()
      };
      localStorage.setItem('gtnation_user', JSON.stringify(session));
      return { 
        success: true, 
        user: session, 
        isDemo: true, 
        message: 'Google Sign-in simulated (local demo mode). Configure Firebase in assets/js/firebase-config.js for live Google OAuth.' 
      };
    }
  },

  /**
   * GitHub OAuth Sign-In
   */
  async loginWithGithub() {
    if (this.isConfigured()) {
      try {
        const provider = new firebase.auth.GithubAuthProvider();
        const userCredential = await auth.signInWithPopup(provider);
        const fbUser = userCredential.user;

        const userRef = db.collection('users').doc(fbUser.uid);
        const userDoc = await userRef.get();
        let role = 'Developer';

        if (!userDoc.exists) {
          await userRef.set({
            uid: fbUser.uid,
            name: fbUser.displayName || 'GitHub Developer',
            email: fbUser.email || '',
            photoURL: fbUser.photoURL || '',
            role: 'Developer',
            provider: 'github.com',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        } else {
          role = userDoc.data().role || 'Developer';
          await userRef.update({
            lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        }

        const session = {
          uid: fbUser.uid,
          name: fbUser.displayName || 'GitHub Developer',
          email: fbUser.email || '',
          role: role,
          provider: 'github',
          photoURL: fbUser.photoURL || '',
          loggedInAt: new Date().toISOString()
        };

        localStorage.setItem('gtnation_user', JSON.stringify(session));
        return { success: true, user: session };
      } catch (error) {
        return { success: false, error: this.formatErrorMessage(error) };
      }
    } else {
      const session = {
        uid: 'demo_github_' + Date.now(),
        name: 'GitHub Engineer',
        email: 'developer@github.com',
        role: 'Developer',
        provider: 'github_demo',
        loggedInAt: new Date().toISOString()
      };
      localStorage.setItem('gtnation_user', JSON.stringify(session));
      return { 
        success: true, 
        user: session, 
        isDemo: true,
        message: 'GitHub Sign-in simulated (local demo mode). Configure Firebase in assets/js/firebase-config.js for live GitHub OAuth.' 
      };
    }
  },

  /**
   * Password Reset Email
   */
  async resetPassword(email) {
    if (!email || !email.includes('@')) {
      return { success: false, error: 'Please enter a valid email address for password reset.' };
    }

    if (this.isConfigured()) {
      try {
        await auth.sendPasswordResetEmail(email.trim());
        return { success: true, message: `Password reset link sent to ${email}. Check your inbox.` };
      } catch (error) {
        return { success: false, error: this.formatErrorMessage(error) };
      }
    } else {
      return { 
        success: true, 
        message: `[Demo Mode] Reset instruction simulation for ${email}. Setup live Firebase to receive real password reset emails.` 
      };
    }
  },

  /**
   * Log out active session
   */
  async logout() {
    try {
      if (this.isConfigured() && auth) {
        await auth.signOut();
      }
    } catch (err) {
      console.warn('Sign-out error:', err);
    } finally {
      localStorage.removeItem('gtnation_user');
    }
    return { success: true };
  },

  /**
   * Listen to real-time auth changes
   */
  onAuthStateChanged(callback) {
    if (this.isConfigured() && auth) {
      auth.onAuthStateChanged(async (fbUser) => {
        if (fbUser) {
          let userData = {
            uid: fbUser.uid,
            name: fbUser.displayName || fbUser.email.split('@')[0],
            email: fbUser.email
          };
          try {
            const doc = await db.collection('users').doc(fbUser.uid).get();
            if (doc.exists) {
              userData = { ...userData, ...doc.data() };
            }
          } catch (e) {
            // fallback
          }
          localStorage.setItem('gtnation_user', JSON.stringify(userData));
          callback(userData);
        } else {
          callback(null);
        }
      });
    }
  },

  /**
   * Map Firebase error codes to friendly human-readable alerts
   */
  formatErrorMessage(error) {
    if (!error) return 'An unexpected error occurred. Please try again.';
    const code = error.code || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'This email is already registered. Please log in instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not enabled in your Firebase Console.';
      case 'auth/weak-password':
        return 'The password is too weak. Please use at least 8 characters.';
      case 'auth/user-disabled':
        return 'This user account has been disabled.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Invalid email or password. Please check your credentials.';
      case 'auth/too-many-requests':
        return 'Access to this account has been temporarily disabled due to many failed login attempts. Reset your password or try again later.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in window was closed before completion.';
      case 'auth/cancelled-popup-request':
        return 'Only one popup request allowed at a time.';
      case 'auth/network-request-failed':
        return 'Network connection failed. Please verify your internet connection.';
      default:
        return error.message || 'An error occurred during authentication.';
    }
  }
};

window.GTNationAuth = GTNationAuth;
