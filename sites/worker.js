/**
 * Worker entry for hosting the built SPA on Cloudflare.
 * Static files come from dist/ through the ASSETS binding.
 */
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
