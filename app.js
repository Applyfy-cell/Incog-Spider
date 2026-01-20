/**
 * Main Application - Spider Web Canvas and UI Management
 */

class IncogSpider {
    constructor() {
        this.canvas = document.getElementById('spider-web');
        this.ctx = this.canvas.getContext('2d');
        this.network = new NetworkManager();
        this.messaging = new MessagingManager();

        this.lastTime = 0;
        this.animationId = null;
        this.isDarkTheme = true;
        this.currentUser = null;

        this.init();
    }

    init() {
        this.loadTheme();
        this.loadCurrentUser();
        this.updateAuthUI();
        this.setupCanvas();
        this.network.initialize(12, 8);
        this.network.positionUsers(this.canvas.width, this.canvas.height);
        this.bindEvents();
        this.updateUserList();
        this.animate(0);
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        this.isDarkTheme = savedTheme === 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }

    loadCurrentUser() {
        const userData = localStorage.getItem('currentUser');
        if (userData) {
            this.currentUser = JSON.parse(userData);
        }
    }

    updateAuthUI() {
        const headerAvatar = document.getElementById('header-avatar');
        const headerUsername = document.getElementById('header-username');
        const dropdownHeader = document.getElementById('dropdown-header');
        const loginLink = document.getElementById('login-link');
        const signupLink = document.getElementById('signup-link');
        const adminLink = document.getElementById('admin-link');
        const logoutBtn = document.getElementById('logout-btn');

        if (this.currentUser) {
            const initials = this.getInitials(this.currentUser.username);
            headerAvatar.innerHTML = `<span>${initials}</span>`;
            headerAvatar.className = 'user-avatar ' + (this.currentUser.role === 'teacher' ? 'teacher' : 'student');
            headerUsername.textContent = this.currentUser.username;

            dropdownHeader.innerHTML = `<span>${this.currentUser.email}</span>`;

            loginLink.classList.add('hidden');
            signupLink.classList.add('hidden');
            adminLink.classList.remove('hidden');
            logoutBtn.classList.remove('hidden');
        } else {
            headerAvatar.innerHTML = '<span>?</span>';
            headerAvatar.className = 'user-avatar anonymous';
            headerUsername.textContent = 'Guest';
            dropdownHeader.innerHTML = '<span>Not logged in</span>';

            loginLink.classList.remove('hidden');
            signupLink.classList.remove('hidden');
            adminLink.classList.add('hidden');
            logoutBtn.classList.add('hidden');
        }
    }

    getInitials(name) {
        if (!name) return '?';
        const words = name.match(/[A-Z][a-z]*/g) || [name.charAt(0).toUpperCase()];
        return words.slice(0, 2).map(w => w.charAt(0)).join('');
    }

    logout() {
        localStorage.removeItem('currentUser');
        this.currentUser = null;
        this.updateAuthUI();
        this.showToast('Logged out successfully');
    }

    setupCanvas() {
        const resize = () => {
            const container = document.getElementById('web-container');
            this.canvas.width = container.offsetWidth;
            this.canvas.height = container.offsetHeight;
            if (this.network.users.length > 0) {
                this.network.positionUsers(this.canvas.width, this.canvas.height);
            }
        };
        resize();
        window.addEventListener('resize', resize);
    }

