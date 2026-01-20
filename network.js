/**
 * Network Module - Manages user data and network connections
 */

const adjectives = ['Swift', 'Silent', 'Mystic', 'Cosmic', 'Shadow', 'Midnight', 
    'Azure', 'Golden', 'Silver', 'Phantom', 'Stellar', 'Lunar', 'Thunder', 'Frost'];
const nouns = ['Phoenix', 'Dragon', 'Wolf', 'Raven', 'Falcon', 'Tiger', 'Panther',
    'Hawk', 'Lion', 'Fox', 'Bear', 'Owl', 'Eagle', 'Viper'];
const departments = ['Computer Science', 'Mathematics', 'Physics', 'Chemistry', 
    'Biology', 'English', 'Psychology', 'Economics'];

function generateAnonymousName() {
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    return `${adj}${noun}`;
}

function getInitials(name) {
    const words = name.match(/[A-Z][a-z]*/g) || [name.charAt(0)];
    return words.slice(0, 2).map(w => w.charAt(0)).join('');
}

class User {
    constructor(id, isTeacher = false) {
        this.id = id;
        this.name = generateAnonymousName();
        this.initials = getInitials(this.name);
        this.isTeacher = isTeacher;
        this.department = departments[Math.floor(Math.random() * departments.length)];
        this.connections = [];
        this.messageCount = Math.floor(Math.random() * 50);
        this.online = Math.random() > 0.3;
        this.x = 0; this.y = 0; this.targetX = 0; this.targetY = 0;
        this.vx = 0; this.vy = 0;
        this.radius = isTeacher ? 28 : 22;
        this.visible = true; this.hovered = false;
        this.pulsePhase = Math.random() * Math.PI * 2;
    }
}

class NetworkManager {
    constructor() {
        this.users = []; this.connections = [];
        this.hoveredUser = null; this.selectedUser = null;
        this.visibleUsers = []; this.hiddenUsers = [];
    }

    initialize(initialCount = 12, hiddenCount = 8) {
        this.users = []; this.connections = [];
        const teacherCount = Math.floor(initialCount * 0.25);
        
        for (let i = 0; i < initialCount; i++) {
            const user = new User(i, i < teacherCount);
            user.visible = true;
            this.users.push(user); this.visibleUsers.push(user);
        }
        
        for (let i = 0; i < hiddenCount; i++) {
            const user = new User(initialCount + i, Math.random() < 0.2);
            user.visible = false;
            this.users.push(user); this.hiddenUsers.push(user);
        }
        this.generateConnections();
        return this.users;
    }

    generateConnections() {
        this.connections = [];
        this.visibleUsers.forEach(user => {
            const count = 2 + Math.floor(Math.random() * 3);
            const potential = this.visibleUsers.filter(u => 
                u.id !== user.id && !user.connections.includes(u.id));
            const selected = potential.sort(() => Math.random() - 0.5).slice(0, count);
            
            selected.forEach(target => {
                if (!user.connections.includes(target.id)) {
                    user.connections.push(target.id);
                    target.connections.push(user.id);
                    this.connections.push({ source: user, target, strength: 0.3 + Math.random() * 0.4, visible: true });
                }
            });
        });
        
        this.hiddenUsers.forEach(user => {
            const count = 1 + Math.floor(Math.random() * 2);
            const selected = this.visibleUsers.sort(() => Math.random() - 0.5).slice(0, count);
            selected.forEach(target => {
                user.connections.push(target.id); target.connections.push(user.id);
                this.connections.push({ source: user, target, strength: 0.2 + Math.random() * 0.3, visible: false });
            });
        });
    }

    positionUsers(width, height) {
        const centerX = width / 2, centerY = height / 2;
        const maxRadius = Math.min(width, height) * 0.38;
        const rings = 3, usersPerRing = Math.ceil(this.visibleUsers.length / rings);
        
        this.visibleUsers.forEach((user, index) => {
            const ring = Math.floor(index / usersPerRing);
            const posInRing = index % usersPerRing;
            const totalInRing = Math.min(usersPerRing, this.visibleUsers.length - ring * usersPerRing);
            const ringRadius = maxRadius * (0.3 + (ring * 0.35));
            const angle = (posInRing / totalInRing) * Math.PI * 2 + (ring * 0.3);
            user.targetX = centerX + Math.cos(angle) * ringRadius;
            user.targetY = centerY + Math.sin(angle) * ringRadius;
            user.x = user.targetX + (Math.random() - 0.5) * 20;
            user.y = user.targetY + (Math.random() - 0.5) * 20;
        });
        
        this.hiddenUsers.forEach((user, index) => {
            const angle = (index / this.hiddenUsers.length) * Math.PI * 2;
            const radius = maxRadius * (1.1 + Math.random() * 0.2);
            user.targetX = centerX + Math.cos(angle) * radius;
            user.targetY = centerY + Math.sin(angle) * radius;
            user.x = user.targetX; user.y = user.targetY;
        });
    }

    updatePhysics(deltaTime) {
        this.users.forEach(user => {
            if (!user.visible) return;
            const dx = user.targetX - user.x, dy = user.targetY - user.y;
            user.vx += dx * 0.02; user.vy += dy * 0.02;
            
            this.visibleUsers.forEach(other => {
                if (other.id === user.id) return;
                const diffX = user.x - other.x, diffY = user.y - other.y;
                const dist = Math.sqrt(diffX * diffX + diffY * diffY) || 1;
                if (dist < user.radius + other.radius + 20) {
                    const force = 1000 / (dist * dist);
                    user.vx += (diffX / dist) * force * deltaTime;
                    user.vy += (diffY / dist) * force * deltaTime;
                }
            });
            
            user.vx *= 0.95; user.vy *= 0.95;
            user.x += user.vx; user.y += user.vy;
            user.pulsePhase += deltaTime * 2;
        });
    }

    getUserAtPosition(x, y) {
        for (let i = this.visibleUsers.length - 1; i >= 0; i--) {
            const user = this.visibleUsers[i];
            const dist = Math.sqrt((x - user.x) ** 2 + (y - user.y) ** 2);
            if (dist <= user.radius + 5) return user;
        }
        return null;
    }

    revealConnectedHidden(user) {
        const revealed = [];
        this.hiddenUsers.forEach(hidden => {
            if (hidden.connections.includes(user.id) && !hidden.visible) {
                hidden.visible = true;
                this.visibleUsers.push(hidden);
                revealed.push(hidden);
                this.connections.forEach(conn => {
                    if ((conn.source.id === hidden.id || conn.target.id === hidden.id) &&
                        (conn.source.id === user.id || conn.target.id === user.id)) conn.visible = true;
                });
            }
        });
        this.hiddenUsers = this.hiddenUsers.filter(u => !u.visible);
        return revealed;
    }

    searchUsers(query) {
        if (!query) return this.users.filter(u => u.visible);
        return this.users.filter(u => u.visible && u.name.toLowerCase().includes(query.toLowerCase()));
    }

    getVisibleConnections() { return this.connections.filter(c => c.visible); }
    getConnectionsForUser(user) { 
        return this.connections.filter(c => c.source.id === user.id || c.target.id === user.id); 
    }
}

window.NetworkManager = NetworkManager;
window.User = User;
