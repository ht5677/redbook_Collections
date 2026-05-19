document.addEventListener('DOMContentLoaded', () => {
  const profilePage = document.getElementById('profile-page');
  const settingsPage = document.getElementById('settings-page');
  const newAlbumPage = document.getElementById('new-album-page');
  const albumDetailPage = document.getElementById('album-detail-page');
  const editAlbumPage = document.getElementById('edit-album-page');

  // Toast 轻提示控制
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  let toastTimer = null;

  function showToast(message, duration = 2000) {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toast.classList.remove('hiding');
    }
    toastMessage.textContent = message;
    toast.style.display = 'block';

    toastTimer = setTimeout(() => {
      toast.classList.add('hiding');
      setTimeout(() => {
        toast.style.display = 'none';
        toast.classList.remove('hiding');
      }, 300);
    }, duration);
  }

  // ConfirmModal 确认弹窗控制
  const confirmModal = document.getElementById('confirm-modal');
  const confirmOverlay = document.getElementById('confirm-overlay');
  const confirmCancel = document.getElementById('confirm-cancel');
  const confirmDelete = document.getElementById('confirm-delete');
  const confirmTitle = document.getElementById('confirm-title');
  const confirmMessage = document.getElementById('confirm-message');
  let confirmCallback = null;

  function showConfirm(title, message, onConfirm) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmCallback = onConfirm;
    confirmModal.style.display = 'flex';
  }

  function hideConfirm() {
    confirmModal.style.display = 'none';
    confirmCallback = null;
  }

  confirmOverlay.addEventListener('click', hideConfirm);
  confirmCancel.addEventListener('click', hideConfirm);
  confirmDelete.addEventListener('click', () => {
    if (confirmCallback) {
      confirmCallback();
    }
    hideConfirm();
  });

  // 定时提醒功能
  let reminderCheckInterval = null;

  function updatePermissionUI() {
    if (!('Notification' in window)) {
      const statusElement = document.getElementById('notification-permission-status');
      const btn = document.getElementById('notification-permission-btn');
      if (statusElement) {
        statusElement.textContent = '不支持';
        statusElement.className = 'permission-status denied';
      }
      if (btn) {
        btn.style.display = 'none';
      }
      return;
    }

    const permission = Notification.permission;
    const statusElement = document.getElementById('notification-permission-status');
    const btn = document.getElementById('notification-permission-btn');

    if (statusElement) {
      switch (permission) {
        case 'granted':
          statusElement.textContent = '已开启';
          statusElement.className = 'permission-status granted';
          break;
        case 'denied':
          statusElement.textContent = '已拒绝（请在浏览器设置中开启）';
          statusElement.className = 'permission-status denied';
          break;
        default:
          statusElement.textContent = '未授权';
          statusElement.className = 'permission-status default';
      }
    }

    if (btn) {
      if (permission === 'granted') {
        btn.textContent = '已开启';
        btn.disabled = true;
        btn.classList.add('disabled');
      } else {
        btn.textContent = '开启通知';
        btn.disabled = false;
        btn.classList.remove('disabled');
      }
    }
  }

  function checkNotificationPermission() {
    updatePermissionUI();
  }

  function getTodayString() {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }

  function getDaysBetween(dateStr1, dateStr2) {
    const date1 = new Date(dateStr1);
    const date2 = new Date(dateStr2);
    const diffTime = Math.abs(date2 - date1);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  function checkReminders() {
    requestIdleCallback(() => {
      const albums = getAlbums();
      const today = getTodayString();
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      let hasNotifications = false;

      albums.forEach(album => {
        if (!album.reminderEnabled || !album.items || album.items.length === 0) {
          return;
        }

        const [reminderHour, reminderMinute] = album.reminderTime.split(':').map(Number);
        const reminderMinutes = reminderHour * 60 + reminderMinute;

        album.items.forEach(item => {
          if (!item.collectedAt) return;

          const daysDiff = getDaysBetween(item.collectedAt, today);

          if (daysDiff === 0) return;

          if (daysDiff % album.reminderDays === 0 && currentMinutes >= reminderMinutes) {
            if (!item.lastNotifiedAt || item.lastNotifiedAt !== today) {
              if (Notification.permission === 'granted') {
                triggerNotification(album.name, item.title, album.id, item.id);
                hasNotifications = true;
              }
              item.lastNotifiedAt = today;
            }
          }
        });
      });

      if (hasNotifications) {
        saveAlbums(albums);
      }

      updateReminderBadge();
    });
  }

  function triggerNotification(albumName, itemTitle, albumId, itemId) {
    const notification = new Notification('收藏回顾提醒', {
      body: `你收藏的《${itemTitle}》该复习啦！来自专辑《${albumName}》`,
      icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%23ff2e55" stroke-width="2"%3E%3Cpath d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/%3E%3C/svg%3E',
      data: { albumId, itemId }
    });

    notification.addEventListener('click', () => {
      window.focus();
      currentAlbumId = albumId;
      showPage(albumDetailPage);
      notification.close();
    });
  }

  function updateReminderBadge() {
    const albums = getAlbums();
    let pendingCount = 0;
    const today = getTodayString();
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    albums.forEach(album => {
      if (!album.reminderEnabled || !album.items || album.items.length === 0) {
        return;
      }

      const [reminderHour, reminderMinute] = album.reminderTime.split(':').map(Number);
      const reminderMinutes = reminderHour * 60 + reminderMinute;

      album.items.forEach(item => {
        if (!item.collectedAt) return;

        const daysDiff = getDaysBetween(item.collectedAt, today);

        if (daysDiff === 0) return;

        if (daysDiff % album.reminderDays === 0 && currentMinutes >= reminderMinutes) {
          if (!item.lastNotifiedAt || item.lastNotifiedAt !== today) {
            pendingCount++;
          }
        }
      });
    });

    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
      let badge = settingsBtn.querySelector('.reminder-badge');
      if (pendingCount > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'reminder-badge';
          settingsBtn.appendChild(badge);
        }
        badge.textContent = pendingCount > 99 ? '99+' : pendingCount.toString();
      } else if (badge) {
        badge.remove();
      }
    }
  }

  function renderReminderList() {
    const reminderList = document.getElementById('reminder-list');
    if (!reminderList) return;

    const albums = getAlbums();
    const reminderAlbums = albums.filter(album => album.reminderEnabled);

    if (reminderAlbums.length === 0) {
      reminderList.innerHTML = '<p class="empty-reminder">暂无设置提醒的专辑</p>';
      return;
    }

    reminderList.innerHTML = reminderAlbums.map(album => `
      <div class="reminder-item" data-album-id="${album.id}">
        <div class="reminder-item-info">
          <div class="reminder-item-name">${album.name}</div>
          <div class="reminder-item-rule">
            <span class="reminder-enabled">已开启</span>
            <span class="reminder-divider">|</span>
            <span class="reminder-period">每${album.reminderDays}天</span>
            <span class="reminder-divider">|</span>
            <span class="reminder-time">${album.reminderTime}</span>
          </div>
        </div>
        <button class="reminder-edit-btn" data-album-id="${album.id}">编辑</button>
      </div>
    `).join('');

    document.querySelectorAll('.reminder-edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const albumId = e.target.dataset.albumId;
        currentAlbumId = albumId;
        loadAlbumForEdit();
        showPage(editAlbumPage);
      });
    });
  }

  function scheduleReminderCheck() {
    if (reminderCheckInterval) {
      clearInterval(reminderCheckInterval);
    }
    reminderCheckInterval = setInterval(checkReminders, 60000);
  }

  function initReminderSystem() {
    checkNotificationPermission();
    checkReminders();
    scheduleReminderCheck();
  }

  const notificationPermissionBtn = document.getElementById('notification-permission-btn');
  if (notificationPermissionBtn) {
    notificationPermissionBtn.addEventListener('click', () => {
      if ('Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission().then(permission => {
          updatePermissionUI();
          if (permission === 'granted') {
            showToast('通知权限已开启');
          } else if (permission === 'denied') {
            showToast('通知权限被拒绝');
          }
        }).catch(() => {
          showToast('请求通知权限失败');
        });
      }
    });
  }

  function showPage(page) {
    profilePage.classList.remove('active');
    settingsPage.classList.remove('active');
    newAlbumPage.classList.remove('active');
    albumDetailPage.classList.remove('active');
    editAlbumPage.classList.remove('active');

    if (page === newAlbumPage) {
      resetNewAlbumForm();
    }

    page.classList.add('active');
  }

  const MAX_TITLE_LENGTH = 12;
  let isComposing = false;

  const albumTitleInputs = document.querySelectorAll('.album-title-input');
  albumTitleInputs.forEach(input => {
    input.addEventListener('compositionstart', () => {
      isComposing = true;
    });

    input.addEventListener('compositionend', (e) => {
      isComposing = false;
      if (input.value.length > MAX_TITLE_LENGTH) {
        input.value = input.value.substring(0, MAX_TITLE_LENGTH);
      }
    });

    input.addEventListener('beforeinput', (e) => {
      if (isComposing) return;

      const currentLength = input.value.length;
      const selectionStart = input.selectionStart;
      const selectionEnd = input.selectionEnd;
      const inputLength = e.data ? e.data.length : 0;
      const replaceLength = selectionEnd - selectionStart;

      if (currentLength - replaceLength + inputLength > MAX_TITLE_LENGTH) {
        e.preventDefault();
      }
    });

    input.addEventListener('input', (e) => {
      if (isComposing) return;

      if (input.value.length > MAX_TITLE_LENGTH) {
        const selectionStart = input.selectionStart;
        const selectionEnd = input.selectionEnd;
        input.value = input.value.substring(0, MAX_TITLE_LENGTH);

        if (selectionStart > MAX_TITLE_LENGTH) {
          input.setSelectionRange(MAX_TITLE_LENGTH, MAX_TITLE_LENGTH);
        } else if (selectionEnd > MAX_TITLE_LENGTH) {
          input.setSelectionRange(selectionStart, MAX_TITLE_LENGTH);
        }
      }
    });

    input.addEventListener('paste', (e) => {
      e.preventDefault();
      const text = e.clipboardData.getData('text');
      const currentLength = input.value.length;
      const selectionStart = input.selectionStart;
      const selectionEnd = input.selectionEnd;
      const selectedLength = selectionEnd - selectionStart;
      const remainingLength = MAX_TITLE_LENGTH - (currentLength - selectedLength);

      if (remainingLength > 0) {
        const textToInsert = text.substring(0, remainingLength);
        input.value = input.value.substring(0, selectionStart) + textToInsert + input.value.substring(selectionEnd);
        const newCursorPos = selectionStart + textToInsert.length;
        input.setSelectionRange(newCursorPos, newCursorPos);
      } else {
        input.value = input.value.substring(0, selectionStart) + input.value.substring(selectionEnd);
        input.setSelectionRange(selectionStart, selectionStart);
      }
    });

    input.addEventListener('drop', (e) => {
      e.preventDefault();
      const text = e.dataTransfer.getData('text');
      const currentLength = input.value.length;
      const selectionStart = input.selectionStart;
      const selectionEnd = input.selectionEnd;
      const selectedLength = selectionEnd - selectionStart;
      const remainingLength = MAX_TITLE_LENGTH - (currentLength - selectedLength);

      if (remainingLength > 0) {
        const textToInsert = text.substring(0, remainingLength);
        input.value = input.value.substring(0, selectionStart) + textToInsert + input.value.substring(selectionEnd);
        const newCursorPos = selectionStart + textToInsert.length;
        input.setSelectionRange(newCursorPos, newCursorPos);
      } else {
        input.value = input.value.substring(0, selectionStart) + input.value.substring(selectionEnd);
        input.setSelectionRange(selectionStart, selectionStart);
      }
    });
  });

  const menuBtn = document.getElementById('menu-btn');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');
  const settingsBtn = document.getElementById('settings-btn');

