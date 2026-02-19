## Draft – Chrome Extension

Draft is a minimal, developer‑focused scratchpad that lives in your browser toolbar. It is designed to be fast, distraction‑free, and genuinely useful every day.

---

## Core Features

- **Multi‑draft tabs**
  - Create, switch, and delete drafts from the sidebar.
  - Per‑draft titles with inline editing (click the title in the header).
  - Pin/star important drafts so they stay at the top.
  - Pinned drafts ask for confirmation before delete.
  - Last‑edited timestamp with relative time (e.g. `just now`, `5m ago`).

- **Editor**
  - Clean, single‑pane editor with no chrome around it.
  - Auto‑save to `chrome.storage` while you type.
  - Theme toggle (dark / light) that persists between sessions.
  - Word‑wrap toggle to switch between wrapped and horizontal scrolling for long lines.

- **Stats**
  - Live **characters** and **lines** count in the footer for the current draft.

---

## Footer Tools

- **Format**
  - Pretty‑prints the current draft as JSON.
  - Updates the stored draft and keeps the cursor inside the editor.

- **Copy**
  - Copies the entire draft to the clipboard.

- **Clear**
  - Clears the current draft, updates storage, and keeps focus on the editor.

---

## Slash Commands

Type these directly in the editor; they are replaced in place and the cursor is moved after the inserted text:

- **`/lorem`** – Inserts 114 characters of lorem ipsum.
- **`/date`** – Inserts the current date (`YYYY-MM-DD`).
- **`/time`** – Inserts the current time (`HH:MM:SS`, 24‑hour).
- **`/now`** or **`/datetime`** – Inserts full timestamp (`YYYY-MM-DD HH:MM:SS`).
- **`/uuid`** – Generates and inserts a UUID v4.
- **`/todo`** – Inserts `// TODO: ` for quick task notes.

---

## Find in Draft

Inline find bar for the active draft:

- **Open**: `Ctrl+F` / `Cmd+F`.
- **Search**:
  - Press **Enter** or click **↓** for next match (wraps around).
  - Press **Shift+Enter** or click **↑** for previous match (wraps around).
- **Close**: press **Esc** or click **×`.
- Works only on the current draft, using the standard textarea selection so the match is highlighted.

---

## Keyboard Shortcuts

- **`Ctrl+N` / `Cmd+N`** – New draft tab.
- **`Ctrl+S` / `Cmd+S`** – Force save current draft immediately.
- **`Ctrl+F` / `Cmd+F`** – Open inline find bar for the current draft.

There is also a **Keyboard Shortcuts** button (`?`) in the header that opens a small modal listing:

- Draft management shortcuts.
- All supported slash commands.

---

## Data Persistence

- All drafts (title, content, pinned flag, timestamps) are stored in `chrome.storage.local` under a single workspace key.
- Auto‑saving ensures you can close the popup or Chrome without losing your notes.

---

## Intended Use

Draft is optimized for:

- Quick JSON fiddling and formatting.
- Temporary notes while coding or debugging.
- Storing useful snippets, curl commands, or TODO lists across sessions.

It intentionally avoids heavy project management features, keeping the experience fast and lightweight.

