const INDEXNOW_KEY = "8f3a9d4e2c1b7a6f5e0d9c8b7a6f5e4d";
const HOST = "nightlantern.in";
const BASE_URL = `https://${HOST}`;

const URL_LIST = [
  `${BASE_URL}/`,
  `${BASE_URL}/about`,
  `${BASE_URL}/safety`,
  `${BASE_URL}/privacy`,
  `${BASE_URL}/terms`,
  `${BASE_URL}/guides`,
  `${BASE_URL}/guides/anonymous-chat-vs-peer-support`,
  `${BASE_URL}/guides/how-to-choose-night-chat`,
  `${BASE_URL}/guides/late-night-loneliness`,
  `${BASE_URL}/guides/safe-omegle-alternative-for-venting`,
  `${BASE_URL}/guides/talk-when-you-cant-sleep-at-2am`,
];

async function main() {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: `${BASE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: URL_LIST,
    }),
  });

  console.log("IndexNow status:", res.status);
  const text = await res.text();
  if (text) console.log("Response:", text);
}

main().catch((err) => {
  console.error("IndexNow failed:", err);
  process.exit(1);
});