function openSidebar() {
  sidebar.classList.add('active');
  sidebarOverlay.classList.add('active');
}

function closeSidebar() {
  sidebar.classList.remove('active');
  sidebarOverlay.classList.remove('active');
}

menuBtn.addEventListener('click', openSidebar);
sidebarOverlay.addEventListener('click', closeSidebar);

settingsBtn.addEventListener('click', () => {
  closeSidebar();
  updatePermissionUI();
  showPage(settingsPage);
  renderReminderList();
});

const backToProfile = document.getElementById('back-to-profile');
const backFromAlbum = document.getElementById('back-from-album');
const confirmAlbum = document.getElementById('confirm-album');

backToProfile.addEventListener('click', () => {
  showPage(profilePage);
});

backFromAlbum.addEventListener('click', () => {
  resetNewAlbumForm();
  showPage(profilePage);
});

const createAlbumBtn = document.getElementById('create-album-btn');
createAlbumBtn.addEventListener('click', () => {
  resetNewAlbumForm();
  showPage(newAlbumPage);
});

const togglePublic = document.getElementById('toggle-public');
const toggleShare = document.getElementById('toggle-share');

togglePublic.addEventListener('click', () => {
  togglePublic.classList.toggle('active');
});

toggleShare.addEventListener('click', () => {
  toggleShare.classList.toggle('active');
});

