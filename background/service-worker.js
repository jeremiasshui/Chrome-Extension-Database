// Service Worker - Background Script
// ==================================

// Listen for messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    switch (request.action) {
        case 'syncAll':
            handleSyncAll().then(sendResponse);
            return true; // Keep message channel open for async response

        case 'syncToNotion':
            syncToNotion(request.data).then(sendResponse);
            return true;

        case 'syncToSheets':
            syncToSheets(request.data).then(sendResponse);
            return true;
    }
});

// Handle sync all items
async function handleSyncAll() {
    try {
        const result = await chrome.storage.local.get(['items', 'settings']);
        const items = result.items || [];
        const settings = result.settings || {};

        // Get unsyced items
        const unsyncedItems = items.filter(item =>
            !item.syncStatus.notion || !item.syncStatus.sheets
        );

        if (unsyncedItems.length === 0) {
            return { success: true, count: 0, message: 'No items to sync' };
        }

        let syncedCount = 0;

        for (const item of unsyncedItems) {
            try {
                // Sync to Notion
                if (!item.syncStatus.notion && settings.notion?.apiToken) {
                    const notionResult = await syncToNotion(item, settings.notion);
                    if (notionResult.success) {
                        item.syncStatus.notion = true;
                    }
                }

                // Sync to Google Sheets
                if (!item.syncStatus.sheets && settings.sheets?.accessToken) {
                    const sheetsResult = await syncToSheets(item, settings.sheets);
                    if (sheetsResult.success) {
                        item.syncStatus.sheets = true;
                    }
                }

                syncedCount++;
            } catch (error) {
                console.error('Error syncing item:', item.id, error);
            }
        }

        // Save updated items
        await chrome.storage.local.set({ items });

        return { success: true, count: syncedCount };
    } catch (error) {
        console.error('Sync all error:', error);
        return { success: false, error: error.message };
    }
}

// Sync single item to Notion
async function syncToNotion(item, notionSettings) {
    const { apiToken, databaseId } = notionSettings;

    if (!apiToken || !databaseId) {
        return { success: false, error: 'Notion not configured' };
    }

    try {
        const response = await fetch('https://api.notion.com/v1/pages', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiToken}`,
                'Content-Type': 'application/json',
                'Notion-Version': '2022-06-28'
            },
            body: JSON.stringify({
                parent: { database_id: databaseId },
                properties: {
                    'Title': {
                        title: [{ text: { content: item.title || 'Untitled' } }]
                    },
                    'URL': {
                        url: item.url
                    },
                    'Type': {
                        select: { name: item.type }
                    },
                    'Content': {
                        rich_text: [{ text: { content: item.content?.substring(0, 2000) || '' } }]
                    },
                    'Created': {
                        date: { start: item.createdAt }
                    }
                }
            })
        });

        if (!response.ok) {
            throw new Error(`Notion API error: ${response.status}`);
        }

        return { success: true };
    } catch (error) {
        console.error('Notion sync error:', error);
        return { success: false, error: error.message };
    }
}

// Sync single item to Google Sheets
async function syncToSheets(item, sheetsSettings) {
    const { accessToken, spreadsheetId } = sheetsSettings;

    if (!accessToken || !spreadsheetId) {
        return { success: false, error: 'Google Sheets not configured' };
    }

    try {
        const response = await fetch(
            `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A:F:append?valueInputOption=USER_ENTERED`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    values: [[
                        item.createdAt,
                        item.type,
                        item.title || '',
                        item.url,
                        item.content?.substring(0, 500) || '',
                        item.tags?.join(', ') || ''
                    ]]
                })
            }
        );

        if (!response.ok) {
            throw new Error(`Sheets API error: ${response.status}`);
        }

        return { success: true };
    } catch (error) {
        console.error('Sheets sync error:', error);
        return { success: false, error: error.message };
    }
}

// Context menu for right-click collection
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'collectContent',
        title: '📥 收集此內容',
        contexts: ['page', 'selection', 'link']
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'collectContent') {
        chrome.tabs.sendMessage(tab.id, {
            action: 'collect',
            context: {
                selectionText: info.selectionText,
                linkUrl: info.linkUrl
            }
        });
    }
});