    bindEvents() {
        // Theme toggle
        document.getElementById('theme-toggle').addEventListener('click', () => {
            this.isDarkTheme = !this.isDarkTheme;
            const theme = this.isDarkTheme ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('theme', theme);
        });

        // Logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }

        // Canvas interactions
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('mouseleave', () => this.handleMouseLeave());

        // Search
        document.getElementById('user-search').addEventListener('input', (e) => {
            this.updateUserList(e.target.value);
        });

        // Modal close
        document.getElementById('close-modal').addEventListener('click', () => this.closeModal());
        document.getElementById('profile-modal').addEventListener('click', (e) => {
            if (e.target.id === 'profile-modal') this.closeModal();
        });

        // Start chat from modal
        document.getElementById('start-chat').addEventListener('click', () => {
            this.closeModal();
            if (this.network.selectedUser) this.openChat(this.network.selectedUser);
        });

        // Message panel
        document.getElementById('close-message').addEventListener('click', () => this.closeChat());
        document.getElementById('send-message').addEventListener('click', () => this.sendMessage());
        document.getElementById('message-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
        document.getElementById('stay-anonymous').addEventListener('change', (e) => {
            this.messaging.setAnonymous(e.target.checked);
        });

        // Listen for new messages
        window.addEventListener('newMessage', (e) => this.addMessageToUI(e.detail));
    }

    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const user = this.network.getUserAtPosition(x, y);

        // Reset all hover states
        this.network.visibleUsers.forEach(u => u.hovered = false);

        if (user) {
            user.hovered = true;
            this.network.hoveredUser = user;
            this.canvas.style.cursor = 'pointer';

            // Reveal hidden connections on hover
            const revealed = this.network.revealConnectedHidden(user);
            if (revealed.length > 0) this.updateUserList();
        } else {
            this.network.hoveredUser = null;
            this.canvas.style.cursor = 'crosshair';
        }
    }

    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const user = this.network.getUserAtPosition(x, y);
        if (user) {
            this.network.selectedUser = user;
            this.showProfileModal(user);
        }
    }

    handleMouseLeave() {
        this.network.visibleUsers.forEach(u => u.hovered = false);
        this.network.hoveredUser = null;
    }

    showProfileModal(user) {
        const modal = document.getElementById('profile-modal');
        const avatar = document.getElementById('profile-avatar');

        avatar.textContent = user.initials;
        avatar.className = 'profile-avatar' + (user.isTeacher ? ' teacher' : '');

        document.getElementById('profile-name').textContent = user.name;
        const roleEl = document.getElementById('profile-role');
        roleEl.textContent = user.isTeacher ? '⭐ Faculty - ' + user.department : 'Student - ' + user.department;
        roleEl.className = 'profile-role' + (user.isTeacher ? ' teacher' : '');

        document.getElementById('profile-connections').textContent = user.connections.length;
        document.getElementById('profile-messages').textContent = user.messageCount;

        modal.classList.add('active');
    }

    closeModal() {
        document.getElementById('profile-modal').classList.remove('active');
    }

    openChat(user) {
        const messages = this.messaging.openChat(user);
        const panel = document.getElementById('message-panel');
        const avatar = document.getElementById('message-avatar');

        avatar.textContent = user.initials;
        avatar.className = 'message-avatar' + (user.isTeacher ? ' teacher' : '');
        document.getElementById('message-username').textContent = user.name + (user.isTeacher ? ' ⭐' : '');

        // Render existing messages
        const body = document.getElementById('message-body');
        body.innerHTML = `<div class="encryption-notice">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <p>Messages are end-to-end encrypted. Your identity remains anonymous unless you reveal it.</p>
        </div>`;

        messages.forEach(msg => this.addMessageToUI(msg, false));
        panel.classList.add('active');
        document.getElementById('message-input').focus();
    }

    closeChat() {
        document.getElementById('message-panel').classList.remove('active');
        this.messaging.closeChat();
    }

    sendMessage() {
        const input = document.getElementById('message-input');
        const text = input.value;

        const message = this.messaging.sendMessage(text);
        if (message) {
            this.addMessageToUI(message);
            input.value = '';
            this.showToast('Message sent securely! 🔒');
        }
    }

    addMessageToUI(message, scroll = true) {
        const body = document.getElementById('message-body');
        const bubble = document.createElement('div');
        bubble.className = 'message-bubble ' + (message.sent ? 'sent' : 'received');
        bubble.innerHTML = `
            <p>${message.text}</p>
            <span class="message-time">${this.messaging.formatTime(message.timestamp)}</span>
        `;
        body.appendChild(bubble);
        if (scroll) body.scrollTop = body.scrollHeight;
    }

    showToast(text) {
        const toast = document.getElementById('toast');
        document.getElementById('toast-message').textContent = text;
        toast.classList.add('active');
        setTimeout(() => toast.classList.remove('active'), 3000);
    }

    updateUserList(filter = '') {
        const users = this.network.searchUsers(filter);
        const list = document.getElementById('user-list');
        const online = users.filter(u => u.online).length;

        document.getElementById('online-count').textContent = `${online} online`;

        list.innerHTML = users.map(user => `
            <div class="user-item" data-id="${user.id}">
                <div class="user-item-avatar ${user.isTeacher ? 'teacher' : 'student'}">
                    ${user.initials}
                    ${user.isTeacher ? '<span class="teacher-star">⭐</span>' : ''}
                </div>
                <div class="user-item-info">
                    <div class="user-item-name">${user.name}</div>
                    <div class="user-item-role">${user.isTeacher ? 'Faculty' : 'Student'} • ${user.department}</div>
                </div>
            </div>
        `).join('');

        // Bind click events
        list.querySelectorAll('.user-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = parseInt(item.dataset.id);
                const user = this.network.users.find(u => u.id === id);
                if (user) {
                    this.network.selectedUser = user;
                    this.showProfileModal(user);
                }
            });
        });
    }

    animate(timestamp) {
        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        this.network.updatePhysics(Math.min(deltaTime, 0.1));
        this.render();

        this.animationId = requestAnimationFrame((t) => this.animate(t));
    }

    render() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Clear
        ctx.clearRect(0, 0, w, h);

        // Get theme colors
        const style = getComputedStyle(document.documentElement);
        const strandColor = style.getPropertyValue('--strand-color').trim();
        const strandHover = style.getPropertyValue('--strand-hover').trim();
        const studentColor = style.getPropertyValue('--student-color').trim();
        const teacherColor = style.getPropertyValue('--teacher-badge').trim();

        // Draw connections
        const connections = this.network.getVisibleConnections();
        connections.forEach(conn => {
            const isHovered = conn.source.hovered || conn.target.hovered;

            ctx.beginPath();
            ctx.moveTo(conn.source.x, conn.source.y);
            ctx.lineTo(conn.target.x, conn.target.y);
            ctx.strokeStyle = isHovered ? strandHover : strandColor;
            ctx.lineWidth = isHovered ? 2 : 1;
            ctx.stroke();

            // Animated pulse on hover
            if (isHovered) {
                const pulse = Math.sin(Date.now() / 200) * 0.5 + 0.5;
                const midX = (conn.source.x + conn.target.x) / 2;
                const midY = (conn.source.y + conn.target.y) / 2;

                ctx.beginPath();
                ctx.arc(midX, midY, 4 + pulse * 3, 0, Math.PI * 2);
                ctx.fillStyle = strandHover;
                ctx.fill();
            }
        });

        // Draw nodes
        this.network.visibleUsers.forEach(user => {
            const pulse = Math.sin(user.pulsePhase) * 0.1 + 1;
            const radius = user.radius * (user.hovered ? 1.2 : pulse);

            // Glow effect
            if (user.hovered || user.isTeacher) {
                const gradient = ctx.createRadialGradient(user.x, user.y, radius * 0.5, user.x, user.y, radius * 2);
                gradient.addColorStop(0, user.isTeacher ? 'rgba(251, 191, 36, 0.3)' : 'rgba(0, 212, 255, 0.3)');
                gradient.addColorStop(1, 'transparent');
                ctx.beginPath();
                ctx.arc(user.x, user.y, radius * 2, 0, Math.PI * 2);
                ctx.fillStyle = gradient;
                ctx.fill();
            }

            // Node circle
            const nodeGradient = ctx.createLinearGradient(user.x - radius, user.y - radius, user.x + radius, user.y + radius);
            if (user.isTeacher) {
                nodeGradient.addColorStop(0, '#fbbf24');
                nodeGradient.addColorStop(1, '#f59e0b');
            } else {
                nodeGradient.addColorStop(0, studentColor);
                nodeGradient.addColorStop(1, '#0891b2');
            }

            ctx.beginPath();
            ctx.arc(user.x, user.y, radius, 0, Math.PI * 2);
            ctx.fillStyle = nodeGradient;
            ctx.fill();

            // Border on hover
            if (user.hovered) {
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            // Initials
            ctx.fillStyle = '#fff';
            ctx.font = `600 ${radius * 0.7}px Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(user.initials, user.x, user.y);

            // Teacher star
            if (user.isTeacher) {
                ctx.font = `${radius * 0.5}px sans-serif`;
                ctx.fillText('⭐', user.x + radius * 0.8, user.y - radius * 0.8);
            }
        });
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new IncogSpider();
});