const tabBtns = document.querySelectorAll('.tab-btn');
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

const subTabBtns = document.querySelectorAll('.sub-tab-btn');
subTabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    subTabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

const navItems = document.querySelectorAll('.nav-item[data-nav]');
navItems.forEach(item => {
  item.addEventListener('click', () => {
    navItems.forEach(i => i.classList.remove('active'));
    item.classList.add('active');
  });
});

const backFromAlbumDetail = document.getElementById('back-from-album-detail');
backFromAlbumDetail.addEventListener('click', () => {
  showPage(profilePage);
});

const manageBtn = document.getElementById('manage-btn');
const manageOverlay = document.getElementById('manage-overlay');
const manageSheet = document.getElementById('manage-sheet');
const cancelManage = document.getElementById('cancel-manage');

function openManageSheet() {
  manageOverlay.classList.add('active');
  manageSheet.classList.add('active');
}

function closeManageSheet() {
  manageOverlay.classList.remove('active');
  manageSheet.classList.remove('active');
}

manageBtn.addEventListener('click', openManageSheet);
manageOverlay.addEventListener('click', closeManageSheet);
cancelManage.addEventListener('click', closeManageSheet);

const addNoteSheet = document.getElementById('add-note-sheet');
const batchManage = document.getElementById('batch-manage');
const clearInvalid = document.getElementById('clear-invalid');
const editAlbumSheet = document.getElementById('edit-album-sheet');

addNoteSheet.addEventListener('click', closeManageSheet);
batchManage.addEventListener('click', closeManageSheet);
clearInvalid.addEventListener('click', closeManageSheet);
editAlbumSheet.addEventListener('click', () => {
  closeManageSheet();
  loadAlbumForEdit();
  showPage(editAlbumPage);
});

