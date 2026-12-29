(function () {
  const isEmbedded = window.parent !== window;
  document.documentElement.dataset.mantaEmbedded = isEmbedded ? 'true' : 'false';

  window.MantaDrawerBridge = {
    sendToHost(type, payload) {
      if (!isEmbedded) return;
      window.parent.postMessage({ source: 'manta-junk-drawer', type, payload }, '*');
    },
    onHostMessage(handler) {
      window.addEventListener('message', (event) => {
        const d = event.data;
        if (!d || d.source !== 'manta-browser') return;
        handler(d);
      });
    }
  };
})();
