import api from './api.js';

class Notifications {
    constructor() {
        this.notifications = [];
        this.unreadCount = 0;
    }

    async load() {
        try {
            this.notifications = await api.get('/notifications');
            this.unreadCount = await this.getUnreadCount();
            return this.notifications;
        } catch (error) {
            console.error('Failed to load notifications:', error);
            return [];
        }
    }

    async getUnreadCount() {
        try {
            const result = await api.get('/notifications/unread-count');
            return result.count;
        } catch (error) {
            return 0;
        }
    }

    async markAsRead(id) {
        try {
            await api.put(`/notifications/${id}/read`);
            const notification = this.notifications.find(n => n.id === id);
            if (notification) {
                notification.is_read = 1;
            }
            this.unreadCount = await this.getUnreadCount();
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    }

    render(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const unread = this.notifications.filter(n => !n.is_read);
        
        if (unread.length === 0) {
            container.innerHTML = '<p style="padding: 10px; text-align: center; color: #666;">No new notifications</p>';
            return;
        }

        container.innerHTML = unread.slice(0, 10).map(notif => `
            <div class="notification-item" style="padding: 10px; border-bottom: 1px solid #eee; cursor: pointer;" onclick="notifications.markAsRead(${notif.id})">
                <div style="font-weight: 600; margin-bottom: 5px;">${notif.material_name || 'System'}</div>
                <div style="font-size: 14px; color: #666;">${notif.message}</div>
                <div style="font-size: 12px; color: #999; margin-top: 5px;">${new Date(notif.created_at).toLocaleString()}</div>
            </div>
        `).join('');

        if (unread.length > 10) {
            container.innerHTML += `<div style="padding: 10px; text-align: center;"><a href="/reports/reports.html">View all notifications</a></div>`;
        }
    }

    updateBadge(badgeId) {
        const badge = document.getElementById(badgeId);
        if (badge) {
            if (this.unreadCount > 0) {
                badge.textContent = this.unreadCount;
                badge.style.display = 'inline-block';
            } else {
                badge.style.display = 'none';
            }
        }
    }
}

const notifications = new Notifications();

// Auto-refresh notifications every 30 seconds
setInterval(async () => {
    await notifications.load();
    notifications.updateBadge('notificationBadge');
}, 30000);

export default notifications;

