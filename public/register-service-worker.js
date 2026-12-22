if ('serviceWorker' in navigator) {
  const baseUrl = document.querySelector('base')?.href ?? new URL('./', window.location.href).href;
  const applicationRoot = new URL('./', baseUrl);
  const workerUrl = new URL('service-worker.js', applicationRoot);
  navigator.serviceWorker.register(workerUrl, { scope: applicationRoot.pathname }).catch((error) => {
    console.error('Não foi possível preparar o modo offline do Sherex GYM.', error);
  });
}
