// Instagram Content Script
// =========================

// Listen for collect messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'collect') {
        const data = collectInstagramContent();
        sendResponse(data);
    }
    return true;
});

// Collect Instagram content (posts/reels)
function collectInstagramContent() {
    try {
        const isReel = window.location.pathname.includes('/reel/');
        const isPost = window.location.pathname.includes('/p/');

        const data = {
            id: generateId(),
            type: 'instagram',
            url: window.location.href,
            title: '',
            content: '',
            author: '',
            thumbnail: '',
            tags: [],
            createdAt: new Date().toISOString(),
            syncStatus: { notion: false, sheets: false },
            metadata: {
                likes: 0,
                comments: 0,
                isReel: isReel
            }
        };

        // Extract content based on page type
        if (isReel || isPost) {
            data.author = extractAuthor();
            data.content = extractCaption();
            data.title = data.content.substring(0, 50) + (data.content.length > 50 ? '...' : '');
            data.thumbnail = extractThumbnail();
            data.metadata.likes = extractLikes();
            data.metadata.comments = extractComments();
            data.tags = extractHashtags(data.content);
        } else {
            // Profile or explore page
            data.author = extractProfileUsername();
            data.title = `Instagram - ${data.author}`;
        }

        return { success: true, data };
    } catch (error) {
        console.error('Instagram collection error:', error);
        return { success: false, error: error.message };
    }
}

// Extract author/username
function extractAuthor() {
    const selectors = [
        'header a[href*="/"] span',
        'a[role="link"] span[dir="auto"]',
        'article header a'
    ];

    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element && element.textContent) {
            return element.textContent.trim();
        }
    }

    // Try from URL
    const match = window.location.pathname.match(/\/([^\/]+)\//);
    return match ? match[1] : 'Unknown';
}

// Extract profile username
function extractProfileUsername() {
    const header = document.querySelector('header h2');
    return header ? header.textContent.trim() : '';
}

// Extract caption/description
function extractCaption() {
    const selectors = [
        'article h1',
        'article span[dir="auto"]',
        'div[role="button"] span'
    ];

    for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        for (const element of elements) {
            const text = element.textContent.trim();
            if (text.length > 20) return text;
        }
    }

    return '';
}

// Extract thumbnail
function extractThumbnail() {
    // For reels, try video poster
    const video = document.querySelector('video');
    if (video && video.poster) return video.poster;

    // For posts, try main image
    const img = document.querySelector('article img[srcset]');
    return img ? img.src : '';
}

// Extract likes count
function extractLikes() {
    const likeButton = document.querySelector('section span');
    if (likeButton) {
        const text = likeButton.textContent;
        const match = text.match(/([\d,]+)/);
        if (match) {
            return parseInt(match[1].replace(/,/g, ''));
        }
    }
    return 0;
}

// Extract comments count  
function extractComments() {
    const commentLink = document.querySelector('a[href*="comments"]');
    if (commentLink) {
        const match = commentLink.textContent.match(/\d+/);
        return match ? parseInt(match[0]) : 0;
    }
    return 0;
}

// Extract hashtags from caption
function extractHashtags(text) {
    const matches = text.match(/#[\w\u4e00-\u9fff]+/g);
    return matches ? matches.map(tag => tag.substring(1)) : [];
}

// Generate unique ID
function generateId() {
    return 'ig-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

console.log('Content Collector: Instagram script loaded');
