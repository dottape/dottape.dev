setInterval(() => {
  if (document.visibilityState === 'visible' && document.activeElement === document.body &&
      !window.getSelection()?.toString()) location.reload();
}, 60000);
