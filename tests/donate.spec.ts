import { test, expect } from '@playwright/test';

test.describe('Donate Edge Function Behavior', () => {
  // The edge function only runs on Netlify, so these tests read its source and
  // netlify.toml rather than calling it.
  test('should route /donate, /donate-qr and /support-us to the donate function', async () => {
    const fs = require('fs');
    const path = require('path');
    const netlifyConfig = fs.readFileSync(path.join(__dirname, '..', 'netlify.toml'), 'utf8');

    for (const route of ['/donate', '/donate-qr', '/support-us']) {
      expect(netlifyConfig).toContain(`[[edge_functions]]\n  path = "${route}"\n  function = "donate"`);
    }
  });

  test('should verify donate.js function exists and has correct structure', async () => {
    const fs = require('fs');
    const path = require('path');
    
    const donateJsPath = path.join(__dirname, '..', 'netlify', 'edge-functions', 'donate.js');
    const donateJsContent = fs.readFileSync(donateJsPath, 'utf8');
    
    // A UTM source per path
    expect(donateJsContent).toContain('url.pathname === \'/donate-qr\'');
    expect(donateJsContent).toContain('url.pathname === \'/support-us\'');
    expect(donateJsContent).toContain('utm_source=qr_code&utm_medium=qr');
    expect(donateJsContent).toContain('utm_source=direct&utm_medium=typed');
    expect(donateJsContent).toContain('utm_source=menu&utm_medium=website');
    expect(donateJsContent).toContain('url: url.href');
    
    // The visitor's own UTM parameters win
    expect(donateJsContent).toContain('hasIncomingUtms');
    expect(donateJsContent).toContain('Using incoming UTM parameters');
  });
});