import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { supabase } from './src/lib/supabase';

export default defineConfig({
  integrations: [supabase],
  output: 'static',
  trailingSlash: 'never',
  scopedSpecCompiling: false,
  image: {
    remotePatterns: [
      { hostname: 'images.higgs.ai' },
      { hostname: 'static.higgsfield.ai' },
    ],
  },
});
