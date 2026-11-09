/**
 * GTNationDEV Portfolio & Auth/Download System
 * Author: Dan Mungufeni (GTNationDEV)
 * High-performance vanilla JavaScript interactive controller
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const modalOverlay = document.getElementById('authModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const heroImg = document.getElementById('authHeroImg');
  
  // Views
  const loginView = document.getElementById('loginView');
  const registerView = document.getElementById('registerView');
  const downloadView = document.getElementById('downloadView');
  const allViews = [loginView, registerView, downloadView];

  // Forms
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const downloadForm = document.getElementById('downloadForm');

  // User Header State
  const headerGuestActions = document.getElementById('headerGuestActions');
  const headerUserBadge = document.getElementById('headerUserBadge');
  const headerUserName = document.getElementById('headerUserName');
  const btnLogout = document.getElementById('btnLogout');

  // Toast Container
  const toastContainer = document.getElementById('toastContainer');

  // Hero assets
  const HERO_IMAGES = {
    login: 'assets/images/hero-login.png',
    register: 'assets/images/hero-register.png',
    download: 'assets/images/hero-register.png'
  };

  // --- Mode Switching ---
  function switchMode(mode) {
    // Hide all views
    allViews.forEach(v => {
      if (v) v.classList.remove('active');
    });

    // Update Hero Image
    if (heroImg && HERO_IMAGES[mode]) {
      heroImg.src = HERO_IMAGES[mode];
    }

    // Activate specific view
    if (mode === 'login' && loginView) {
      loginView.classList.add('active');
    } else if (mode === 'register' && registerView) {
      registerView.classList.add('active');
    } else if (mode === 'download' && downloadView) {
      downloadView.classList.add('active');
    }

    // Update URL hash smoothly if inside modal or page
    if (window.location.hash !== `#${mode}`) {
      history.replaceState(null, null, `#${mode}`);
    }
  }

  // --- Modal Open / Close Logic ---
  function openModal(mode = 'login') {
    if (!modalOverlay) return;
    switchMode(mode);
    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
    // Reset hash without jump
    if (window.location.hash) {
      history.replaceState(null, null, window.location.pathname + window.location.search);
    }
  }

  // --- Event Listeners for Open Triggers ---
  document.querySelectorAll('[data-open-modal]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const mode = trigger.getAttribute('data-open-modal') || 'login';
      openModal(mode);
    });
  });

  // Switch links (e.g. "Don't have an account? Register ->")
  document.querySelectorAll('[data-switch-mode]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetMode = link.getAttribute('data-switch-mode');
      switchMode(targetMode);
    });
  });

  // Close triggers
  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }

  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        closeModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('open')) {
      closeModal();
    }
  });

  // Guest bypass button ("Continue to Homepage as Guest ->")
  const guestBypassBtn = document.getElementById('guestBypassBtn');
  if (guestBypassBtn) {
    guestBypassBtn.addEventListener('click', (e) => {
      e.preventDefault();
      closeModal();
      showToast('Exploring GTNationDEV portfolio in Guest Mode.');
    });
  }

  // --- Auto-Popup Login Form First Before Accessing Home Page ---
  function initAutoPopup() {
    if (!modalOverlay) return;

    // Check URL hash if specific mode is requested
    const currentHash = window.location.hash.replace('#', '');
    const validModes = ['login', 'register', 'download'];
    const initialMode = validModes.includes(currentHash) ? currentHash : 'login';

    // Check if user is already signed in
    const activeUser = localStorage.getItem('gtnation_user');

    if (!activeUser) {
      // User is not signed in: Login form MUST pop up first before accessing the home page
      setTimeout(() => {
        openModal(initialMode);
      }, 250);
    } else if (validModes.includes(currentHash)) {
      // User is logged in but specifically clicked a link with #login / #register / #download
      openModal(currentHash);
    }
  }

  initAutoPopup();

  // --- Password Visibility Toggles ---
  document.querySelectorAll('.btn-toggle-password').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;

      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';

      // Update Eye Icon
      if (isPassword) {
        // Eye Off (slashed) icon
        btn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
          </svg>
        `;
      } else {
        // Eye Normal icon
        btn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        `;
      }
    });
  });

  // --- Toast Notification System ---
  function showToast(message, type = 'success') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast-msg ${type}`;
    
    const icon = type === 'success' 
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;

    toast.innerHTML = `
      ${icon}
      <span>${message}</span>
    `;

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 400);
    }, 3800);
  }

  // --- User Session State ---
  function updateUserSession() {
    const savedUser = localStorage.getItem('gtnation_user');
    if (savedUser && headerGuestActions && headerUserBadge) {
      const user = JSON.parse(savedUser);
      headerGuestActions.style.display = 'none';
      headerUserBadge.style.display = 'flex';
      if (headerUserName) {
        headerUserName.textContent = user.name || 'GTNation Member';
      }
    } else if (headerGuestActions && headerUserBadge) {
      headerGuestActions.style.display = 'flex';
      headerUserBadge.style.display = 'none';
    }
  }

  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      if (window.GTNationAuth) {
        await window.GTNationAuth.logout();
      } else {
        localStorage.removeItem('gtnation_user');
      }
      updateUserSession();
      showToast('You have been signed out.');
      setTimeout(() => {
        openModal('login');
      }, 400);
    });
  }

  updateUserSession();

  // Listen for real-time Firebase Auth state updates
  if (window.GTNationAuth && typeof window.GTNationAuth.onAuthStateChanged === 'function') {
    window.GTNationAuth.onAuthStateChanged(() => {
      updateUserSession();
    });
  }

  // --- Login Form Submission (Firebase Auth + Firestore) ---
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const identifier = document.getElementById('loginIdentifier')?.value.trim();
      const password = document.getElementById('loginPassword')?.value;
      const submitBtn = loginForm.querySelector('.btn-auth-submit');

      if (!identifier || !password) {
        showToast('Please fill in both email/phone and password.', 'error');
        return;
      }

      const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Verifying credentials...</span>`;
      }

      try {
        const result = window.GTNationAuth 
          ? await window.GTNationAuth.login(identifier, password)
          : { success: true, user: { name: identifier.split('@')[0], email: identifier } };

        if (result.success) {
          updateUserSession();
          showToast(`Welcome back, ${result.user.name || 'Member'}! Sign in successful.`);
          loginForm.reset();
          if (result.isDemo && result.message) {
            setTimeout(() => showToast(result.message), 2200);
          }
          setTimeout(() => {
            closeModal();
          }, 600);
        } else {
          showToast(result.error || 'Login failed. Please check your credentials.', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Login failed. Please try again.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origBtnHtml;
        }
      }
    });
  }

  // --- Register Form Submission (Firebase Auth + Firestore Storage) ---
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fullName = document.getElementById('regFullName')?.value.trim();
      const email = document.getElementById('regEmail')?.value.trim();
      const phone = document.getElementById('regPhone')?.value.trim();
      const password = document.getElementById('regPassword')?.value;
      const confirmPassword = document.getElementById('regConfirmPassword')?.value;
      const role = document.getElementById('regRole')?.value;
      const termsAgree = document.getElementById('regTermsAgree')?.checked;
      const submitBtn = registerForm.querySelector('.btn-auth-submit');

      if (!fullName || !email || !password || !confirmPassword) {
        showToast('Please complete all required fields.', 'error');
        return;
      }

      if (password.length < 8) {
        showToast('Password must be at least 8 characters long.', 'error');
        return;
      }

      if (password !== confirmPassword) {
        showToast('Passwords do not match. Please re-enter.', 'error');
        return;
      }

      if (!termsAgree) {
        showToast('Please agree to the Terms & Conditions.', 'error');
        return;
      }

      const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>Creating account & saving to Firestore...</span>`;
      }

      try {
        const result = window.GTNationAuth 
          ? await window.GTNationAuth.register({ fullName, email, phone, password, role })
          : { success: true, user: { name: fullName, email: email } };

        if (result.success) {
          updateUserSession();
          showToast(`Account created successfully! Welcome to GTNationDEV, ${fullName}.`);
          registerForm.reset();
          if (result.isDemo && result.message) {
            setTimeout(() => showToast(result.message), 2500);
          }
          setTimeout(() => {
            closeModal();
          }, 700);
        } else {
          showToast(result.error || 'Failed to create account.', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Account creation failed.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origBtnHtml;
        }
      }
    });
  }

  // --- Download Form & Asset Delivery ---
  if (downloadForm) {
    downloadForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const dlName = document.getElementById('dlName')?.value.trim();
      const dlEmail = document.getElementById('dlEmail')?.value.trim();
      const selectedPack = document.querySelector('input[name="downloadPack"]:checked')?.value || 'cv';
      const progressBox = document.getElementById('downloadProgressBox');
      const progressBar = document.getElementById('downloadProgressBar');
      const submitBtn = downloadForm.querySelector('.btn-auth-submit');

      if (!dlName || !dlEmail) {
        showToast('Please provide your name and email to download.', 'error');
        return;
      }

      // Show Progress Bar
      if (progressBox && progressBar) {
        progressBox.style.display = 'block';
        if (submitBtn) submitBtn.disabled = true;

        let progress = 0;
        const interval = setInterval(() => {
          progress += 20;
          progressBar.style.width = `${progress}%`;
          
          if (progress >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              // Trigger Real File Download
              triggerFileDownload(selectedPack, dlName);
              showToast(`Download started! Thank you ${dlName}.`);
              downloadForm.reset();
              progressBox.style.display = 'none';
              progressBar.style.width = '0%';
              if (submitBtn) submitBtn.disabled = false;
              
              setTimeout(() => {
                closeModal();
              }, 1200);
            }, 300);
          }
        }, 120);
      }
    });
  }

  // --- Trigger File Download Routine ---
  function triggerFileDownload(packType, requesterName) {
    const fileMap = {
      'cv': {
        url: 'assets/docs/Dan_Mungufeni_CV.html',
        filename: 'Dan_Mungufeni_CV.html'
      },
      'portfolio': {
        url: 'assets/docs/Dan_Mungufeni_CV.html',
        filename: 'GTNationDEV_Portfolio_Pack.html'
      },
      'tech': {
        url: 'assets/docs/Dan_Mungufeni_CV.html',
        filename: 'Dan_Mungufeni_Tech_Profile.html'
      }
    };

    const target = fileMap[packType] || fileMap['cv'];
    const anchor = document.createElement('a');
    anchor.href = target.url;
    anchor.download = target.filename;
    anchor.target = '_blank';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  // --- Social Auth (Google / GitHub) ---
  document.querySelectorAll('.btn-social').forEach(btn => {
    btn.addEventListener('click', async () => {
      const providerText = btn.textContent.trim().toLowerCase();
      const origHtml = btn.innerHTML;
      btn.disabled = true;

      try {
        let result;
        if (providerText.includes('google')) {
          result = window.GTNationAuth ? await window.GTNationAuth.loginWithGoogle() : null;
        } else if (providerText.includes('github')) {
          result = window.GTNationAuth ? await window.GTNationAuth.loginWithGithub() : null;
        } else {
          result = { success: true, user: { name: `GTNation Member (${providerText})`, role: 'Member' } };
        }

        if (result && result.success) {
          updateUserSession();
          showToast(`Authenticated seamlessly with ${result.user.name}!`);
          if (result.isDemo && result.message) {
            setTimeout(() => showToast(result.message), 2500);
          }
          setTimeout(() => closeModal(), 600);
        } else if (result && result.error) {
          showToast(result.error, 'error');
        }
      } catch (err) {
        showToast(err.message || 'Social sign-in failed.', 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    });
  });

  // --- Forgot Password Handler ---
  document.querySelectorAll('.forgot-password-link').forEach(link => {
    link.addEventListener('click', async (e) => {
      e.preventDefault();
      const currentIdentifier = document.getElementById('loginIdentifier')?.value.trim();
      const defaultEmail = (currentIdentifier && currentIdentifier.includes('@')) ? currentIdentifier : '';
      const email = prompt('Enter your registered email address to receive a password reset link:', defaultEmail);
      
      if (!email) return;

      showToast('Sending password reset email...');
      if (window.GTNationAuth) {
        const res = await window.GTNationAuth.resetPassword(email);
        if (res.success) {
          showToast(res.message || `Password reset link sent to ${email}!`);
        } else {
          showToast(res.error || 'Failed to send password reset email.', 'error');
        }
      } else {
        showToast(`Password reset link sent to ${email}.`);
      }
    });
  });

  // Pack selector styling active state
  document.querySelectorAll('.pack-card-option').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.pack-card-option').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      const radio = card.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });
});
