const express = require('express');
const cors = require('cors');

const app = express();

// Enable CORS
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Blog Admin API is running' });
});

// Note: File operations are disabled in serverless environment
app.post('/api/save-post', async (req, res) => {
    res.status(501).json({ 
        error: 'File operations not supported in serverless environment. Please use GitHub API or webhook integration.' 
    });
});

app.post('/api/upload-image', (req, res) => {
    res.status(501).json({ 
        error: 'File uploads not supported in serverless environment. Please use cloud storage like Cloudinary or S3.' 
    });
});

app.get('/api/posts', async (req, res) => {
    res.json({ success: true, posts: [] });
});

module.exports = app;
