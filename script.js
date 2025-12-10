// Configuration
const API_URL = 'http://localhost:3001/api';
let existingPosts = [];
let uploadedImagePath = null; // Store uploaded image path

// Handle image upload - Auto-upload to server
document.addEventListener('DOMContentLoaded', function() {
    const imageUploadInput = document.getElementById('imageUpload');
    
    imageUploadInput.addEventListener('change', async function(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Please select an image file');
            return;
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('Image size should be less than 5MB');
            return;
        }

        // Show preview immediately
        const reader = new FileReader();
        reader.onload = function(event) {
            const previewImg = document.getElementById('previewImg');
            const previewContainer = document.getElementById('imagePreview');
            previewImg.src = event.target.result;
            previewContainer.style.display = 'block';
        };
        reader.readAsDataURL(file);

        // Upload to server
        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await fetch(`${API_URL}/upload-image`, {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                uploadedImagePath = result.imagePath;
                document.getElementById('image').value = result.imagePath;
                console.log('✅ Image uploaded to server:', result.imagePath);
            } else {
                alert('❌ Image upload failed: ' + result.error);
            }
        } catch (error) {
            alert('❌ Server connection failed. Make sure the admin server is running:\nRun: npm start');
            console.error('Upload error:', error);
        }
    });
});

// Load existing posts from server
async function loadExistingPosts() {
    try {
        const response = await fetch(`${API_URL}/posts`);
        const result = await response.json();
        if (result.success) {
            existingPosts = result.posts;
        }
    } catch (error) {
        console.log('Server not connected, starting fresh');
        existingPosts = [];
    }
}

// Tab switching
function showTab(tabName, event) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    if (event && event.target) {
        event.target.classList.add('active');
    }

    // Load posts if switching to list tab
    if (tabName === 'list') {
        loadPostsList();
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', loadExistingPosts);

// Auto-generate slug from title
document.getElementById('title').addEventListener('input', function() {
    const title = this.value;
    const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    document.getElementById('slug').value = slug;
});

// Insert formatting in content textarea
function insertFormat(before, after) {
    const textarea = document.getElementById('content');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);
    
    const newText = text.substring(0, start) + before + selectedText + after + text.substring(end);
    textarea.value = newText;
    
    // Set cursor position
    const newPosition = start + before.length + selectedText.length;
    textarea.setSelectionRange(newPosition, newPosition);
    textarea.focus();
}

// Preview post
function previewPost() {
    const title = document.getElementById('title').value;
    const content = document.getElementById('content').value;
    const category = document.getElementById('category').value;
    const author = document.getElementById('author').value;
    const readTime = document.getElementById('readTime').value;

    if (!title || !content) {
        alert('Please fill in at least the title and content to preview');
        return;
    }

    const previewHTML = formatContent(content);
    
    const previewContent = `
        <div style="margin-bottom: 20px;">
            <span style="background: #ef4444; color: white; padding: 6px 12px; border-radius: 20px; font-size: 0.875rem;">${category || 'Category'}</span>
        </div>
        <h1 style="font-size: 2.5rem; margin-bottom: 20px;">${title}</h1>
        <div style="display: flex; gap: 20px; color: #9ca3af; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 1px solid #333;">
            <span>👤 ${author || 'Author'}</span>
            <span>⏱️ ${readTime || 'X min read'}</span>
        </div>
        ${previewHTML}
    `;

    document.getElementById('preview-content').innerHTML = previewContent;
    document.getElementById('preview-modal').classList.add('active');
}

function closePreview() {
    document.getElementById('preview-modal').classList.remove('active');
}

// Format content for preview
function formatContent(content) {
    const lines = content.split('\n');
    let html = '';
    let inList = false;

    lines.forEach(line => {
        const trimmedLine = line.trim();
        
        if (!trimmedLine) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += '<br>';
            return;
        }

        // Headings
        if (trimmedLine.startsWith('# ')) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += `<h1 style="font-size: 2.5rem; margin-top: 40px; margin-bottom: 20px;">${trimmedLine.substring(2)}</h1>`;
        } else if (trimmedLine.startsWith('## ')) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += `<h2 style="font-size: 2rem; margin-top: 30px; margin-bottom: 15px;">${trimmedLine.substring(3)}</h2>`;
        } else if (trimmedLine.startsWith('### ')) {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            html += `<h3 style="font-size: 1.5rem; margin-top: 25px; margin-bottom: 12px;">${trimmedLine.substring(4)}</h3>`;
        }
        // List items
        else if (trimmedLine.startsWith('- ')) {
            if (!inList) {
                html += '<ul style="margin: 15px 0; padding-left: 30px;">';
                inList = true;
            }
            html += `<li style="margin-bottom: 10px; color: #9ca3af;">${trimmedLine.substring(2)}</li>`;
        }
        // Regular paragraphs
        else {
            if (inList) {
                html += '</ul>';
                inList = false;
            }
            // Handle bold and italic
            let formattedLine = trimmedLine
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" style="color: #ef4444;">$1</a>');
            
            html += `<p style="margin-bottom: 15px; color: #9ca3af; line-height: 1.8;">${formattedLine}</p>`;
        }
    });

    if (inList) {
        html += '</ul>';
    }

    return html;
}

