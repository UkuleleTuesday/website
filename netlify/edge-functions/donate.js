/**
 * /donate, /donate-qr and /support-us (netlify.toml): a 302 to Buy Me a Coffee
 * that keeps the visitor's UTM parameters, or tags the visit by the path it came
 * through, and records it as a "Donate link opened" Mixpanel event.
 */
export default async (request, context) => {
  const bmcUrl = Deno.env.get('BMC_URL') || 'https://buymeacoffee.com/ukuleletuesday';
  const defaultUtms = Deno.env.get('BMC_DEFAULT_UTMS') || 'utm_source=screen&utm_medium=qr&utm_campaign=donate';

  const url = new URL(request.url);
  console.log(`[donate] Function invoked for URL: ${url.href}`);
  const utmParams = new URLSearchParams();

  let hasIncomingUtms = false;
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  
  for (const key of utmKeys) {
    if (url.searchParams.has(key)) {
      utmParams.set(key, url.searchParams.get(key));
      hasIncomingUtms = true;
    }
  }
  
  // Without UTMs of its own, the path says where the visit came from: the QR
  // code, the site menu, or the address typed in.
  if (!hasIncomingUtms) {
    let pathBasedUtms;
    if (url.pathname === '/donate-qr') {
      pathBasedUtms = 'utm_source=qr_code&utm_medium=qr&utm_campaign=donate';
    } else if (url.pathname === '/support-us') {
      pathBasedUtms = 'utm_source=menu&utm_medium=website&utm_campaign=donate';
    } else {
      pathBasedUtms = 'utm_source=direct&utm_medium=typed&utm_campaign=donate';
    }
    
    const defaults = new URLSearchParams(pathBasedUtms);
    for (const [key, value] of defaults) {
      utmParams.set(key, value);
    }
    console.log(`[donate] No incoming UTM parameters, using path-based defaults for ${url.pathname}: ${pathBasedUtms}`);
  } else {
    console.log(`[donate] Using incoming UTM parameters: ${utmParams.toString()}`);
  }

  const redirectUrl = new URL(bmcUrl);
  for (const [key, value] of utmParams) {
    redirectUrl.searchParams.set(key, value);
  }
  
  console.log(`[donate] Final redirect URL: ${redirectUrl.href}`);

  // Sent from here, to Mixpanel's EU import API: the visitor goes straight on to
  // Buy Me a Coffee, so no page of ours could send it.
  const mixpanelToken = '04eaf7b10f676ae6014416d3bb1486ec';
  const mixpanelEvent = {
    event: 'Donate link opened',
    properties: {
      distinct_id: crypto.randomUUID(),
      time: Date.now(),
      $insert_id: crypto.randomUUID(),
      utm_source: utmParams.get('utm_source'),
      utm_medium: utmParams.get('utm_medium'),
      utm_campaign: utmParams.get('utm_campaign'),
      utm_term: utmParams.get('utm_term'),
      utm_content: utmParams.get('utm_content'),
      user_agent: request.headers.get('user-agent'),
      ip: context.ip,
      referrer: request.headers.get('referer'),
      url: url.href,
    }
  };

  try {
    // The import API takes the project token as the Basic Auth username.
    const authHeader = 'Basic ' + btoa(mixpanelToken + ':');
    
    const mixpanelResponse = await fetch('https://api-eu.mixpanel.com/import?strict=1', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify([mixpanelEvent]),
    });

    if (!mixpanelResponse.ok) {
      console.warn(`[donate] Mixpanel import failed: ${mixpanelResponse.status} ${await mixpanelResponse.text()}`);
    } else {
      console.log(`[donate] Mixpanel event sent successfully: ${mixpanelEvent.event}`);
    }
  } catch (error) {
    // A failed event never stops the redirect.
    console.error(`[donate] Error sending Mixpanel event: ${error.message}`);
  }

  console.log(`[donate] Redirecting to: ${redirectUrl.href}`);
  return Response.redirect(redirectUrl.toString(), 302);
};