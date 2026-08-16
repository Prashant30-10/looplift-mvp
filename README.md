# LoopLift

LoopLift turns authentic restaurant feedback into evidence-backed social campaign choices, keeps publishing under owner control, and measures commercial intent rather than likes alone.

## Run locally

This hackathon MVP is a dependency-free static prototype. Open `index.html` in a modern browser, or serve this folder with any static web server.

## Demo flow

1. Start on **Overview** for Juniper & Co.'s growing “after-work rooftop catch-ups” insight.
2. Open **Campaign Studio** and compare the clear **Best match**, **Reach a new audience**, and **Start a conversation** choices.
3. Upload an owner photo or approve a guest submission; only that authentic, fresh asset can be scheduled.
4. Open **Trust Center** to inspect approved review evidence, owner-approved wording, and blocked claims.
5. In **Performance**, simulate a result for a scheduled campaign and inspect its individual post row.
6. Use **Guest creator upload** to demonstrate attribution, consent, pending review, and owner approval or rejection.

## Product choices

- All content is fictional, synthetic Juniper & Co. demo data.
- The three AI-generated visual assets are clearly labelled private concept previews. They are never eligible for scheduling.
- Asset selection is limited to owner uploads and creator-approved submissions, with 30-day exact-image reuse protection. Near-duplicate detection is deliberately not implemented in this browser-only MVP.
- The recommendation exposes its approved-review evidence, goal priority, tone/image fit, and recorded outcome signal.

## Roles and data

The MVP uses one product with two distinct interface modes, not two unrelated apps:

- **Owner workspace:** restaurant setup, simulated social connections, review moderation, asset approval, campaigns, queue, trust, and performance.
- **Guest creator portal:** an upload form and a “My image dashboard” scoped to the fixed Maya demo profile.

This is a static prototype, so it does not implement sign-in or server-side authorization. Shared MVP state is stored in the browser’s local storage, enabling a guest submission to appear in another browser tab after a refresh or storage event.

Review insights use three visible synthetic sample reviews for Juniper & Co.; these represent a larger fictional demo pattern. No third-party review data was used or committed. The precise source and restrictions are documented in `DATA_USAGE.md`.

## Optional LLM creative generation

LoopLift now has a hybrid creative path. Its browser-side scoring, asset eligibility, freshness rule, owner approval rule, and prohibited-word check remain deterministic. The LLM is used only to create three caption/hashtag/visual-direction drafts from a constrained campaign brief.

The brief sends only the selected campaign, configured goal weights, tone contract, approved **review themes** (not review text), eligible asset tags (not image bytes), offer, channel, CTA, and public-content guardrails. The API and browser both validate the returned drafts. Any prohibited word, unsupported promotional claim, altered CTA, malformed hashtag set, or incomplete response is rejected; the deterministic template stays active. An AI draft is visibly marked as an owner-review draft and still cannot be scheduled without an approved, fresh authentic image.

### Deploy the creative endpoint

`api/generate-campaign.js` is a dependency-free Node serverless function compatible with Vercel’s `api/` convention. Deploy this repository to a serverless host, then set these server-side environment variables from `.env.example`:

- `OPENAI_API_KEY` — required and never exposed to the browser.
- `OPENAI_MODEL` — optional; defaults to `gpt-5.6-luna` for cost-conscious creative generation.
- `ALLOWED_ORIGIN` — set to the exact static-site origin when the frontend is hosted separately, for example `https://prashant30-10.github.io`.

The included `creative-config.js` automatically sends the GitHub Pages frontend to the deployed Vercel endpoint and lets the Vercel frontend use its same-origin function. To use another API host, set `window.LOOPLIFT_CREATIVE_ENDPOINT` before `app.js` loads.

The endpoint uses the OpenAI Responses API with strict JSON-schema output. Keep the key in a server environment variable: API keys must not be exposed in browser code. See the official [OpenAI API quickstart](https://platform.openai.com/docs/quickstart/make-your-first-api-request) and [API key guidance](https://platform.openai.com/docs/api-reference/introduction?lang=node.js).

## AI concept image policy

`assets/ai-rooftop-concept.png`, `assets/ai-coffee-concept.png`, and `assets/ai-celebration-concept.png` were generated with OpenAI's built-in image generation tool for the MVP. They are shown only as **AI concept visuals · demo only** and are not eligible for customer-facing publishing or scheduling. They must be replaced by restaurant-owned or creator-approved imagery before production use.

See [DATA_USAGE.md](DATA_USAGE.md) for source policy and [docs/demo-script.md](docs/demo-script.md) for the presentation narrative.

## Submission materials

- [One-page summary (PDF)](output/pdf/looplift-one-page-summary.pdf)
- [Submission form copy](submission/submission-details.md)

The repository includes a GitHub Pages workflow. Once the repository is public and GitHub Pages is enabled with **GitHub Actions** as its source, the same static app and PDF are publicly reachable from the Pages URL.
