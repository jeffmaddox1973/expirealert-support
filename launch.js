// Change this only after Apple approves the app and the public US store listing is verified.
const appStoreUrl = null;
if (appStoreUrl) {
  document.querySelectorAll('[data-launch-link]').forEach(link => {
    link.href = appStoreUrl; link.textContent = 'Download on the App Store';
  });
  document.querySelectorAll('[data-launch-status]').forEach(node => {
    node.textContent = 'Available on the US App Store for iPhone and iPad.';
  });
}