// Generate blog post and auto-save to GitHub
document.getElementById('blog-form').addEventListener('submit', async function(e) {
    e.preventDefault();

    // Validate image upload
    const imageInput = document.getElementById('image').value;
    if (!imageInput || imageInput === '/blog/default.jpg') {
        alert('⚠️ Please upload a featured image first!');
        return;
    }

    const postData = {
        id: Date.now(), // Generate unique ID
        slug: document.getElementById('slug').value,
        title: document.getElementById('title').value,
        excerpt: document.getElementById('excerpt').value,
        content: document.getElementById('content').value,
        category: document.getElementById('category').value,
        author: document.getElementById('author').value,
        date: new Date().toISOString().split('T')[0],
        readTime: document.getElementById('readTime').value,
        image: document.getElementById('image').value,
        tags: document.getElementById('tags').value.split(',').map(t => t.trim()).filter(t => t)
    };

    // Show loading
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = '⏳ Saving & Deploying...';
    submitBtn.disabled = true;

    try {
        // Save to server and auto-deploy
        const response = await fetch(`${API_URL}/save-post`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                post: postData,
                commitMessage: `Add blog post: ${postData.title}`
            })
        });

        const result = await response.json();

        if (result.success) {
            alert(result.message);
            
            // Store in localStorage for posts list
            storePost(postData);
            
            // Reset form
            this.reset();
            uploadedImagePath = null;
            document.getElementById('imagePreview').style.display = 'none';
        } else {
            alert('❌ Failed to save post: ' + result.error);
        }
    } catch (error) {
        alert('❌ Server connection failed. Make sure the admin server is running:\nRun: npm start');
        console.error('Save error:', error);
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
});

function storePost(post) {
    let posts = JSON.parse(localStorage.getItem('blogPosts') || '[]');
    posts.unshift(post);
    localStorage.setItem('blogPosts', JSON.stringify(posts));
}

// Export all posts as JSON (backup functionality)
function exportAllPosts() {
    const posts = JSON.parse(localStorage.getItem('blogPosts') || '[]');
    const jsonContent = JSON.stringify(posts, null, 2);
    
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'blog-posts-backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function loadPostsList() {
    const posts = JSON.parse(localStorage.getItem('blogPosts') || '[]');
    const postsList = document.getElementById('posts-list');

    if (posts.length === 0) {
        postsList.innerHTML = '<p style="text-align: center; color: #9ca3af;">No posts created yet. Create your first post!</p>';
        return;
    }

    postsList.innerHTML = posts.map(post => `
        <div class="post-item">
            <h3>${post.title}</h3>
            <div class="post-meta">
                <span>${post.category}</span>
                <span>•</span>
                <span>${post.author}</span>
                <span>•</span>
                <span>${post.date}</span>
                <span>•</span>
                <span>${post.readTime}</span>
            </div>
            <p class="post-excerpt">${post.excerpt}</p>
            <div class="post-actions">
                <button onclick="deletePost(${post.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function deletePost(id) {
    if (confirm('Are you sure you want to delete this post?')) {
        let posts = JSON.parse(localStorage.getItem('blogPosts') || '[]');
        posts = posts.filter(p => p.id !== id);
        localStorage.setItem('blogPosts', JSON.stringify(posts));
        loadPostsList();
    }
}

function closeModal() {
    document.getElementById('output-modal').classList.remove('active');
}

function copyCode() {
    const code = document.getElementById('generated-code').textContent;
    navigator.clipboard.writeText(code).then(() => {
        const copyText = document.getElementById('copy-text');
        copyText.textContent = 'Copied! ✓';
        setTimeout(() => {
            copyText.textContent = 'Copy Code';
        }, 2000);
    });
}

// Close modals on outside click
document.getElementById('output-modal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

document.getElementById('preview-modal').addEventListener('click', function(e) {
    if (e.target === this) {
        closePreview();
    }
});
