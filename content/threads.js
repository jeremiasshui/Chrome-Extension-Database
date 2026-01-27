// Threads Content Script
// =======================

// Listen for collect messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'collect') {
        const data = collectThreadsContent();
        sendResponse(data);
    }
    return true;
});

// Collect Threads content
function collectThreadsContent() {
    try {
        const threadPosts = collectThreadChain();

        if (threadPosts.length === 0) {
            return { success: false, error: 'No thread content found' };
        }

        // Combine all posts in thread
        const combinedContent = threadPosts.map((post, i) =>
            `[${i + 1}] ${post.content}`
        ).join('\n\n');

        const data = {
            id: generateId(),
            type: 'threads',
            url: window.location.href,
            title: threadPosts[0].content.substring(0, 50) + '...',
            content: combinedContent,
            author: threadPosts[0].author,
            thumbnail: '',
            tags: extractAllHashtags(threadPosts),
            createdAt: new Date().toISOString(),
            syncStatus: { notion: false, sheets: false },
            metadata: {
                postCount: threadPosts.length,
                likes: threadPosts.reduce((sum, p) => sum + p.likes, 0),
                replies: threadPosts.reduce((sum, p) => sum + p.replies, 0)
            }
        };

        return { success: true, data };
    } catch (error) {
        console.error('Threads collection error:', error);
        return { success: false, error: error.message };
    }
}

// Collect all posts in a thread chain
function collectThreadChain() {
    const posts = [];

    // Find all post containers
    const postContainers = document.querySelectorAll('[data-pressable-container="true"]');

    for (const container of postContainers) {
        const post = extractPost(container);
        if (post) {
            posts.push(post);
        }
    }

    // If no posts found with that selector, try alternatives
    if (posts.length === 0) {
        const altContainers = document.querySelectorAll('article, [role="article"]');
        for (const container of altContainers) {
            const post = extractPost(container);
            if (post) {
                posts.push(post);
            }
        }
    }

    return posts;
}

// Extract single post data
function extractPost(container) {
    try {
        // Extract author
        const authorElement = container.querySelector('a[href*="/@"] span, [class*="username"]');
        const author = authorElement ? authorElement.textContent.trim() : 'Unknown';

        // Extract content
        const contentElement = container.querySelector('[class*="text"], [dir="auto"]');
        const content = contentElement ? contentElement.textContent.trim() : '';

        if (!content) return null;

        // Extract likes
        const likeElement = container.querySelector('[aria-label*="like"], [class*="like"]');
        const likesText = likeElement ? likeElement.textContent : '0';
        const likes = parseCount(likesText);

        // Extract replies
        const replyElement = container.querySelector('[aria-label*="repl"], [class*="repl"]');
        const repliesText = replyElement ? replyElement.textContent : '0';
        const replies = parseCount(repliesText);

        return {
            author,
            content,
            likes,
            replies
        };
    } catch (error) {
        console.error('Error extracting post:', error);
        return null;
    }
}

// Parse count from text (handles K, M suffixes)
function parseCount(text) {
    const match = text.match(/([\d.]+)([KMB])?/i);
    if (!match) return 0;

    let num = parseFloat(match[1]);
    const suffix = match[2]?.toUpperCase();

    if (suffix === 'K') num *= 1000;
    else if (suffix === 'M') num *= 1000000;
    else if (suffix === 'B') num *= 1000000000;

    return Math.floor(num);
}

// Extract all hashtags from thread posts
function extractAllHashtags(posts) {
    const tags = new Set();

    for (const post of posts) {
        const matches = post.content.match(/#[\w\u4e00-\u9fff]+/g);
        if (matches) {
            matches.forEach(tag => tags.add(tag.substring(1)));
        }
    }

    return Array.from(tags);
}

// Generate unique ID  
function generateId() {
    return 'th-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

console.log('Content Collector: Threads script loaded');
