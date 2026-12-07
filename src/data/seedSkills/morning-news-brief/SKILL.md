---
name: morning-news-brief
description: "Each morning, finds 3 recent news articles that match the user's work and interests and summarizes each one."
tags: [sample]
---

# Morning News Brief

Use this skill when the user asks for their morning news brief or a quick catch-up on what matters to them.

## Steps

1. Think about what you already know about the user's work, industry, and interests. If you know very little, ask one short question to learn their main topics.
2. Search the web for recent news (ideally from the last 48 hours) on those topics. Pick 3 articles from different, reputable sources. Avoid duplicates and paywalled pages when you can.
3. If your app can, open each article in its own browser tab using your browser tool. If it cannot, just use the links.
4. For each article, write one short paragraph that says what happened and why it matters to this user. Use your own words and do not copy long passages.
5. Under each paragraph, add the article title, the source name, the publication date, and the link.

## Output format

Three numbered entries. Each has a one-paragraph summary, then a line with the title, source, date, and link. End with one sentence naming the single story the user should read first.

## Notes

- Only use real articles you actually found. Never invent links or dates.
- If you cannot find 3 relevant articles, say so and share what you did find.
