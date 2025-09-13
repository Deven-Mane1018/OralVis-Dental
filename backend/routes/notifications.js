const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');

// Mock notifications data
const mockNotifications = [
  {
    id: 1,
    title: 'Report Ready',
    message: 'Your dental analysis report is ready for download',
    type: 'success',
    read: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
  },
  {
    id: 2,
    title: 'Analysis Complete',
    message: 'AI analysis has been completed for your recent submission',
    type: 'info',
    read: false,
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000) // 5 hours ago
  },
  {
    id: 3,
    title: 'Upload Successful',
    message: 'Your dental images have been uploaded successfully',
    type: 'success',
    read: true,
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000) // 1 day ago
  },
  {
    id: 4,
    title: 'Reminder',
    message: 'Don\'t forget to schedule your next dental checkup',
    type: 'warning',
    read: false,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
  }
];

// Get user notifications
router.get('/', auth, async (req, res) => {
  try {
    // In a real implementation, you would fetch from database
    const notifications = mockNotifications.map(notification => ({
      ...notification,
      userId: req.user.id
    }));
    
    res.json({
      success: true,
      notifications,
      unreadCount: notifications.filter(n => !n.read).length
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error fetching notifications' 
    });
  }
});

// Mark notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id);
    const notification = mockNotifications.find(n => n.id === notificationId);
    
    if (!notification) {
      return res.status(404).json({ 
        success: false,
        message: 'Notification not found' 
      });
    }
    
    notification.read = true;
    
    res.json({
      success: true,
      message: 'Notification marked as read',
      notification
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error' 
    });
  }
});

// Mark all notifications as read
router.put('/read-all', auth, async (req, res) => {
  try {
    mockNotifications.forEach(notification => {
      notification.read = true;
    });
    
    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error' 
    });
  }
});

// Delete notification
router.delete('/:id', auth, async (req, res) => {
  try {
    const notificationId = parseInt(req.params.id);
    const index = mockNotifications.findIndex(n => n.id === notificationId);
    
    if (index === -1) {
      return res.status(404).json({ 
        success: false,
        message: 'Notification not found' 
      });
    }
    
    mockNotifications.splice(index, 1);
    
    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error' 
    });
  }
});

module.exports = router;