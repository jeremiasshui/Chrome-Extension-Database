// Options Page Script
// ====================

// DOM Elements
const notionToken = document.getElementById('notionToken');
const notionDatabase = document.getElementById('notionDatabase');
const notionStatus = document.getElementById('notionStatus');
const saveNotion = document.getElementById('saveNotion');
const testNotion = document.getElementById('testNotion');

const sheetsId = document.getElementById('sheetsId');
const sheetsStatus = document.getElementById('sheetsStatus');
const authSheets = document.getElementById('authSheets');

const autoSync = document.getElementById('autoSync');
const showNotifications = document.getElementById('showNotifications');

const itemCount = document.getElementById('itemCount');
const exportData = document.getElementById('exportData');
const clearData = document.getElementById('clearData');

// Initialize
document.addEventListener('DOMContentLoaded', loadSettings);

// Load saved settings
async function loadSettings() {
    const result = await chrome.storage.local.get(['settings', 'items']);
    const settings = result.settings || {};
    const items = result.items || [];

    // Notion
    if (settings.notion?.apiToken) {
        notionToken.value = settings.notion.apiToken;
        notionDatabase.value = settings.notion.databaseId || '';
        updateStatus(notionStatus, true);
    }

    // Sheets
    if (settings.sheets?.spreadsheetId) {
        sheetsId.value = settings.sheets.spreadsheetId;
        if (settings.sheets.accessToken) {
            updateStatus(sheetsStatus, true);
        }
    }

    // Preferences
    autoSync.checked = settings.preferences?.autoSync || false;
    showNotifications.checked = settings.preferences?.showNotifications !== false;

    // Item count
    itemCount.textContent = items.length;
}

// Save Notion settings
saveNotion.addEventListener('click', async () => {
    const result = await chrome.storage.local.get(['settings']);
    const settings = result.settings || {};

    settings.notion = {
        apiToken: notionToken.value.trim(),
        databaseId: notionDatabase.value.trim()
    };

    await chrome.storage.local.set({ settings });
    showToast('Notion 設定已儲存', 'success');
    updateStatus(notionStatus, !!notionToken.value);
});

// Test Notion connection
testNotion.addEventListener('click', async () => {
    if (!notionToken.value || !notionDatabase.value) {
        showToast('請先填寫 Token 和 Database ID', 'error');
        return;
    }

    try {
        const response = await fetch(`https://api.notion.com/v1/databases/${notionDatabase.value}`, {
            headers: {
                'Authorization': `Bearer ${notionToken.value}`,
                'Notion-Version': '2022-06-28'
            }
        });

        if (response.ok) {
            showToast('Notion 連接成功！', 'success');
            updateStatus(notionStatus, true);
        } else {
            showToast('連接失敗，請檢查設定', 'error');
            updateStatus(notionStatus, false);
        }
    } catch (error) {
        showToast('連接錯誤：' + error.message, 'error');
    }
});

// Google Sheets OAuth
authSheets.addEventListener('click', async () => {
    // Note: In a real implementation, you would use chrome.identity.launchWebAuthFlow
    // For now, we'll just save the spreadsheet ID

    if (!sheetsId.value) {
        showToast('請先填寫 Spreadsheet ID', 'error');
        return;
    }

    const result = await chrome.storage.local.get(['settings']);
    const settings = result.settings || {};

    settings.sheets = {
        spreadsheetId: sheetsId.value.trim(),
        // In production, accessToken would come from OAuth
        accessToken: ''
    };

    await chrome.storage.local.set({ settings });
    showToast('Google Sheets ID 已儲存（需要額外配置 OAuth）', 'success');
});

// Save preferences
autoSync.addEventListener('change', savePreferences);
showNotifications.addEventListener('change', savePreferences);

async function savePreferences() {
    const result = await chrome.storage.local.get(['settings']);
    const settings = result.settings || {};

    settings.preferences = {
        autoSync: autoSync.checked,
        showNotifications: showNotifications.checked
    };

    await chrome.storage.local.set({ settings });
}

// Export data
exportData.addEventListener('click', async () => {
    const result = await chrome.storage.local.get(['items']);
    const items = result.items || [];

    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `content-collector-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();

    URL.revokeObjectURL(url);
    showToast('資料匯出成功', 'success');
});

// Clear all data
clearData.addEventListener('click', async () => {
    if (!confirm('確定要清除所有收集的資料嗎？此操作無法復原。')) {
        return;
    }

    await chrome.storage.local.set({ items: [] });
    itemCount.textContent = '0';
    showToast('所有資料已清除', 'success');
});

// Update connection status
function updateStatus(element, connected) {
    element.className = 'status ' + (connected ? 'connected' : 'disconnected');
    element.textContent = connected ? '✓ 已連接' : '未連接';
}

// Show toast notification
function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
}
