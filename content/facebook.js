// Facebook Content Script
// ========================

// Listen for collect messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'collect') {
        const data = collectFacebookContent();
        sendResponse(data);
    }
    return true;
});

// Collect Facebook post content
function collectFacebookContent() {
    try {
        // Try to find post container
        const postContainer = findPostContainer();

        if (!postContainer) {
            return { success: false, error: 'No post found' };
        }

        // Extract post data
        const data = {
            id: generateId(),
            type: 'facebook',
            url: window.location.href,
            title: extractTitle(postContainer),
            content: extractContent(postContainer),
            author: extractAuthor(postContainer),
            thumbnail: extractThumbnail(postContainer),
            tags: [],
            createdAt: new Date().toISOString(),
            syncStatus: { notion: false, sheets: false },
            metadata: {
                likes: extractLikes(postContainer),
                comments: extractComments(postContainer),
                shares: extractShares(postContainer)
            }
        };

        return { success: true, data };
    } catch (error) {
        console.error('Facebook collection error:', error);
        return { success: false, error: error.message };
    }
}

// Find the main post container
function findPostContainer() {
    // Facebook's DOM structure varies, try multiple selectors
    const selectors = [
        '[data-pagelet="FeedUnit_0"]',
        '[role="article"]',
        '.x1yztbdb',
        '.userContentWrapper'
    ];

    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) return element;
    }

    return null;
}

// Extract post title (usually empty for FB posts)
function extractTitle(container) {
    // Use first few words of content as title
    const content = extractContent(container);
    return content.substring(0, 50) + (content.length > 50 ? '...' : '');
}

// Extract post content
function extractContent(container) {
    // Try various content selectors
    const contentSelectors = [
        '[data-ad-preview="message"]',
        '.userContent',
        '[data-testid="post_message"]'
    ];

    for (const selector of contentSelectors) {
        const element = container.querySelector(selector);
        if (element) return element.textContent.trim();
    }

    // Fallback: get all text content
    return container.textContent.substring(0, 1000).trim();
}

// Extract author name
function extractAuthor(container) {
    const authorSelectors = [
        'h2 a strong',
        '.profileLink',
        '[data-hovercard] strong'
    ];

    for (const selector of authorSelectors) {
        const element = container.querySelector(selector);
        if (element) return element.textContent.trim();
    }

    return 'Unknown';
}

// Extract thumbnail/image
function extractThumbnail(container) {
    const img = container.querySelector('img[src*="scontent"]');
    return img ? img.src : '';
}

// Extract likes count
function extractLikes(container) {
    const likeElement = container.querySelector('[aria-label*="like"]');
    if (likeElement) {
        const match = likeElement.textContent.match(/\d+/);
        return match ? parseInt(match[0]) : 0;
    }
    return 0;
}

// Extract comments count
function extractComments(container) {
    const commentElement = container.querySelector('[aria-label*="comment"]');
    if (commentElement) {
        const match = commentElement.textContent.match(/\d+/);
        return match ? parseInt(match[0]) : 0;
    }
    return 0;
}

// Extract shares count
function extractShares(container) {
    const shareElement = container.querySelector('[aria-label*="share"]');
    if (shareElement) {
        const match = shareElement.textContent.match(/\d+/);
        return match ? parseInt(match[0]) : 0;
    }
    return 0;
}

// Generate unique ID
function generateId() {
    return 'fb-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

console.log('Content Collector: Facebook script loaded');
