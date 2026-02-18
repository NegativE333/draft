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

  // --- 1. INITIALIZATION ---
  chrome.storage.local.get(['draftsWorkspace', 'theme'], (res) => {
    if (res.draftsWorkspace && res.draftsWorkspace.length > 0) {
      drafts = res.draftsWorkspace;
    } else {
      drafts = [{ id: Date.now(), content: '' }];
    }

    if (res.theme === 'light') {
      document.body.classList.add('light-theme');
      isLightTheme = true;
      btnTheme.classList.add('active');
    }

    renderTabs();
    loadActiveTab();
  });

  // --- 2. EDITOR LOGIC ---
  editor.addEventListener('input', () => {
    saveStatus.textContent = 'Unsaved';
    updateStats();

    drafts[activeIndex].content = editor.value;

    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      saveData();
      saveStatus.textContent = 'Synced';
    }, 400);
  });

  function saveData() {
    chrome.storage.local.set({ draftsWorkspace: drafts });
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
      el.className = `tab-item ${index === activeIndex ? 'active' : ''}`;
      el.textContent = `D${index + 1}`;
      el.title = `Draft ${index + 1}`;

      el.addEventListener('click', () => {
        activeIndex = index;
        renderTabs();
        loadActiveTab();
      });

      if (drafts.length > 1) {
        const close = document.createElement('span');
        close.className = 'tab-close';
        close.textContent = '×';
        close.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteTab(index);
        });
        el.appendChild(close);
      }

      tabList.appendChild(el);
    });
  }

  function loadActiveTab() {
    editor.value = drafts[activeIndex]?.content || '';
    currentTabTitle.textContent = `Draft ${activeIndex + 1}`;
    updateStats();
    editor.focus();
  }

  btnNewTab.addEventListener('click', () => {
    drafts.push({ id: Date.now(), content: '' });
    activeIndex = drafts.length - 1;
    saveData();
    renderTabs();
    loadActiveTab();
  });

  function deleteTab(index) {
    drafts.splice(index, 1);

    if (activeIndex >= drafts.length) activeIndex = drafts.length - 1;
    if (activeIndex < 0) activeIndex = 0;

    if (drafts.length === 0) {
      drafts = [{ id: Date.now(), content: '' }];
      activeIndex = 0;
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
      drafts[activeIndex].content = editor.value;
      saveData();
      updateStats();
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
    }

    saveData();
    updateStats();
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

  // --- 6. KEYBOARD SHORTCUTS (minimal) ---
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
      saveData();
      saveStatus.textContent = 'Saved';
      setTimeout(() => (saveStatus.textContent = 'Synced'), 800);
    }
  });
});