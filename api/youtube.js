/*
  Dernières vidéos de la chaîne YouTube du Merkez Salsabil.
  Lit le flux public de la chaîne (sans clé d'API) et renvoie les vidéos en JSON.
  Vercel garde la réponse en cache 30 minutes : la page reste rapide et se met à jour seule.
*/
const CHANNEL_ID = "UCghLzxq61RAmLuOGGbfWQww";
const FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL_ID;
const LIMIT = 6;

function decode(text) {
  return String(text || "")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, function (_, code) { return String.fromCharCode(Number(code)); })
    .replace(/&amp;/g, "&")
    .trim();
}

function pick(block, pattern) {
  const match = block.match(pattern);
  return match ? match[1] : "";
}

function parse(xml) {
  const entries = xml.split("<entry>").slice(1);
  return entries.slice(0, LIMIT).map(function (entry) {
    const id = pick(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    const link = pick(entry, /<link rel="alternate" href="([^"]+)"/);
    return {
      id: id,
      title: decode(pick(entry, /<title>([\s\S]*?)<\/title>/)),
      published: pick(entry, /<published>([^<]+)<\/published>/),
      url: link || "https://www.youtube.com/watch?v=" + id,
      short: link.indexOf("/shorts/") !== -1
    };
  }).filter(function (video) { return /^[\w-]{6,20}$/.test(video.id); });
}

module.exports = async function handler(req, res) {
  try {
    const response = await fetch(FEED, { headers: { "Accept": "application/atom+xml" } });
    if (!response.ok) throw new Error("YouTube a répondu " + response.status);
    const videos = parse(await response.text());
    res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=86400");
    res.status(200).json({ channel: "https://www.youtube.com/@MerkezSalsabil", videos: videos });
  } catch (error) {
    res.setHeader("Cache-Control", "public, s-maxage=60");
    res.status(502).json({ channel: "https://www.youtube.com/@MerkezSalsabil", videos: [], error: "Flux YouTube indisponible" });
  }
};
