# Masar (مسار) — project brief for OpenCode

Free Arabic course site teaching Excel data analysis. Owner: Khalid Samy.
Live site: https://masar.masarlearn.workers.dev/ (single Worker `masar` on Cloudflare, free plan).
AI helper Worker: https://masar-ai.masarlearn.workers.dev/ (Cloudflare Workers AI, gemma model).

## Files
- index.html, style.css, app.js, content.js — the site. content.js holds the course content.
- worker/index.js — the AI helper worker source.
- Built bundle is inlined into one Worker script before deploy.

## Content rules (must follow)
- Lesson text in Egyptian Arabic with English technical terms; the same lesson is mirrored in English.
- Say only what is verified. Every video must have a real title, channel and URL (check with YouTube oEmbed). Every Microsoft source must exist and have the right title.
- Video cards use advice wording: "أنصحك بيه لأن..." with no recommender names.
- No mention of Vodafone or any customer data. Never redistribute the Fragrantica dataset; link to Kaggle instead.
- No emdashes. No inflated words. Keep it concrete and step by step.
- Free tools only, no payments, no new accounts.

## Lesson object shape (content.js)
{ id, ready, mins, title:{ar,en}, body:{ar:[...],en:[...]}, quiz:[{q:{ar,en},o:{ar:[],en:[]},a:index,e:{ar,en}}], videos:[{lang,title,url,note:{ar,en},checked}], sources:[{t:{ar,en},url}], exercise:{ar,en} }
Body blocks: ["h", text], ["p", text], ["ol", [items]], ["note", text].

## Course map
l1 Open the data and understand it · l2 Clean the data · l3 Core formulas · l4 Pivot Tables · l5 Charts · l6 Final project report
