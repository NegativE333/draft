document.addEventListener('DOMContentLoaded', () => {
  // ELEMENTS
  const editor = document.getElementById('editor');
  const tabList = document.getElementById('tabList');
  const btnNewTab = document.getElementById('btnNewTab');
  const currentTabTitle = document.getElementById('currentTabTitle');
  const saveStatus = document.getElementById('saveStatus');
  const charCountEl = document.getElementById('charCount');
  const btnTheme = document.getElementById('btnTheme');

  // STATE
  let drafts = [];
  let activeIndex = 0;
  let typingTimer;
  let isLightTheme = false;
  let editingTitleIndex = null;

  // --- 1. INITIALIZATION ---
  chrome.storage.local.get(['draftsWorkspace', 'theme'], (res) => {
    if (res.draftsWorkspace && res.draftsWorkspace.length > 0) {
      drafts = res.draftsWorkspace;
      // Migrate old drafts to new format
      drafts = drafts.map(draft => ({
        id: draft.id || Date.now(),
        title: draft.title || null,
        content: draft.content || '',
        pinned: draft.pinned || false,
        updatedAt: draft.updatedAt || draft.id || Date.now()
      }));
    } else {
      drafts = [{ 
        id: Date.now(), 
        title: null,
        content: '', 
        pinned: false,
        updatedAt: Date.now()
      }];
    }

    if (res.theme === 'light') {
      document.body.classList.add('light-theme');
      isLightTheme = true;
      btnTheme.classList.add('active');
    }

    sortDrafts();
    renderTabs();
    loadActiveTab();
  });

  // --- 2. EDITOR LOGIC ---
  editor.addEventListener('input', () => {
    saveStatus.textContent = 'Unsaved';
    updateStats();

    if (drafts[activeIndex]) {
      drafts[activeIndex].content = editor.value;
      drafts[activeIndex].updatedAt = Date.now();
    }

    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      saveData();
      saveStatus.textContent = 'Synced';
      updateLastEdited();
    }, 400);
  });

  function saveData() {
    chrome.storage.local.set({ draftsWorkspace: drafts });
  }

  function sortDrafts() {
    drafts.sort((a, b) => {
      // Pinned drafts first
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      // Then by most recently updated
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    // Update activeIndex after sort
    const activeDraft = drafts[activeIndex];
    if (activeDraft) {
      activeIndex = drafts.findIndex(d => d.id === activeDraft.id);
    }
  }

  function updateStats() {
    const text = editor.value;
    const charCount = text.length;
    const wordCount = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
    charCountEl.textContent = `${charCount} chars • ${wordCount} words`;
  }

  // --- 3. TAB MANAGEMENT ---
  function renderTabs() {
    tabList.innerHTML = '';

    drafts.forEach((draft, index) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `tab-item ${index === activeIndex ? 'active' : ''} ${draft.pinned ? 'pinned' : ''}`;
      
      // Star icon for pinned
      if (draft.pinned) {
        const star = document.createElement('span');
        star.className = 'tab-star';
        star.innerHTML = `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
        el.appendChild(star);
      }

      // Tab label (title or fallback)
      const label = document.createElement('span');
      label.className = 'tab-label';
      // Show number for tabs, or first letter of title if exists
      if (draft.title) {
        label.textContent = draft.title.charAt(0).toUpperCase();
      } else {
        label.textContent = index + 1;
      }
      el.appendChild(label);

      el.title = draft.title || `Draft ${index + 1}`;

      el.addEventListener('click', (e) => {
        if (e.target.closest('.tab-star') || e.target.closest('.tab-close')) return;
        activeIndex = index;
        renderTabs();
        loadActiveTab();
      });

      // Star toggle - always add star element, show/hide based on pinned state
      const starEl = el.querySelector('.tab-star');
      if (starEl) {
        starEl.addEventListener('click', (e) => {
          e.stopPropagation();
          togglePin(index);
        });
      }
      
      // Add hover star for unpinned tabs
      if (!draft.pinned) {
        const starHover = document.createElement('span');
        starHover.className = 'tab-star-hover';
        starHover.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
        starHover.addEventListener('click', (e) => {
          e.stopPropagation();
          togglePin(index);
        });
        el.appendChild(starHover);
      }

      if (drafts.length > 1) {
        const close = document.createElement('span');
        close.className = 'tab-close';
        close.textContent = '×';
        close.addEventListener('click', (e) => {
          e.stopPropagation();
          if (draft.pinned) {
            if (confirm('Delete pinned draft?')) {
              deleteTab(index);
            }
          } else {
            deleteTab(index);
          }
        });
        el.appendChild(close);
      }

      tabList.appendChild(el);
    });
  }

  function togglePin(index) {
    drafts[index].pinned = !drafts[index].pinned;
    sortDrafts();
    saveData();
    renderTabs();
    loadActiveTab();
  }

  function loadActiveTab() {
    const draft = drafts[activeIndex];
    if (!draft) return;
    
    editor.value = draft.content || '';
    const displayTitle = draft.title || `Draft ${activeIndex + 1}`;
    currentTabTitle.textContent = displayTitle;
    currentTabTitle.dataset.draftId = draft.id;
    updateStats();
    updateLastEdited();
    editor.focus();
  }

  function updateLastEdited() {
    const draft = drafts[activeIndex];
    if (!draft) return;
    
    const now = Date.now();
    const updatedAt = draft.updatedAt || draft.id || now;
    const diff = now - updatedAt;
    
    let timeText = '';
    if (diff < 60000) {
      timeText = 'just now';
    } else if (diff < 3600000) {
      const mins = Math.floor(diff / 60000);
      timeText = `${mins}m ago`;
    } else if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000);
      timeText = `${hours}h ago`;
    } else {
      const days = Math.floor(diff / 86400000);
      timeText = `${days}d ago`;
    }
    
    const timeEl = document.getElementById('lastEdited');
    if (timeEl) {
      timeEl.textContent = timeText;
      timeEl.title = new Date(updatedAt).toLocaleString();
    }
  }

  btnNewTab.addEventListener('click', () => {
    const newDraft = { 
      id: Date.now(), 
      title: null,
      content: '', 
      pinned: false,
      updatedAt: Date.now()
    };
    drafts.push(newDraft);
    sortDrafts();
    activeIndex = drafts.findIndex(d => d.id === newDraft.id);
    saveData();
    renderTabs();
    loadActiveTab();
  });

  function deleteTab(index) {
    const deletedId = drafts[index].id;
    drafts.splice(index, 1);

    if (activeIndex >= drafts.length) activeIndex = drafts.length - 1;
    if (activeIndex < 0) activeIndex = 0;

    if (drafts.length === 0) {
      drafts = [{ 
        id: Date.now(), 
        title: null,
        content: '', 
        pinned: false,
        updatedAt: Date.now()
      }];
      activeIndex = 0;
    } else {
      // Update activeIndex to point to correct draft after deletion
      const currentDraft = drafts[activeIndex];
      if (currentDraft) {
        activeIndex = drafts.findIndex(d => d.id === currentDraft.id);
      }
    }

    saveData();
    renderTabs();
    loadActiveTab();
    saveStatus.textContent = 'Tab deleted';
    setTimeout(() => (saveStatus.textContent = 'Synced'), 1200);
  }

  // --- 4. FOOTER TOOLS ---
  document.getElementById('btnFormat').addEventListener('click', () => {
    try {
      const obj = JSON.parse(editor.value);
      editor.value = JSON.stringify(obj, null, 2);
      if (drafts[activeIndex]) {
        drafts[activeIndex].content = editor.value;
        drafts[activeIndex].updatedAt = Date.now();
      }
      saveData();
      updateStats();
      updateLastEdited();
      saveStatus.textContent = 'Formatted';
      setTimeout(() => (saveStatus.textContent = 'Synced'), 1000);
    } catch (e) {
      saveStatus.textContent = 'Invalid JSON';
      setTimeout(() => (saveStatus.textContent = 'Synced'), 1500);
    }
  });

  document.getElementById('btnCopy').addEventListener('click', () => {
    navigator.clipboard.writeText(editor.value || '');
    saveStatus.textContent = 'Copied';
    setTimeout(() => (saveStatus.textContent = 'Synced'), 1000);
  });

  document.getElementById('btnClear').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();

    clearTimeout(typingTimer);
    editor.value = '';

    if (drafts[activeIndex]) {
      drafts[activeIndex].content = '';
      drafts[activeIndex].updatedAt = Date.now();
    }

    saveData();
    updateStats();
    updateLastEdited();
    saveStatus.textContent = 'Cleared';
    editor.focus();

    setTimeout(() => {
      saveStatus.textContent = 'Synced';
    }, 1000);
  });

  // --- 5. THEME TOGGLE ---
  btnTheme.addEventListener('click', () => {
    isLightTheme = !isLightTheme;
    if (isLightTheme) {
      document.body.classList.add('light-theme');
      btnTheme.classList.add('active');
      chrome.storage.local.set({ theme: 'light' });
    } else {
      document.body.classList.remove('light-theme');
      btnTheme.classList.remove('active');
      chrome.storage.local.set({ theme: 'dark' });
    }
  });

  // --- 6. TITLE EDITING ---
  currentTabTitle.addEventListener('click', () => {
    if (editingTitleIndex !== null) return;
    
    const draft = drafts[activeIndex];
    if (!draft) return;
    
    editingTitleIndex = activeIndex;
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'title-input';
    input.value = draft.title || '';
    input.maxLength = 30;
    
    // Get the title's position relative to its parent
    const titleRect = currentTabTitle.getBoundingClientRect();
    const parentRect = currentTabTitle.parentElement.getBoundingClientRect();
    const leftOffset = titleRect.left - parentRect.left;
    
    input.style.cssText = `
      position: absolute;
      left: ${leftOffset}px;
      top: 50%;
      transform: translateY(-50%);
      background: var(--bg-panel-soft);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 6px 10px;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-main);
      font-family: var(--font-ui);
      outline: none;
      width: 220px;
      z-index: 100;
    `;
    
    currentTabTitle.style.opacity = '0';
    const lastEdited = document.getElementById('lastEdited');
    if (lastEdited) {
      lastEdited.style.opacity = '0';
    }
    currentTabTitle.parentElement.style.position = 'relative';
    currentTabTitle.parentElement.appendChild(input);
    input.focus();
    input.select();
    
    const finishEdit = () => {
      const newTitle = input.value.trim();
      if (drafts[activeIndex]) {
        drafts[activeIndex].title = newTitle || null;
        drafts[activeIndex].updatedAt = Date.now();
        saveData();
        renderTabs();
        loadActiveTab();
      }
      input.remove();
      currentTabTitle.style.opacity = '1';
      if (lastEdited) {
        lastEdited.style.opacity = '';
      }
      editingTitleIndex = null;
    };
    
    input.addEventListener('blur', finishEdit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        finishEdit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        input.remove();
        currentTabTitle.style.opacity = '1';
        const lastEdited = document.getElementById('lastEdited');
        if (lastEdited) {
          lastEdited.style.opacity = '';
        }
        editingTitleIndex = null;
      }
    });
  });

  // --- 7. KEYBOARD SHORTCUTS (minimal) ---
  document.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLTextAreaElement) {
      // Let native shortcuts work inside textarea
      if (e.key === 'Tab') return;
    }

    // Ctrl/Cmd + N: New tab
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      btnNewTab.click();
    }

    // Ctrl/Cmd + S: Force save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      if (drafts[activeIndex]) {
        drafts[activeIndex].updatedAt = Date.now();
      }
      saveData();
      updateLastEdited();
      saveStatus.textContent = 'Saved';
      setTimeout(() => (saveStatus.textContent = 'Synced'), 800);
    }
  });
});