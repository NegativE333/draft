// background.js
// Enables the "Click Icon -> Open Panel" behavior
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));