const backFromEdit = document.getElementById('back-from-edit');
backFromEdit.addEventListener('click', () => {
  if (currentAlbumId) {
    const updatedAlbum = getAlbums().find(a => a.id === currentAlbumId);
    if (updatedAlbum) {
      document.querySelector('.album-detail-title').textContent = updatedAlbum.name;
      document.querySelector('.album-detail-desc').textContent = updatedAlbum.description || '暂无简介';
    }
  }
  showPage(albumDetailPage);
});

const saveAlbum = document.getElementById('save-album');
saveAlbum.addEventListener('click', saveAlbumChanges);

const editTogglePublic = document.getElementById('edit-toggle-public');
const editToggleShare = document.getElementById('edit-toggle-share');

editTogglePublic.addEventListener('click', () => {
  editTogglePublic.classList.toggle('active');
});

editToggleShare.addEventListener('click', () => {
  editToggleShare.classList.toggle('active');
});

const deleteAlbumBtn = document.getElementById('delete-album-btn');
deleteAlbumBtn.addEventListener('click', deleteCurrentAlbum);

// 定时提醒开关
const toggleReminder = document.getElementById('toggle-reminder');
const reminderSettings = document.getElementById('reminder-settings');
const editToggleReminder = document.getElementById('edit-toggle-reminder');
const editReminderSettings = document.getElementById('edit-reminder-settings');

toggleReminder.addEventListener('click', () => {
  toggleReminder.classList.toggle('active');
  reminderSettings.style.display = toggleReminder.classList.contains('active') ? 'block' : 'none';
});

editToggleReminder.addEventListener('click', () => {
  editToggleReminder.classList.toggle('active');
  editReminderSettings.style.display = editToggleReminder.classList.contains('active') ? 'block' : 'none';
});

// 新建专辑页面 - 步进按钮事件
document.getElementById('reminder-days-minus').addEventListener('click', () => {
  const valueEl = document.getElementById('reminder-days-value');
  let value = parseInt(valueEl.textContent);
  if (value > 1) {
    value--;
    valueEl.textContent = value;
  }
});

document.getElementById('reminder-days-plus').addEventListener('click', () => {
  const valueEl = document.getElementById('reminder-days-value');
  let value = parseInt(valueEl.textContent);
  if (value < 30) {
    value++;
    valueEl.textContent = value;
  }
});

// 编辑专辑页面 - 步进按钮事件
document.getElementById('edit-reminder-days-minus').addEventListener('click', () => {
  const valueEl = document.getElementById('edit-reminder-days-value');
  let value = parseInt(valueEl.textContent);
  if (value > 1) {
    value--;
    valueEl.textContent = value;
  }
});

document.getElementById('edit-reminder-days-plus').addEventListener('click', () => {
  const valueEl = document.getElementById('edit-reminder-days-value');
  let value = parseInt(valueEl.textContent);
  if (value < 30) {
    value++;
    valueEl.textContent = value;
  }
});

// 底部时间选择器逻辑
let currentTimePickerBtn = null;

function showTimePicker(btn) {
  currentTimePickerBtn = btn;
  const currentTime = btn.textContent;
  const [hour, minute] = currentTime.split(':');

  const hourWheel = document.getElementById('hour-wheel');
  const minuteWheel = document.getElementById('minute-wheel');

  hourWheel.querySelectorAll('.wheel-item').forEach(item => {
    item.classList.remove('active');
    if (item.textContent === hour) {
      item.classList.add('active');
      hourWheel.scrollTop = item.offsetTop - hourWheel.offsetHeight / 2 + item.offsetHeight / 2;
    }
  });

  minuteWheel.querySelectorAll('.wheel-item').forEach(item => {
    item.classList.remove('active');
    if (item.textContent === minute) {
      item.classList.add('active');
      minuteWheel.scrollTop = item.offsetTop - minuteWheel.offsetHeight / 2 + item.offsetHeight / 2;
    }
  });

  document.getElementById('time-picker-overlay').style.display = 'flex';
}

function hideTimePicker() {
  document.getElementById('time-picker-overlay').style.display = 'none';
  currentTimePickerBtn = null;
}

function selectTimeItem(wheel, item) {
  wheel.querySelectorAll('.wheel-item').forEach(i => i.classList.remove('active'));
  item.classList.add('active');
}

// 时间选择器按钮点击事件
document.getElementById('reminder-time-btn').addEventListener('click', () => {
  showTimePicker(document.getElementById('reminder-time-btn'));
});

document.getElementById('edit-reminder-time-btn').addEventListener('click', () => {
  showTimePicker(document.getElementById('edit-reminder-time-btn'));
});

// 时间滚轮点击事件
document.getElementById('hour-wheel').addEventListener('click', (e) => {
  const item = e.target.closest('.wheel-item');
  if (item) {
    selectTimeItem(document.getElementById('hour-wheel'), item);
  }
});

document.getElementById('minute-wheel').addEventListener('click', (e) => {
  const item = e.target.closest('.wheel-item');
  if (item) {
    selectTimeItem(document.getElementById('minute-wheel'), item);
  }
});

