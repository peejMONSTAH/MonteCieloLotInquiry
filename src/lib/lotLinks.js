export function readLotLocation(href = window.location.href) {
  const url = new URL(href);
  return {
    requested: url.searchParams.has('lot'),
    id: (url.searchParams.get('lot') ?? '').trim().toUpperCase(),
    directions: url.searchParams.get('directions') !== '0',
  };
}

export function lotShareUrl(id, href = window.location.href) {
  const url = new URL(href);
  url.search = '';
  url.searchParams.set('lot', id);
  url.searchParams.set('directions', '1');
  url.hash = 'directory';
  return url.href;
}

export function writeLotLocation(id, directions = false, { replace = false } = {}) {
  const url = new URL(window.location.href);
  if (id) {
    url.searchParams.set('lot', id);
    url.searchParams.set('directions', directions ? '1' : '0');
    url.hash = 'directory';
  } else {
    url.searchParams.delete('lot');
    url.searchParams.delete('directions');
  }
  if (url.href !== window.location.href) {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', url.href);
  }
}
