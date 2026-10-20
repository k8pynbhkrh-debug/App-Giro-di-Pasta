export function bindExportEvents(options) {
  const {
    dom,
    actions
  } = options;

  const {
    exportModalEl,
    exportShoppingBtn,
    exportWhatsappBtn,
    exportClipboardBtn,
    closeExportModalBtn,
    exportRecipesWhatsappBtn,
    exportRecipesClipboardBtn
  } = dom;

  const {
    copyTextToClipboard,
    getRecipeRecapExportText,
    getShoppingExportText,
    showStatus
  } = actions;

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
