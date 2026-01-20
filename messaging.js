/**
 * Messaging Module - Handles chat functionality
 */

class MessagingManager {
    constructor() {
        this.conversations = new Map();
        this.currentChat = null;
        this.isAnonymous = true;
    }

    openChat(user) {
        this.currentChat = user;
        if (!this.conversations.has(user.id)) {
            this.conversations.set(user.id, []);
        }
        return this.conversations.get(user.id);
    }

    closeChat() {
        this.currentChat = null;
    }

    sendMessage(text) {
        if (!this.currentChat || !text.trim()) return null;

        const message = {
            id: Date.now(),
            text: text.trim(),
            sent: true,
            timestamp: new Date(),
            anonymous: this.isAnonymous,
            encrypted: true
        };

        this.conversations.get(this.currentChat.id).push(message);

        // Simulate reply after delay
        setTimeout(() => this.simulateReply(), 1500 + Math.random() * 2000);

        return message;
    }

    simulateReply() {
        if (!this.currentChat) return;

        const replies = [
            "Thanks for reaching out! 😊",
            "I'll get back to you soon.",
            "That's an interesting question!",
            "Let me think about that...",
            "Sure, I can help with that.",
            "Great to hear from you!",
            "I appreciate your message.",
            "Can you tell me more?",
            "I understand your concern.",
            "Let's discuss this further."
        ];

        const message = {
            id: Date.now(),
            text: replies[Math.floor(Math.random() * replies.length)],
            sent: false,
            timestamp: new Date(),
            encrypted: true
        };

        const messages = this.conversations.get(this.currentChat.id);
        if (messages) {
            messages.push(message);
            window.dispatchEvent(new CustomEvent('newMessage', { detail: message }));
        }
    }

    setAnonymous(value) {
        this.isAnonymous = value;
    }

    getMessages(userId) {
        return this.conversations.get(userId) || [];
    }

    formatTime(date) {
        return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }
}

window.MessagingManager = MessagingManager;
