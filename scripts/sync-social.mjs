// Pulls the latest posts from Monte Cielo's Instagram account (and, optionally, its Facebook Page)
// through Meta's official APIs, saves the images under public/site/social/ and writes
// src/components/intro/socialFeed.json, which the website's community section reads.
//
// Usage:  npm run sync:social
//
// Tokens are read from the environment or from .env.local (never committed):
//   IG_ACCESS_TOKEN        Instagram API with Instagram Login, long-lived token of the account
//                          (Instagram professional account → Meta app → "Generate token").
//   FB_PAGE_ID             optional, numeric ID of the Facebook Page
//   FB_PAGE_ACCESS_TOKEN   optional, Page access token with pages_read_engagement
//
// A platform without a token keeps the posts from the previous sync. Instagram's image URLs expire
// after a few days, which is why images are downloaded instead of hotlinked.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FEED = path.join(root, 'src/components/intro/socialFeed.json');
const IMAGES = path.join(root, 'public/site/social');
const LIMIT = 9;
const GRAPH = 'v21.0';

async function loadEnvFile() {
  try {
    const text = await fs.readFile(path.join(root, '.env.local'), 'utf8');
    for (const line of text.split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  } catch { /* no .env.local */ }
}

async function getJson(url) {
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw new Error(body.error?.message ?? `HTTP ${res.status}`);
  return body;
}

async function download(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`image HTTP ${res.status}`);
  await fs.writeFile(path.join(IMAGES, file), Buffer.from(await res.arrayBuffer()));
  return `/site/social/${file}`;
}

const tidy = (text = '') => text.replace(/\s+/g, ' ').trim().slice(0, 280);

async function instagram(token) {
  const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
  const { data = [] } = await getJson(`https://graph.instagram.com/${GRAPH}/me/media?fields=${fields}&limit=${LIMIT}&access_token=${encodeURIComponent(token)}`);
  const posts = [];
  for (const item of data) {
    const src = item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url;
    if (!src) continue;
    posts.push({
      id: item.id,
      url: item.permalink,
      caption: tidy(item.caption),
      date: item.timestamp,
      type: item.media_type === 'VIDEO' ? 'video' : item.media_type === 'CAROUSEL_ALBUM' ? 'album' : 'image',
      image: await download(src, `ig-${item.id}.jpg`),
    });
  }
  return posts;
}

async function facebook(pageId, token) {
  const fields = 'id,message,full_picture,permalink_url,created_time';
  const { data = [] } = await getJson(`https://graph.facebook.com/${GRAPH}/${encodeURIComponent(pageId)}/posts?fields=${fields}&limit=${LIMIT}&access_token=${encodeURIComponent(token)}`);
  const posts = [];
  for (const item of data) {
    if (!item.full_picture) continue;
    posts.push({
      id: item.id,
      url: item.permalink_url,
      caption: tidy(item.message),
      date: item.created_time,
      type: 'image',
      image: await download(item.full_picture, `fb-${item.id.replace(/\W/g, '_')}.jpg`),
    });
  }
  return posts;
}

await loadEnvFile();
await fs.mkdir(IMAGES, { recursive: true });
const previous = JSON.parse(await fs.readFile(FEED, 'utf8').catch(() => '{}'));
const feed = { updatedAt: previous.updatedAt ?? null, instagram: previous.instagram ?? [], facebook: previous.facebook ?? [] };
let synced = 0;

if (process.env.IG_ACCESS_TOKEN) {
  feed.instagram = await instagram(process.env.IG_ACCESS_TOKEN);
  console.log(`Instagram: ${feed.instagram.length} posts`);
  synced += 1;
} else {
  console.log('Instagram: skipped (set IG_ACCESS_TOKEN in .env.local)');
}

if (process.env.FB_PAGE_ID && process.env.FB_PAGE_ACCESS_TOKEN) {
  feed.facebook = await facebook(process.env.FB_PAGE_ID, process.env.FB_PAGE_ACCESS_TOKEN);
  console.log(`Facebook: ${feed.facebook.length} posts`);
  synced += 1;
} else {
  console.log('Facebook: skipped (set FB_PAGE_ID and FB_PAGE_ACCESS_TOKEN in .env.local)');
}

if (synced) {
  feed.updatedAt = new Date().toISOString();
  // Drop images of posts that are no longer in the feed.
  const keep = new Set([...feed.instagram, ...feed.facebook].map((p) => path.basename(p.image)));
  for (const file of await fs.readdir(IMAGES)) if (!keep.has(file)) await fs.unlink(path.join(IMAGES, file));
  await fs.writeFile(FEED, `${JSON.stringify(feed, null, 2)}\n`);
  console.log(`Wrote ${path.relative(root, FEED)}`);
}