// 时间滚轮滚动事件（优化版）
function handleWheelScroll(wheel) {
  const items = wheel.querySelectorAll('.wheel-item');
  let closestItem = null;
  let minDistance = Infinity;
  const itemHeight = 40;
  const wheelCenter = wheel.scrollTop + wheel.offsetHeight / 2;

  items.forEach(item => {
    const itemTop = item.offsetTop;
    const distance = Math.abs(itemTop + itemHeight / 2 - wheelCenter);

    if (distance < minDistance) {
      minDistance = distance;
      closestItem = item;
    }
  });

  if (closestItem) {
    selectTimeItem(wheel, closestItem);
  }
}

let hourScrollTimeout = null;
let minuteScrollTimeout = null;

document.getElementById('hour-wheel').addEventListener('scroll', () => {
  const wheel = document.getElementById('hour-wheel');
  handleWheelScroll(wheel);

  if (hourScrollTimeout) clearTimeout(hourScrollTimeout);
  hourScrollTimeout = setTimeout(() => {
    snapToNearestItem(wheel);
  }, 100);
});

document.getElementById('minute-wheel').addEventListener('scroll', () => {
  const wheel = document.getElementById('minute-wheel');
  handleWheelScroll(wheel);

  if (minuteScrollTimeout) clearTimeout(minuteScrollTimeout);
  minuteScrollTimeout = setTimeout(() => {
    snapToNearestItem(wheel);
  }, 100);
});

function snapToNearestItem(wheel) {
  const items = wheel.querySelectorAll('.wheel-item');
  let closestItem = null;
  let minDistance = Infinity;
  const itemHeight = 40;
  const wheelCenter = wheel.scrollTop + wheel.offsetHeight / 2;

  items.forEach(item => {
    const itemTop = item.offsetTop;
    const distance = Math.abs(itemTop + itemHeight / 2 - wheelCenter);

    if (distance < minDistance) {
      minDistance = distance;
      closestItem = item;
    }
  });

  if (closestItem) {
    wheel.scrollTo({
      top: closestItem.offsetTop - wheel.offsetHeight / 2 + itemHeight / 2,
      behavior: 'smooth'
    });
    selectTimeItem(wheel, closestItem);
  }
}

// 触摸事件支持
let touchStartY = 0;
let touchCurrentY = 0;
let currentWheel = null;

function handleTouchStart(e) {
  touchStartY = e.touches[0].clientY;
  touchCurrentY = touchStartY;
  currentWheel = e.currentTarget;
}

function handleTouchMove(e) {
  if (!currentWheel) return;
  e.preventDefault();

  touchCurrentY = e.touches[0].clientY;
  const deltaY = touchStartY - touchCurrentY;

  currentWheel.scrollTop += deltaY;
  touchStartY = touchCurrentY;

  handleWheelScroll(currentWheel);
}

function handleTouchEnd() {
  if (currentWheel) {
    snapToNearestItem(currentWheel);
    currentWheel = null;
  }
}

document.getElementById('hour-wheel').addEventListener('touchstart', handleTouchStart, { passive: false });
document.getElementById('hour-wheel').addEventListener('touchmove', handleTouchMove, { passive: false });
document.getElementById('hour-wheel').addEventListener('touchend', handleTouchEnd);

document.getElementById('minute-wheel').addEventListener('touchstart', handleTouchStart, { passive: false });
document.getElementById('minute-wheel').addEventListener('touchmove', handleTouchMove, { passive: false });
document.getElementById('minute-wheel').addEventListener('touchend', handleTouchEnd);

// 时间选择器取消和确定按钮
document.getElementById('time-picker-cancel').addEventListener('click', hideTimePicker);

document.getElementById('time-picker-overlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('time-picker-overlay')) {
    hideTimePicker();
  }
});

document.getElementById('time-picker-confirm').addEventListener('click', () => {
  if (!currentTimePickerBtn) return;

  const hour = document.getElementById('hour-wheel').querySelector('.wheel-item.active')?.textContent || '09';
  const minute = document.getElementById('minute-wheel').querySelector('.wheel-item.active')?.textContent || '00';

  currentTimePickerBtn.textContent = `${hour}:${minute}`;
  hideTimePicker();
});

// localStorage 操作
const STORAGE_KEY = 'userAlbums';

function getAlbums() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return [];

  const albums = JSON.parse(data);
  return albums.map(album => ({
    description: '',
    isPublic: true,
    isShared: false,
    items: [],
    ...album,
    items: album.items ? album.items.map(item => ({
      lastNotifiedAt: null,
      ...item
    })) : []
  }));
}

function saveAlbums(albums) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(albums));
}

function createAlbum(name, description, isPublic, isShared, reminderEnabled, reminderDays, reminderTime) {
  const albums = getAlbums();
  const newAlbum = {
    id: Date.now().toString(),
    name: name,
    description: description || '',
    isPublic: isPublic !== undefined ? isPublic : true,
    isShared: isShared !== undefined ? isShared : false,
    reminderEnabled: reminderEnabled,
    reminderDays: parseInt(reminderDays) || 7,
    reminderTime: reminderTime || '09:00',
    createdAt: new Date().toISOString()
  };
  albums.push(newAlbum);
  saveAlbums(albums);
  return newAlbum;
}

