/**
 * Fetch the channel's YouTube RSS feed and write data/videos.json.
 *
 * Runs on a schedule in GitHub Actions. If the feed is unreachable, returns an
 * error, or comes back empty, the existing file is left untouched: the site keeps
 * the last good list rather than showing an empty or invented one.
 *
 * Usage: node scripts/fetch-videos.mjs [--channel UC...] [--out data/videos.json]
 */

import { readFile, writeFile } from 'node:fs/promises';

const CHANNEL_ID = 'UC4RuOvpLJIoo1_zuWb1mIZQ';
const args = process.argv.slice(2);
const argOf = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const channelId = argOf('--channel', CHANNEL_ID);
const outPath = argOf('--out', 'data/videos.json');
const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;

function text(block, tag) {
  const match = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return match ? match[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : '';
}

export function parseFeed(xml) {
  const entries = xml
    .split('<entry>')
    .slice(1)
    .map((chunk) => chunk.split('</entry>')[0]);

  return entries
    .map((block) => {
      const id = text(block, 'yt:videoId');
      const title = text(block, 'title');
      const published = text(block, 'published');
      if (!id || !title || !published) return null;
      return {
        id,
        title,
        published,
        url: `https://www.youtube.com/watch?v=${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.published < b.published ? 1 : -1));
}

async function main() {
  let existing = null;
  try {
    existing = JSON.parse(await readFile(outPath, 'utf8'));
  } catch {
    existing = null;
  }

  let xml;
  try {
    const response = await fetch(FEED, {
      headers: { 'User-Agent': 'atom-lab-site/1.0 (+https://github.com/since23102008-bit/atom-lab)' }
    });
    if (!response.ok) throw new Error(`feed returned ${response.status}`);
    xml = await response.text();
  } catch (error) {
    console.error(`fetch-videos: ${error.message}. Keeping the existing ${outPath}.`);
    process.exit(0);
  }

  const videos = parseFeed(xml);
  if (!videos.length) {
    console.error(`fetch-videos: the feed returned no usable entries. Keeping the existing ${outPath}.`);
    process.exit(0);
  }

  const payload = {
    updatedAt: new Date().toISOString(),
    channelId,
    channelUrl: 'https://www.youtube.com/@AtomLab1',
    feed: FEED,
    videos
  };

  const same = existing && JSON.stringify(existing.videos) === JSON.stringify(videos);
  if (same) {
    console.log(`fetch-videos: no change (${videos.length} videos).`);
    return;
  }

  await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`fetch-videos: wrote ${videos.length} videos to ${outPath}.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
