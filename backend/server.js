const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Admin credentials (YOU CAN CHANGE THESE!)
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'nishetha';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'nish123#';

// Store active sessions (in production, use Redis or database)
const activeSessions = new Map();

// MongoDB configuration
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/';
const DATABASE_NAME = process.env.DATABASE_NAME || 'portfolio_db';
const COLLECTION_NAME = 'contact_messages';

let db;
let collection;

// Connect to MongoDB
async function connectDB() {
    try {
        const client = new MongoClient(MONGODB_URI);
        await client.connect();
        db = client.db(DATABASE_NAME);
        collection = db.collection(COLLECTION_NAME);
        console.log(`✅ Connected to MongoDB: ${DATABASE_NAME}`);
    } catch (error) {
        console.error('❌ Error connecting to MongoDB:', error);
        collection = null;
    }
}

// Initialize DB connection
connectDB();

// Function to export messages to JSON file
async function exportMessagesToFile() {
    try {
        if (!collection) return;
        
        const messages = await collection
            .find()
            .sort({ created_at: -1 })
            .toArray();
        
        const formattedMessages = messages.map(msg => ({
            ...msg,
            _id: msg._id.toString(),
            created_at: msg.created_at ? msg.created_at.toISOString() : null
        }));
        
        const exportData = {
            success: true,
            count: formattedMessages.length,
            messages: formattedMessages,
            last_updated: new Date().toISOString()
        };
        
        // Path to frontend folder
        const exportPath = path.join(__dirname, '../frontend/messages-export.json');
        
        fs.writeFileSync(exportPath, JSON.stringify(exportData, null, 4));
        console.log(`📄 Exported ${formattedMessages.length} messages to messages-export.json`);
    } catch (error) {
        console.error('❌ Error exporting messages:', error);
    }
}

// Helper function to generate auth token
function generateToken() {
    return crypto.randomBytes(32).toString('hex');
}

// Middleware to check authentication
function requireAuth(req, res, next) {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token || !activeSessions.has(token)) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    next();
}

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Admin login endpoint
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }
    
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        const token = generateToken();
        activeSessions.set(token, {
            username,
            loginTime: new Date()
        });
        
        console.log(`🔐 Admin logged in: ${username}`);
        
        res.json({
            success: true,
            token,
            message: 'Login successful'
        });
    } else {
        console.log(`❌ Failed login attempt: ${username}`);
        res.status(401).json({ error: 'Invalid username or password' });
    }
});

// Admin logout endpoint
app.post('/api/admin/logout', requireAuth, (req, res) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    activeSessions.delete(token);
    
    res.json({ success: true, message: 'Logged out successfully' });
});

// Contact form submission endpoint
app.post('/api/contact', async (req, res) => {
    try {
        const { name, email, message } = req.body;

        // Validate required fields
        if (!name || !email || !message) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Trim values
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const trimmedMessage = message.trim();

        // Validation
        if (!trimmedName) {
            return res.status(400).json({ error: 'Name is required' });
        }
        if (!trimmedEmail) {
            return res.status(400).json({ error: 'Email is required' });
        }
        if (!trimmedMessage) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Basic email validation
        if (!trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        // Check for gibberish (no minimum word count enforced)
        const gibberishPattern = /^[^a-zA-Z0-9\s]*$/;
        if (gibberishPattern.test(trimmedName) || gibberishPattern.test(trimmedMessage)) {
            return res.status(400).json({ 
                error: 'Please enter a valid message. Gibberish is not allowed.' 
            });
        }

        // Check MongoDB connection
        if (!collection) {
            return res.status(500).json({ error: 'Database connection unavailable' });
        }

        // Create new contact message document
        const messageDoc = {
            name: trimmedName,
            email: trimmedEmail,
            message: trimmedMessage,
            created_at: new Date()
        };

        // Insert into MongoDB
        const result = await collection.insertOne(messageDoc);

        console.log(`📧 New message from: ${trimmedName} (${trimmedEmail})`);

        // Auto-export to JSON file
        await exportMessagesToFile();

        res.status(201).json({
            success: true,
            message: 'Thank you for your message! I\'ll get back to you soon.',
            id: result.insertedId.toString()
        });

    } catch (error) {
        console.error('❌ Error saving message:', error);
        res.status(500).json({ 
            error: 'An error occurred while processing your message' 
        });
    }
});

// Get all messages endpoint (protected)
app.get('/api/messages', requireAuth, async (req, res) => {
    try {
        // Check MongoDB connection
        if (!collection) {
            return res.status(500).json({ error: 'Database connection unavailable' });
        }

        // Get all messages, sorted by newest first
        const messages = await collection
            .find()
            .sort({ created_at: -1 })
            .toArray();

        // Convert ObjectId to string for JSON serialization
        const formattedMessages = messages.map(msg => ({
            ...msg,
            _id: msg._id.toString(),
            created_at: msg.created_at ? msg.created_at.toISOString() : null
        }));

        res.json({
            success: true,
            count: formattedMessages.length,
            messages: formattedMessages
        });

    } catch (error) {
        console.error('❌ Error retrieving messages:', error);
        res.status(500).json({ 
            error: 'An error occurred while retrieving messages' 
        });
    }
});

// Manual export endpoint (protected)
app.post('/api/messages/export', requireAuth, async (req, res) => {
    try {
        // Check MongoDB connection
        if (!collection) {
            return res.status(500).json({ error: 'Database connection unavailable' });
        }

        // Trigger export
        await exportMessagesToFile();

        // Get message count
        const count = await collection.countDocuments();

        res.json({
            success: true,
            message: 'Messages exported successfully',
            count: count,
            exportPath: '../frontend/messages-export.json'
        });

    } catch (error) {
        console.error('❌ Error exporting messages:', error);
        res.status(500).json({ 
            error: 'An error occurred while exporting messages' 
        });
    }
});

// Delete message endpoint (protected)
app.delete('/api/messages/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;

        // Check MongoDB connection
        if (!collection) {
            return res.status(500).json({ error: 'Database connection unavailable' });
        }

        // Import ObjectId
        const { ObjectId } = require('mongodb');

        // Delete the message
        const result = await collection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
            return res.status(404).json({ error: 'Message not found' });
        }

        console.log(`🗑️  Deleted message: ${id}`);

        // Auto-export after deletion
        await exportMessagesToFile();

        res.json({
            success: true,
            message: 'Message deleted successfully',
            id: id
        });

    } catch (error) {
        console.error('❌ Error deleting message:', error);
        res.status(500).json({ 
            error: 'An error occurred while deleting the message' 
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Admin dashboard: http://localhost:8000/admin.html`);
    console.log(`⏹  Press Ctrl+C to quit\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down server...');
    process.exit(0);
});

