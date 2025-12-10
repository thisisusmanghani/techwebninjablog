const express = require('express');
const multer = require('multer');
const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve static files from blog-admin directory
app.use(express.static(__dirname));

// Path to your React project (sibling directory)
const PROJECT_PATH = path.join(__dirname, '../techwebninja');
const BLOG_IMAGES_PATH = path.join(PROJECT_PATH, 'public', 'blog');
const BLOG_JSON_PATH = path.join(PROJECT_PATH, 'public', 'blog-posts.json');

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        try {
            await fs.mkdir(BLOG_IMAGES_PATH, { recursive: true });
            cb(null, BLOG_IMAGES_PATH);
        } catch (error) {
            cb(error);
        }
    },
    filename: (req, file, cb) => {
        // Generate URL-friendly filename
        const fileName = file.originalname.toLowerCase().replace(/[^a-z0-9.]/g, '-');
        cb(null, fileName);
    }
});

const upload = multer({ 
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'));
        }
    }
});

// Upload image endpoint
app.post('/api/upload-image', upload.single('image'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No image file provided' });
        }
        
        const imagePath = `/blog/${req.file.filename}`;
        res.json({ 
            success: true, 
            imagePath,
            fileName: req.file.filename 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Save blog post and auto-commit to GitHub
app.post('/api/save-post', async (req, res) => {
    try {
        const { post, commitMessage } = req.body;

        if (!post) {
            return res.status(400).json({ error: 'Post data is required' });
        }

        // Read existing posts
        let existingPosts = [];
        try {
            const data = await fs.readFile(BLOG_JSON_PATH, 'utf-8');
            existingPosts = JSON.parse(data);
        } catch (error) {
            console.log('No existing posts file, creating new one');
        }

        // Add new post at the beginning
        existingPosts.unshift(post);

        // Save updated posts
        await fs.writeFile(
            BLOG_JSON_PATH, 
            JSON.stringify(existingPosts, null, 2),
            'utf-8'
        );

        // Auto-commit and push to GitHub
        try {
            const gitCommitMessage = commitMessage || `Add blog post: ${post.title}`;
            
            // Change to project directory and run git commands
            process.chdir(PROJECT_PATH);
            
            // Check if git repo exists
            try {
                execSync('git rev-parse --git-dir', { stdio: 'ignore' });
            } catch (error) {
                return res.json({ 
                    success: true, 
                    message: 'Post saved successfully! ⚠️ Not a git repository. Please initialize git and connect to GitHub.',
                    autoDeployed: false
                });
            }

            // Git add, commit, and push
            execSync('git add public/blog-posts.json public/blog/', { stdio: 'inherit' });
            execSync(`git commit -m "${gitCommitMessage}"`, { stdio: 'inherit' });
            execSync('git push origin main', { stdio: 'inherit' });

            res.json({ 
                success: true, 
                message: '✅ Blog post saved and pushed to GitHub! Vercel will auto-deploy in seconds.',
                autoDeployed: true
            });
        } catch (gitError) {
            // If git fails, still return success for file save
            res.json({ 
                success: true, 
                message: '✅ Post saved locally! ⚠️ Git push failed: ' + gitError.message + '. Please push manually.',
                autoDeployed: false
            });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all posts
app.get('/api/posts', async (req, res) => {
    try {
        const data = await fs.readFile(BLOG_JSON_PATH, 'utf-8');
        const posts = JSON.parse(data);
        res.json({ success: true, posts });
    } catch (error) {
        res.json({ success: true, posts: [] });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Blog Admin API is running' });
});

// Smart port selection - tries PORT, then finds next available
const startServer = (port) => {
    const server = app.listen(port, () => {
        console.log(`🚀 Blog Admin API running on http://localhost:${port}`);
        console.log(`📝 Admin Panel: http://localhost:${port}/index.html`);
        console.log(`📁 Project path: ${PROJECT_PATH}`);
        console.log(`🖼️  Images will be saved to: ${BLOG_IMAGES_PATH}`);
        console.log(`📝 Posts will be saved to: ${BLOG_JSON_PATH}`);
    }).on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.log(`⚠️  Port ${port} is busy, trying ${port + 1}...`);
            startServer(port + 1);
        } else {
            console.error('❌ Server error:', err);
        }
    });
};

startServer(PORT);
