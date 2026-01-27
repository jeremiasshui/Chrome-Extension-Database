// Popup Script - Content Collector
// ================================

// DOM Elements
const collectBtn = document.getElementById('collectBtn');
const syncBtn = document.getElementById('syncBtn');
const totalCount = document.getElementById('totalCount');
const pendingCount = document.getElementById('pendingCount');
const syncedCount = document.getElementById('syncedCount');
const recentList = document.getElementById('recentList');
const viewAllBtn = document.getElementById('viewAllBtn');
const settingsBtn = document.getElementById('settingsBtn');

// Type Icons
const TYPE_ICONS = {
  link: '🔗',
  facebook: '📘',
  instagram: '📸',
  threads: '🧵'
};

// Initialize popup
document.addEventListener('DOMContentLoaded', init);

async function init() {
  await updateStats();
  await loadRecentItems();
  setupEventListeners();
}

// Setup event listeners
function setupEventListeners() {
  collectBtn.addEventListener('click', handleCollect);
  syncBtn.addEventListener('click', handleSync);
  settingsBtn.addEventListener('click', openOptions);
  viewAllBtn.addEventListener('click', openFullPage);
}

// Collect current page
async function handleCollect() {
  collectBtn.disabled = true;
  collectBtn.classList.add('loading');
  
  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Send message to content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'collect' });
    
    if (response && response.success) {
      // Save to storage
      await saveItem(response.data);
      await updateStats();
      await loadRecentItems();
      showNotification('收集成功！', 'success');
    } else {
      // Fallback: collect basic page info
      const basicData = {
        id: generateId(),
        type: 'link',
        url: tab.url,
        title: tab.title,
        content: '',
        thumbnail: tab.favIconUrl || '',
        tags: [],
        createdAt: new Date().toISOString(),
        syncStatus: { notion: false, sheets: false }
      };
      await saveItem(basicData);
      await updateStats();
      await loadRecentItems();
      showNotification('已收集基本資訊', 'success');
    }
  } catch (error) {
    console.error('Collection error:', error);
    showNotification('收集失敗，請重試', 'error');
  } finally {
    collectBtn.disabled = false;
    collectBtn.classList.remove('loading');
  }
}

// Sync all items
async function handleSync() {
  syncBtn.disabled = true;
  syncBtn.classList.add('loading');
  
  try {
    const response = await chrome.runtime.sendMessage({ action: 'syncAll' });
    
    if (response && response.success) {
      await updateStats();
      showNotification(`已同步 ${response.count} 筆資料`, 'success');
    } else {
      showNotification('同步失敗，請檢查設定', 'error');
    }
  } catch (error) {
    console.error('Sync error:', error);
    showNotification('同步失敗', 'error');
  } finally {
    syncBtn.disabled = false;
    syncBtn.classList.remove('loading');
  }
}

// Update statistics
async function updateStats() {
  const result = await chrome.storage.local.get(['items']);
  const items = result.items || [];
  
  const total = items.length;
  const synced = items.filter(item => 
    item.syncStatus.notion && item.syncStatus.sheets
  ).length;
  const pending = total - synced;
  
  totalCount.textContent = total;
  pendingCount.textContent = pending;
  syncedCount.textContent = synced;
}

// Load recent items
async function loadRecentItems() {
  const result = await chrome.storage.local.get(['items']);
  const items = result.items || [];
  
  if (items.length === 0) {
    recentList.innerHTML = '<li class="empty-state">尚無收集內容</li>';
    return;
  }
  
  // Get last 5 items
  const recent = items.slice(-5).reverse();
  
  recentList.innerHTML = recent.map(item => `
    <li>
      <span class="item-type">${TYPE_ICONS[item.type] || '📄'}</span>
      <span class="item-title">${escapeHtml(item.title || item.url)}</span>
      <span class="item-time">${formatTime(item.createdAt)}</span>
    </li>
  `).join('');
}

// Save item to storage
async function saveItem(item) {
  const result = await chrome.storage.local.get(['items']);
  const items = result.items || [];
  items.push(item);
  await chrome.storage.local.set({ items });
}

// Generate unique ID
function generateId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Format time
function formatTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return '剛剛';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分鐘前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小時前`;
  return `${Math.floor(diff / 86400000)} 天前`;
}

// Escape HTML
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Show notification
function showNotification(message, type) {
  // Create notification element
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    padding: 10px 20px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    z-index: 1000;
    animation: slideDown 0.3s ease;
    background: ${type === 'success' ? '#10b981' : '#ef4444'};
    color: white;
  `;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 2000);
}

// Open options page
function openOptions() {
  chrome.runtime.openOptionsPage();
}

// Open full page view
function openFullPage() {
  chrome.tabs.create({ url: 'popup/popup.html' });
}
