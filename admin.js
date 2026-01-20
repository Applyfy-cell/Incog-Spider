/**
 * Admin Panel JavaScript
 */

class AdminPanel {
    constructor() {
        this.users = [];
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.loadUsers();
        this.bindEvents();
        this.render();
    }

    loadUsers() {
        this.users = JSON.parse(localStorage.getItem('incogUsers') || '[]');
    }

    saveUsers() {
        localStorage.setItem('incogUsers', JSON.stringify(this.users));
    }

    bindEvents() {
        // Theme toggle
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            const savedTheme = localStorage.getItem('theme') || 'dark';
            document.documentElement.setAttribute('data-theme', savedTheme);

            themeToggle.addEventListener('click', () => {
                const current = document.documentElement.getAttribute('data-theme');
                const next = current === 'dark' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', next);
                localStorage.setItem('theme', next);
            });
        }

        // Filter tabs
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this.currentFilter = tab.dataset.filter;
                this.renderUsersTable();
            });
        });
    }

    render() {
        this.updateStats();
        this.renderPendingApplications();
        this.renderUsersTable();
    }

    updateStats() {
        const total = this.users.length;
        const students = this.users.filter(u => u.role === 'student').length;
        const teachers = this.users.filter(u => u.role === 'teacher' && u.status === 'approved').length;
        const pending = this.users.filter(u => u.status === 'pending').length;

        document.getElementById('total-users').textContent = total;
        document.getElementById('total-students').textContent = students;
        document.getElementById('total-teachers').textContent = teachers;
        document.getElementById('pending-count').textContent = pending;
    }

    renderPendingApplications() {
        const pending = this.users.filter(u => u.status === 'pending');
        const list = document.getElementById('pending-list');
        const emptyState = document.getElementById('no-pending');

        if (pending.length === 0) {
            list.classList.add('hidden');
            emptyState.classList.remove('hidden');
            return;
        }

        list.classList.remove('hidden');
        emptyState.classList.add('hidden');

        list.innerHTML = pending.map(user => `
            <div class="application-card" data-id="${user.id}">
                <div class="applicant-info">
                    <div class="applicant-avatar">
                        ${this.getInitials(user.username)}
                    </div>
                    <div class="applicant-details">
                        <span class="applicant-name">${user.username} ⭐</span>
                        <span class="applicant-email">${user.email}</span>
                        <span class="applicant-date">Applied ${this.formatDate(user.createdAt)}</span>
                    </div>
                </div>
                <div class="application-actions">
                    <button class="btn-approve" onclick="admin.approveUser(${user.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        Approve
                    </button>
                    <button class="btn-reject" onclick="admin.rejectUser(${user.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                        Reject
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderUsersTable() {
        let filtered = this.users;

        if (this.currentFilter !== 'all') {
            filtered = this.users.filter(u => u.role === this.currentFilter);
        }

        const tbody = document.getElementById('users-table-body');
        const emptyState = document.getElementById('no-users');

        if (filtered.length === 0) {
            tbody.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }

        emptyState.classList.add('hidden');

        tbody.innerHTML = filtered.map(user => `
            <tr data-id="${user.id}">
                <td>
                    <div class="user-cell">
                        <div class="user-cell-avatar ${user.role}">
                            ${this.getInitials(user.username)}
                        </div>
                        <span class="user-cell-name">${user.username}</span>
                    </div>
                </td>
                <td>${user.email}</td>
                <td>
                    <span class="role-badge ${user.role}">
                        ${user.role === 'teacher' ? '⭐ ' : ''}${this.capitalize(user.role)}
                    </span>
                </td>
                <td>
                    <span class="status-badge ${user.status}">
                        ${this.capitalize(user.status)}
                    </span>
                </td>
                <td>
                    <button class="btn-delete" onclick="admin.deleteUser(${user.id})" title="Delete user">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    approveUser(id) {
        const user = this.users.find(u => u.id === id);
        if (user) {
            user.status = 'approved';
            this.saveUsers();
            this.render();
            this.showToast(`${user.username} has been approved as a teacher!`);
        }
    }

    rejectUser(id) {
        const user = this.users.find(u => u.id === id);
        if (user) {
            user.status = 'rejected';
            this.saveUsers();
            this.render();
            this.showToast(`${user.username}'s application has been rejected.`, 'error');
        }
    }

    deleteUser(id) {
        if (confirm('Are you sure you want to delete this user?')) {
            this.users = this.users.filter(u => u.id !== id);
            this.saveUsers();
            this.render();
            this.showToast('User deleted.');
        }
    }

    // Utilities
    getInitials(name) {
        if (!name) return '?';
        const words = name.match(/[A-Z][a-z]*/g) || [name.charAt(0).toUpperCase()];
        return words.slice(0, 2).map(w => w.charAt(0)).join('');
    }

    capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now - date;

        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 60) return `${minutes} minutes ago`;
        if (hours < 24) return `${hours} hours ago`;
        if (days < 7) return `${days} days ago`;

        return date.toLocaleDateString();
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toast-message');
        const toastIcon = toast.querySelector('svg');

        toastMessage.textContent = message;

        if (type === 'error') {
            toast.style.borderColor = 'var(--error)';
            toastIcon.style.color = 'var(--error)';
        } else {
            toast.style.borderColor = 'var(--success)';
            toastIcon.style.color = 'var(--success)';
        }

        toast.classList.add('active');

        setTimeout(() => {
            toast.classList.remove('active');
        }, 3000);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    window.admin = new AdminPanel();
});
