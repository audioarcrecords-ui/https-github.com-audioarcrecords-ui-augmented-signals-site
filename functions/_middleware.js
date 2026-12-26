// Old installer URLs that other sites still link to. 302, not 301, so browsers
// don't cache the target; point these at the new file on each release.
const MOVED_DOWNLOADS = {
  '/downloads/GlitchInTime-1.0.0-Setup.exe': '/downloads/GlitchInTime-1.1.0-Setup.exe',
};

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === 'augmented-signals.pages.dev') {
    url.hostname = 'augmentedsignals.com';
    return Response.redirect(url.toString(), 301);
  }
  if (Object.hasOwn(MOVED_DOWNLOADS, url.pathname)) {
    url.pathname = MOVED_DOWNLOADS[url.pathname];
    return Response.redirect(url.toString(), 302);
  }
  return next();
}
