/* Public links contain only a quiz identifier and outcome, never quiz answers. */
const resultShare = (() => {
  const params = new URLSearchParams(location.search);
  function clear() {
    const url = new URL(location.href);
    if (!url.searchParams.has('result')) return;
    url.searchParams.delete('result');
    history.replaceState(history.state, '', url);
  }
  async function copy(button, token, anchor = '') {
    const url = new URL(location.pathname, location.origin);
    url.searchParams.set('result', token);
    url.hash = anchor;
    const slot = button.closest('[data-sharing]').querySelector('[data-share-feedback]');
    try {
      await navigator.clipboard.writeText(url.href);
      slot.textContent = 'Result link copied.';
    } catch {
      slot.textContent = '';
      const label = document.createElement('label');
      label.textContent = 'Copy this result link: ';
      const field = document.createElement('input');
      field.type = 'url';
      field.readOnly = true;
      field.value = url.href;
      label.append(field);
      slot.append(label);
      field.focus();
      field.select();
    }
  }
  return {
    token: params.get('result') || '', clear, copy,
    controls: '<div class="share-result" data-sharing><button class="pill secondary" data-share type="button">Copy result link</button><p data-share-feedback role="status"></p></div>',
  };
})();
