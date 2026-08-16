/*
 * GitHub Pages is static, so it uses the deployed Vercel function. The Vercel
 * frontend uses its same-origin function. This file intentionally contains no
 * secret; OPENAI_API_KEY belongs only in the Vercel server environment.
 */
window.LOOPLIFT_CREATIVE_ENDPOINT = window.LOOPLIFT_CREATIVE_ENDPOINT || (
  window.location.hostname === 'prashant30-10.github.io'
    ? 'https://looplift-mvp.vercel.app/api/generate-campaign'
    : '/api/generate-campaign'
);