function updateAlbum(id, name, description, isPublic, isShared, reminderEnabled, reminderDays, reminderTime) {
  const albums = getAlbums();
  const index = albums.findIndex(album => album.id === id);
  if (index !== -1) {
    albums[index] = {
      ...albums[index],
      name: name,
      description: description || '',
      isPublic: isPublic !== undefined ? isPublic : true,
      isShared: isShared !== undefined ? isShared : false,
      reminderEnabled: reminderEnabled,
      reminderDays: parseInt(reminderDays) || 7,
      reminderTime: reminderTime || '09:00'
    };
    saveAlbums(albums);
    return albums[index];
  }
  return null;
}

function deleteAlbum(id) {
  const albums = getAlbums();
  const filtered = albums.filter(album => album.id !== id);
  saveAlbums(filtered);
}

function albumNameExists(name, excludeId = null) {
  const albums = getAlbums();
  return albums.some(album => album.name === name && album.id !== excludeId);
}

// 当前选中的专辑
let currentAlbumId = null;

// 渲染专辑列表
const albumListContainer = document.getElementById('album-list-container');

function renderAlbumList() {
  const albums = getAlbums();

  if (albums.length === 0) {
    albumListContainer.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">暂无专辑</p>';
    return;
  }

  albumListContainer.innerHTML = albums.map(album => `
    <div class="album-item-container" data-album-id="${album.id}">
      <div class="album-item-header">
        <div class="album-item-title-row">
          <span class="album-item-title">${album.name}</span>
          ${album.reminderEnabled ? '<svg class="reminder-bell" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>' : ''}
        </div>
        <div class="album-item-actions">
          ${!album.isPublic ? '<svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>' : ''}
          <button class="album-item-delete" data-album-id="${album.id}">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="album-item-grid">
        <div class="album-item-placeholder"></div>
        <div class="album-item-placeholder"></div>
        <div class="album-item-placeholder"></div>
      </div>
    </div>
  `).join('');

  // 添加点击事件
  document.querySelectorAll('.album-item-container').forEach(container => {
    container.addEventListener('click', (e) => {
      if (!e.target.closest('.album-item-delete')) {
        const albumId = container.dataset.albumId;
        openAlbumDetail(albumId);
      }
    });
  });

  // 添加删除事件
  document.querySelectorAll('.album-item-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const albumId = btn.dataset.albumId;
      const albumToDelete = getAlbums().find(a => a.id === albumId);
      const albumName = albumToDelete ? albumToDelete.name : '该专辑';
      showConfirm('确认删除', `确定删除专辑「${albumName}」吗？`, () => {
        deleteAlbum(albumId);
        renderAlbumList();
        updateAlbumCount();
      });
    });
  });
}

function updateAlbumCount() {
  const albums = getAlbums();
  const albumBtn = document.querySelector('.sub-tab-btn[data-subtab="albums"]');
  if (albumBtn) {
    albumBtn.textContent = `专辑 ${albums.length}`;
  }
}

function openAlbumDetail(albumId) {
  currentAlbumId = albumId;
  const albums = getAlbums();
  const album = albums.find(a => a.id === albumId);

  if (album) {
    document.querySelector('.album-detail-title').textContent = album.name;
    document.querySelector('.album-detail-desc').textContent = album.description || '暂无简介';
  }

  showPage(albumDetailPage);
  renderCollectionList();
}

function resetNewAlbumForm() {
  const newAlbumInputs = document.querySelectorAll('.new-album-input');

  if (newAlbumInputs.length > 0) {
    newAlbumInputs[0].value = '';
  }
  if (newAlbumInputs.length > 1) {
    newAlbumInputs[1].value = '';
  }

  if (togglePublic) togglePublic.classList.remove('active');
  if (toggleShare) toggleShare.classList.remove('active');
  if (toggleReminder) toggleReminder.classList.remove('active');
  if (reminderSettings) reminderSettings.style.display = 'none';

  document.getElementById('reminder-days-value').textContent = '7';
  document.getElementById('reminder-time-btn').textContent = '09:00';
}

