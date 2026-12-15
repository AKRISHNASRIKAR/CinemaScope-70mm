// node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";

import { classify, mayPreview, mayUseTmdb } from "../shared/bots.mjs";

const as = (ua) => new Request("https://cscope.test/", { headers: ua === null ? {} : { "User-Agent": ua } });

const UA = {
  reflectionbot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Reflectionbot/1.0; +https://reflection.ai/bot)",
  gptbot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot",
  claudebot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
  curl: "curl/8.7.1",
  python: "python-requests/2.32.3",
  googlebot: "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  bingbot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/140.0 Safari/537.36",
  whatsapp: "WhatsApp/2.23.20.0",
  slack: "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
  discord: "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
  apple: "facebookexternalhit/1.1 Facebot Twitterbot/1.0",
  chrome: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  lineApp: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.1.0",
  instagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0",
  cubotPhone: "Mozilla/5.0 (Linux; Android 12; Cubot X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36",
};

test("AI crawlers, scripts and empty agents are bots", () => {
  for (const key of ["reflectionbot", "gptbot", "claudebot", "curl", "python"]) assert.equal(classify(as(UA[key])), "bot", key);
  assert.equal(classify(as(null)), "bot");
  for (const key of ["reflectionbot", "curl"]) {
    assert.equal(mayUseTmdb(as(UA[key])), false, key);
    assert.equal(mayPreview(as(UA[key])), false, key);
  }
});

test("search engines may render and preview", () => {
  for (const key of ["googlebot", "bingbot"]) {
    assert.equal(classify(as(UA[key])), "search", key);
    assert.ok(mayUseTmdb(as(UA[key])) && mayPreview(as(UA[key])), key);
  }
});

test("link-preview fetchers get previews", () => {
  for (const key of ["whatsapp", "slack", "discord", "apple"]) {
    assert.equal(classify(as(UA[key])), "preview", key);
    assert.ok(mayPreview(as(UA[key])), key);
  }
});

test("people's browsers, including in-app ones, are browsers", () => {
  for (const key of ["chrome", "iphone", "lineApp", "instagram", "cubotPhone"]) {
    assert.equal(classify(as(UA[key])), "browser", key);
    assert.ok(mayUseTmdb(as(UA[key])), key);
  }
});
