/**
 * Authentication Module - Handles signup/login flows
 */

class AuthManager {
    constructor() {
        this.currentStep = 1;
        this.userData = {
            email: '',
            otp: '',
            role: 'student',
            username: '',
            password: ''
        };
        this.timer = null;
        this.timerSeconds = 60;

        this.init();
    }

    init() {
        this.bindThemeToggle();
        this.bindSignupEvents();
        this.bindLoginEvents();
        this.bindPasswordToggle();
    }

    // Theme Toggle
    bindThemeToggle() {
        const toggle = document.getElementById('theme-toggle');
        if (toggle) {
            // Check saved theme
            const savedTheme = localStorage.getItem('theme') || 'dark';
            document.documentElement.setAttribute('data-theme', savedTheme);

            toggle.addEventListener('click', () => {
                const current = document.documentElement.getAttribute('data-theme');
                const next = current === 'dark' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', next);
                localStorage.setItem('theme', next);
            });
        }
    }

    // Password Toggle
    bindPasswordToggle() {
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', () => {
                const wrapper = btn.closest('.input-wrapper');
                const input = wrapper.querySelector('input');
                const eyeOpen = btn.querySelector('.eye-open');
                const eyeClosed = btn.querySelector('.eye-closed');

                if (input.type === 'password') {
                    input.type = 'text';
                    eyeOpen.classList.add('hidden');
                    eyeClosed.classList.remove('hidden');
                } else {
                    input.type = 'password';
                    eyeOpen.classList.remove('hidden');
                    eyeClosed.classList.add('hidden');
                }
            });
        });
    }

    // Signup Flow
    bindSignupEvents() {
        // Step 1: Email form
        const emailForm = document.getElementById('email-form');
        if (emailForm) {
            emailForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleEmailSubmit();
            });
        }

        // Step 2: OTP form
        const otpForm = document.getElementById('otp-form');
        if (otpForm) {
            this.setupOTPInputs();
            otpForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleOTPSubmit();
            });
        }

        // Back button
        const backBtn = document.getElementById('back-to-email');
        if (backBtn) {
            backBtn.addEventListener('click', () => this.goToStep(1));
        }

        // Resend OTP
        const resendBtn = document.getElementById('resend-btn');
        if (resendBtn) {
            resendBtn.addEventListener('click', () => this.resendOTP());
        }

        // Step 3: Profile form
        const profileForm = document.getElementById('profile-form');
        if (profileForm) {
            this.setupRoleSelection();
            this.setupPasswordStrength();
            profileForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleProfileSubmit();
            });
        }
    }

    // Login Flow
    bindLoginEvents() {
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }
    }

    // Email Submit
    handleEmailSubmit() {
        const emailInput = document.getElementById('email');
        const email = emailInput.value.trim();

        // Validate .edu email (for prototype, we'll accept any email)
        if (!email || !email.includes('@')) {
            this.showError(emailInput, 'Please enter a valid email address');
            return;
        }

        this.userData.email = email;

        // Show loading state
        const btn = document.querySelector('#email-form .btn-primary');
        btn.innerHTML = '<span class="loading">Sending...</span>';
        btn.disabled = true;

        // Simulate sending OTP
        setTimeout(() => {
            btn.innerHTML = `<span>Send Verification Code</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                </svg>`;
            btn.disabled = false;

            // Update email display
            document.getElementById('email-display').textContent = email;

            // Go to OTP step
            this.goToStep(2);
            this.startOTPTimer();

            // Focus first OTP input
            document.querySelector('.otp-input').focus();

            // Show mock OTP (for prototype)
            console.log('Mock OTP: 123456');
            this.showToast('Verification code sent! (Use: 123456)');
        }, 1500);
    }

    // OTP Inputs Setup
    setupOTPInputs() {
        const inputs = document.querySelectorAll('.otp-input');

        inputs.forEach((input, index) => {
            input.addEventListener('input', (e) => {
                const value = e.target.value;

                // Only allow numbers
                e.target.value = value.replace(/[^0-9]/g, '');

                if (value && index < inputs.length - 1) {
                    inputs[index + 1].focus();
                }

                // Mark as filled
                if (e.target.value) {
                    e.target.classList.add('filled');
                } else {
                    e.target.classList.remove('filled');
                }

                // Check if all filled
                this.checkOTPComplete();
            });

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !input.value && index > 0) {
                    inputs[index - 1].focus();
                }
            });

            input.addEventListener('paste', (e) => {
                e.preventDefault();
                const paste = (e.clipboardData || window.clipboardData).getData('text');
                const digits = paste.replace(/[^0-9]/g, '').slice(0, 6);

                digits.split('').forEach((digit, i) => {
                    if (inputs[i]) {
                        inputs[i].value = digit;
                        inputs[i].classList.add('filled');
                    }
                });

                this.checkOTPComplete();
            });
        });
    }

    checkOTPComplete() {
        const inputs = document.querySelectorAll('.otp-input');
        const allFilled = Array.from(inputs).every(input => input.value);
        const verifyBtn = document.getElementById('verify-btn');

        if (verifyBtn) {
            verifyBtn.disabled = !allFilled;
        }

        if (allFilled) {
            this.userData.otp = Array.from(inputs).map(i => i.value).join('');
        }
    }

    // OTP Timer
    startOTPTimer() {
        this.timerSeconds = 60;
        const timerEl = document.getElementById('timer');
        const timerText = document.getElementById('timer-text');
        const resendBtn = document.getElementById('resend-btn');

        timerText.classList.remove('hidden');
        resendBtn.classList.add('hidden');

        this.timer = setInterval(() => {
            this.timerSeconds--;
            timerEl.textContent = this.timerSeconds;

            if (this.timerSeconds <= 0) {
                clearInterval(this.timer);
                timerText.classList.add('hidden');
                resendBtn.classList.remove('hidden');
            }
        }, 1000);
    }

    resendOTP() {
        console.log('Resending OTP to:', this.userData.email);
        this.showToast('New code sent! (Use: 123456)');
        this.startOTPTimer();
    }

    // OTP Submit
    handleOTPSubmit() {
        // For prototype, accept 123456
        if (this.userData.otp === '123456') {
            this.goToStep(3);
        } else {
            this.showToast('Invalid code. Try: 123456', 'error');
            // Clear inputs
            document.querySelectorAll('.otp-input').forEach(input => {
                input.value = '';
                input.classList.remove('filled');
            });
            document.querySelector('.otp-input').focus();
        }
    }

    // Role Selection
    setupRoleSelection() {
        const roleCards = document.querySelectorAll('.role-card');
        const teacherNotice = document.getElementById('teacher-notice');
        const submitText = document.getElementById('submit-text');

        roleCards.forEach(card => {
            card.addEventListener('click', () => {
                const role = card.dataset.role;
                this.userData.role = role;

                if (role === 'teacher') {
                    teacherNotice.classList.remove('hidden');
                    submitText.textContent = 'Submit Teacher Application';
                } else {
                    teacherNotice.classList.add('hidden');
                    submitText.textContent = 'Create Student Account';
                }
            });
        });
    }

    // Password Strength
    setupPasswordStrength() {
        const passwordInput = document.getElementById('password');
        const strengthBar = document.querySelector('.strength-bar');
        const strengthText = document.querySelector('.strength-text');

        if (passwordInput && strengthBar) {
            passwordInput.addEventListener('input', () => {
                const password = passwordInput.value;
                const strength = this.calculatePasswordStrength(password);

                strengthBar.className = 'strength-bar ' + strength.level;
                strengthText.textContent = strength.text;
            });
        }
    }

    calculatePasswordStrength(password) {
        if (password.length < 6) {
            return { level: '', text: 'Too short' };
        }

        let score = 0;
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^a-zA-Z0-9]/.test(password)) score++;

        if (score < 2) return { level: 'weak', text: 'Weak password' };
        if (score < 4) return { level: 'medium', text: 'Medium strength' };
        return { level: 'strong', text: 'Strong password' };
    }

    // Profile Submit
    handleProfileSubmit() {
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        // Validate
        if (username.length < 3) {
            this.showToast('Username must be at least 3 characters', 'error');
            return;
        }

        if (password.length < 8) {
            this.showToast('Password must be at least 8 characters', 'error');
            return;
        }

        if (password !== confirmPassword) {
            this.showToast('Passwords do not match', 'error');
            return;
        }

        this.userData.username = username;
        this.userData.password = password;

        // Save to localStorage (prototype)
        this.saveUser();

        // Show appropriate success state
        if (this.userData.role === 'teacher') {
            this.showStep('step-pending');
        } else {
            this.showStep('step-success');
        }
    }

    // Save User (Prototype)
    saveUser() {
        const users = JSON.parse(localStorage.getItem('incogUsers') || '[]');

        const newUser = {
            id: Date.now(),
            email: this.userData.email,
            username: this.userData.username,
            password: this.userData.password, // In real app, this would be hashed
            role: this.userData.role,
            status: this.userData.role === 'teacher' ? 'pending' : 'approved',
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        localStorage.setItem('incogUsers', JSON.stringify(users));

        console.log('User saved:', newUser);
    }

    // Login Handler
    handleLogin() {
        const emailInput = document.getElementById('email');
        const passwordInput = document.getElementById('password');
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        const users = JSON.parse(localStorage.getItem('incogUsers') || '[]');
        const user = users.find(u =>
            (u.email === email || u.username === email) && u.password === password
        );

        const errorMessage = document.getElementById('error-message');
        const pendingMessage = document.getElementById('pending-message');

        errorMessage.classList.add('hidden');
        pendingMessage.classList.add('hidden');

        if (!user) {
            errorMessage.classList.remove('hidden');
            return;
        }

        if (user.status === 'pending') {
            pendingMessage.classList.remove('hidden');
            return;
        }

        if (user.status === 'rejected') {
            document.getElementById('error-text').textContent =
                'Your teacher application was not approved.';
            errorMessage.classList.remove('hidden');
            return;
        }

        // Success - save current user and redirect
        localStorage.setItem('currentUser', JSON.stringify(user));
        this.showToast('Login successful!');

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }

    // Step Navigation
    goToStep(step) {
        this.currentStep = step;

        // Update step indicators
        document.querySelectorAll('.step').forEach((el, index) => {
            el.classList.remove('active', 'completed');
            if (index + 1 < step) {
                el.classList.add('completed');
            } else if (index + 1 === step) {
                el.classList.add('active');
            }
        });

        // Show step content
        const stepMap = { 1: 'step-email', 2: 'step-otp', 3: 'step-profile' };
        this.showStep(stepMap[step]);
    }

    showStep(stepId) {
        document.querySelectorAll('.auth-step').forEach(step => {
            step.classList.remove('active');
        });

        const step = document.getElementById(stepId);
        if (step) {
            step.classList.add('active');
        }
    }

    // Utilities
    showError(input, message) {
        // Add error styling
        input.style.borderColor = 'var(--error)';
        this.showToast(message, 'error');

        setTimeout(() => {
            input.style.borderColor = '';
        }, 3000);
    }

    showToast(message, type = 'success') {
        // Create toast if doesn't exist
        let toast = document.getElementById('auth-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'auth-toast';
            toast.style.cssText = `
                position: fixed;
                bottom: 2rem;
                left: 50%;
                transform: translateX(-50%) translateY(100px);
                padding: 1rem 1.5rem;
                background: var(--bg-panel);
                border: 1px solid var(--border-color);
                border-radius: 100px;
                font-size: 0.9rem;
                font-weight: 500;
                z-index: 1000;
                transition: transform 0.3s ease, opacity 0.3s ease;
                opacity: 0;
                box-shadow: var(--shadow-lg);
            `;
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.style.borderColor = type === 'error' ? 'var(--error)' : 'var(--success)';
        toast.style.transform = 'translateX(-50%) translateY(0)';
        toast.style.opacity = '1';

        setTimeout(() => {
            toast.style.transform = 'translateX(-50%) translateY(100px)';
            toast.style.opacity = '0';
        }, 3000);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.auth = new AuthManager();
});