confirmAlbum.addEventListener('click', () => {
  const titleInput = document.querySelector('.new-album-input[placeholder*="标题"]');
  if (!titleInput) {
    console.error('标题输入框未找到');
    return;
  }

  const name = titleInput.value.trim();

  if (!name) {
    showToast('请输入专辑名称');
    return;
  }

  if (name.length > 12) {
    showToast('专辑名称不能超过12个字符');
    return;
  }

  if (albumNameExists(name)) {
    showToast('专辑名称已存在');
    return;
  }

  const descInputs = document.querySelectorAll('.new-album-input');
  const description = descInputs.length > 1 ? descInputs[1].value.trim() : '';

  const togglePublic = document.getElementById('toggle-public');
  const isPublic = togglePublic && togglePublic.classList.contains('active');

  const toggleShare = document.getElementById('toggle-share');
  const isShared = toggleShare && toggleShare.classList.contains('active');

  const reminderEnabled = toggleReminder && toggleReminder.classList.contains('active');
  const reminderDaysValue = document.getElementById('reminder-days-value');
  const reminderDays = reminderDaysValue ? reminderDaysValue.textContent : '7';
  const reminderTimeBtn = document.getElementById('reminder-time-btn');
  const reminderTime = reminderTimeBtn ? reminderTimeBtn.textContent : '09:00';

  createAlbum(name, description, isPublic, isShared, reminderEnabled, reminderDays, reminderTime);
  renderAlbumList();
  updateAlbumCount();
  resetNewAlbumForm();
  showPage(profilePage);
});

function loadAlbumForEdit() {
  if (!currentAlbumId) return;

  const albums = getAlbums();
  const album = albums.find(a => a.id === currentAlbumId);

  if (album) {
    document.querySelector('.edit-input[value="拼豆"]')?.removeAttribute('value');
    document.querySelectorAll('.edit-input')[0].value = album.name;
    document.querySelectorAll('.edit-input')[1].value = album.description || '暂无简介';

    const editTogglePublic = document.getElementById('edit-toggle-public');
    if (editTogglePublic) {
      editTogglePublic.classList.toggle('active', album.isPublic);
    }

    const editToggleShare = document.getElementById('edit-toggle-share');
    if (editToggleShare) {
      editToggleShare.classList.toggle('active', album.isShared);
    }

    editToggleReminder.classList.toggle('active', album.reminderEnabled);
    editReminderSettings.style.display = album.reminderEnabled ? 'block' : 'none';
    document.getElementById('edit-reminder-days-value').textContent = album.reminderDays.toString();
    document.getElementById('edit-reminder-time-btn').textContent = album.reminderTime;
  }
}

function saveAlbumChanges() {
  if (!currentAlbumId) return;

  const titleInput = document.querySelectorAll('.edit-input')[0];
  const name = titleInput.value.trim();

  if (!name) {
    showToast('请输入专辑名称');
    return;
  }

  if (name.length > 12) {
    showToast('专辑名称不能超过12个字符');
    return;
  }

  if (albumNameExists(name, currentAlbumId)) {
    showToast('专辑名称已存在');
    return;
  }

  const descInput = document.querySelectorAll('.edit-input')[1];
  const description = descInput ? descInput.value.trim() : '';

  const editTogglePublic = document.getElementById('edit-toggle-public');
  const isPublic = editTogglePublic && editTogglePublic.classList.contains('active');

  const editToggleShare = document.getElementById('edit-toggle-share');
  const isShared = editToggleShare && editToggleShare.classList.contains('active');

  const reminderEnabled = editToggleReminder.classList.contains('active');
  const reminderDaysValue = document.getElementById('edit-reminder-days-value');
  const reminderDays = reminderDaysValue ? reminderDaysValue.textContent : '7';
  const reminderTimeBtn = document.getElementById('edit-reminder-time-btn');
  const reminderTime = reminderTimeBtn ? reminderTimeBtn.textContent : '09:00';

  updateAlbum(currentAlbumId, name, description, isPublic, isShared, reminderEnabled, reminderDays, reminderTime);
  renderAlbumList();

  const updatedAlbum = getAlbums().find(a => a.id === currentAlbumId);
  if (updatedAlbum) {
    document.querySelector('.album-detail-title').textContent = updatedAlbum.name;
    document.querySelector('.album-detail-desc').textContent = updatedAlbum.description || '暂无简介';
  }

  showPage(albumDetailPage);
}

function deleteCurrentAlbum() {
  if (!currentAlbumId) return;

  const albumToDelete = getAlbums().find(a => a.id === currentAlbumId);
  const albumName = albumToDelete ? albumToDelete.name : '该专辑';

  showConfirm('确认删除', `确定删除专辑「${albumName}」吗？`, () => {
    deleteAlbum(currentAlbumId);
    currentAlbumId = null;
    renderAlbumList();
    updateAlbumCount();
    showPage(profilePage);
  });
}

// 收藏内容管理
let editingCollectionId = null;

