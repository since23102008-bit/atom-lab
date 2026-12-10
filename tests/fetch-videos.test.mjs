/** The feed parser must handle the real YouTube Atom shape and refuse junk. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed } from '../scripts/fetch-videos.mjs';

const sample = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
  <title>Atom Lab</title>
  <entry>
    <id>yt:video:AAA111</id>
    <yt:videoId>AAA111</yt:videoId>
    <title>First video</title>
    <published>2026-12-09T19:02:18+00:00</published>
  </entry>
  <entry>
    <id>yt:video:BBB222</id>
    <yt:videoId>BBB222</yt:videoId>
    <title>Second &amp; newer</title>
    <published>2026-12-10T15:00:23+00:00</published>
  </entry>
  <entry>
    <yt:videoId>CCC333</yt:videoId>
    <title>Broken entry with no date</title>
  </entry>
</feed>`;

test('parses entries newest first and skips incomplete ones', () => {
  const videos = parseFeed(sample);
  assert.equal(videos.length, 2);
  assert.equal(videos[0].id, 'BBB222');
  assert.equal(videos[1].id, 'AAA111');
  assert.equal(videos[0].url, 'https://www.youtube.com/watch?v=BBB222');
});

test('returns nothing for a feed with no entries', () => {
  assert.deepEqual(parseFeed('<feed></feed>'), []);
});

test('returns nothing for a non-feed body', () => {
  assert.deepEqual(parseFeed('not xml at all'), []);
});
