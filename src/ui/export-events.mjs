export function bindExportEvents(options) {
  const {
    dom,
    actions
  } = options;

  const {
    exportModalEl,
    exportShoppingBtn,
    exportShareBtn,
    exportWhatsappBtn,
    exportClipboardBtn,
    closeExportModalBtn,
    exportRecipesWhatsappBtn,
    exportRecipesClipboardBtn
  } = dom;

  const {
    canShareText,
    copyTextToClipboard,
    getRecipeRecapExportText,
    getShoppingExportText,
    shareText,
    showStatus
  } = actions;

  // Teilen-Menü nur anbieten, wo das Gerät es kann (iPhone, iPad, Android, Safari am Mac).
  exportShareBtn.hidden = !canShareText();

  function openExportModal() {
    exportModalEl.classList.add('open');
  }

  function closeExportModal() {
    exportModalEl.classList.remove('open');
  }

  async function copyShoppingToClipboard(text = getShoppingExportText()) {
    return copyTextToClipboard(text);
  }

  function openWhatsappExport() {
    const text = getShoppingExportText();
    if (!text) return;
    const encoded = encodeURIComponent(`Pasta Night Einkaufsliste\n${text}`);
    window.location.href = `whatsapp://send?text=${encoded}`;
  }

  function openRecipeRecapWhatsappExport() {
    const text = getRecipeRecapExportText();
    if (!text) return;
    const encoded = encodeURIComponent(text);
    window.location.href = `whatsapp://send?text=${encoded}`;
  }

  exportShoppingBtn.addEventListener('click', () => {
    openExportModal();
  });

  closeExportModalBtn.addEventListener('click', () => {
    closeExportModal();
  });

  exportShareBtn.addEventListener('click', async () => {
    const text = getShoppingExportText();
    if (!text) return;
    // Überschrift in den Text, weil WhatsApp/iMessage den Titel des Teilen-Menüs verwerfen.
    const result = await shareText(`Pasta Night Einkaufsliste\n${text}`, 'Pasta Night Einkaufsliste');
    if (result === 'shared') {
      closeExportModal();
      return;
    }
    if (result === 'unsupported' || result === 'failed') {
      const ok = await copyShoppingToClipboard(text);
      if (ok) showStatus('Teilen ging nicht – die Einkaufsliste wurde stattdessen kopiert.');
      closeExportModal();
    }
  });

  exportClipboardBtn.addEventListener('click', async () => {
    const ok = await copyShoppingToClipboard();
    if (ok) showStatus('Einkaufsliste wurde in die Zwischenablage kopiert.');
    closeExportModal();
  });

  exportRecipesWhatsappBtn.addEventListener('click', () => {
    openRecipeRecapWhatsappExport();
  });

  exportRecipesClipboardBtn.addEventListener('click', async () => {
    const ok = await copyTextToClipboard(getRecipeRecapExportText());
    if (ok) showStatus('Rezepte wurden in die Zwischenablage kopiert.');
  });

  exportWhatsappBtn.addEventListener('click', () => {
    openWhatsappExport();
    closeExportModal();
  });
}