function renderCollectionList() {
  const collectionList = document.getElementById('collection-list');
  if (!collectionList || !currentAlbumId) return;

  const albums = getAlbums();
  const album = albums.find(a => a.id === currentAlbumId);

  if (!album) {
    collectionList.innerHTML = '';
    return;
  }

  const items = album.items || [];

  if (items.length === 0) {
    collectionList.innerHTML = `
      <div style="text-align: center; padding: 40px 0;">
        <p style="color: #999; margin-bottom: 20px;">该专辑还没收藏任何内容</p>
      </div>
    `;
    return;
  }

  collectionList.innerHTML = items.map(item => `
    <div class="collection-item" data-id="${item.id}">
      <div class="collection-item-header">
        <div class="collection-item-title">${escapeHtml(item.title)}</div>
        <div class="collection-item-actions">
          <button class="collection-action-btn edit-btn" data-id="${item.id}">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
            </svg>
          </button>
          <button class="collection-action-btn delete-btn" data-id="${item.id}">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="collection-item-date">${formatDate(item.collectedAt)}</div>
      ${item.url ? `<div class="collection-item-url" data-url="${escapeHtml(item.url)}">${escapeHtml(item.url)}</div>` : ''}
    </div>
  `).join('');
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function openCollectionForm(isEdit = false) {
  const overlay = document.getElementById('collection-form-overlay');
  const title = document.getElementById('collection-form-title');
  const titleInput = document.getElementById('collection-title');
  const urlInput = document.getElementById('collection-url');

  if (!overlay) return;

  if (isEdit && editingCollectionId) {
    const albums = getAlbums();
    const album = albums.find(a => a.id === currentAlbumId);
    const item = album?.items?.find(i => i.id === editingCollectionId);

    if (item) {
      title.textContent = '编辑收藏';
      titleInput.value = item.title;
      urlInput.value = item.url || '';
    }
  } else {
    title.textContent = '添加收藏';
    titleInput.value = '';
    urlInput.value = '';
    editingCollectionId = null;
  }

  overlay.style.display = 'flex';
}

function closeCollectionForm() {
  const overlay = document.getElementById('collection-form-overlay');
  if (overlay) {
    overlay.style.display = 'none';
  }
  editingCollectionId = null;
}

function saveCollection() {
  const titleInput = document.getElementById('collection-title');
  const urlInput = document.getElementById('collection-url');

  if (!titleInput || !titleInput.value.trim()) {
    showToast('请输入标题');
    return;
  }

  const albums = getAlbums();
  const albumIndex = albums.findIndex(a => a.id === currentAlbumId);

  if (albumIndex === -1) return;

  const title = titleInput.value.trim();
  const url = urlInput.value.trim();

  if (editingCollectionId) {
    // 编辑模式
    const itemIndex = albums[albumIndex].items.findIndex(i => i.id === editingCollectionId);
    if (itemIndex !== -1) {
      albums[albumIndex].items[itemIndex].title = title;
      albums[albumIndex].items[itemIndex].url = url;
    }
  } else {
    // 添加模式
    const newItem = {
      id: Date.now().toString(),
      title: title,
      url: url,
      collectedAt: new Date().toISOString()
    };

    if (!albums[albumIndex].items) {
      albums[albumIndex].items = [];
    }
    albums[albumIndex].items.unshift(newItem);
  }

  saveAlbums(albums);
  renderCollectionList();
  closeCollectionForm();
  showToast(editingCollectionId ? '修改成功' : '添加成功');
}

function confirmDeleteCollection(itemId) {
  const albums = getAlbums();
  const album = albums.find(a => a.id === currentAlbumId);
  const item = album?.items?.find(i => i.id === itemId);

  if (!item) return;

  showConfirm('确认删除', `确定删除「${item.title}」吗？`, () => {
    deleteCollection(itemId);
  });
}

function deleteCollection(itemId) {
  const albums = getAlbums();
  const albumIndex = albums.findIndex(a => a.id === currentAlbumId);

  if (albumIndex === -1) return;

  albums[albumIndex].items = albums[albumIndex].items.filter(i => i.id !== itemId);
  saveAlbums(albums);
  renderCollectionList();
  showToast('删除成功');
}

// 添加收藏内容管理的事件监听器
const addCollectionBtn = document.getElementById('add-collection-btn');
if (addCollectionBtn) {
  addCollectionBtn.addEventListener('click', () => {
    openCollectionForm(false);
  });
}

const collectionFormCancel = document.getElementById('collection-form-cancel');
if (collectionFormCancel) {
  collectionFormCancel.addEventListener('click', closeCollectionForm);
}

const collectionFormConfirm = document.getElementById('collection-form-confirm');
if (collectionFormConfirm) {
  collectionFormConfirm.addEventListener('click', saveCollection);
}

const collectionFormOverlay = document.getElementById('collection-form-overlay');
if (collectionFormOverlay) {
  collectionFormOverlay.addEventListener('click', (e) => {
    if (e.target === collectionFormOverlay) {
      closeCollectionForm();
    }
  });
}

// 收藏列表事件委托
const collectionList = document.getElementById('collection-list');
if (collectionList) {
  collectionList.addEventListener('click', (e) => {
    const editBtn = e.target.closest('.edit-btn');
    const deleteBtn = e.target.closest('.delete-btn');
    const urlLink = e.target.closest('.collection-item-url');

    if (editBtn) {
      const itemId = editBtn.dataset.id;
      editingCollectionId = itemId;
      openCollectionForm(true);
    } else if (deleteBtn) {
      const itemId = deleteBtn.dataset.id;
      confirmDeleteCollection(itemId);
    } else if (urlLink) {
      const url = urlLink.dataset.url;
      if (url) {
        window.open(url, '_blank');
      }
    }
  });
}

renderAlbumList();
updateAlbumCount();
initReminderSystem();
});
