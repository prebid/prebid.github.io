---
layout: example
title: GPT Request Hook Example
description: GPT Request Hook Example
sidebarType: 1

about:
- Demonstrates Prebid.js with Google Publisher Tag (GPT) using GPT's new <a href="https://developers.google.com/publisher-tag/reference#googletag.PubAdsService.registerRequestHook">registerRequestHook()</a> API (currently experimental)
- Removes the need for <code>disableInitialLoad()</code>, <code>bidsBackHandler</code> wiring, and a failsafe <code>setTimeout()</code>
- Runs a fresh Prebid auction and updates targeting before every GPT ad request, including lazy loading and GPT's automatic refreshes after bfcache restores and heavy ad intervention
- Existing GPT pages can evaluate this flow without retagging through the <a href="/dev-docs/modules/gpt-pre-auction.html#gpt-request-hook-integration">GPT Pre-Auction module's test mode</a>
---

## GPT Request Hook Example

{% capture htmlCodePrebid %}
<!-- DO NOT add this script in prod -->
<script src="intercept-banner-not-for-prod.js"></script>
<!-- END -->

<h5>Div-1</h5>
<button class="btn btn-primary mb-3" onclick="googletag.cmd.push(function() { googletag.pubads().refresh(); })">Refresh Ad Unit</button>
<div id="div-1" style="min-height:250px;">
  <script type="text/javascript">
    googletag.cmd.push(function() {
      googletag.display('div-1');
    });
  </script>
</div>
{% endcapture %}

{% capture jsCode %}
const PREBID_TIMEOUT = 1000;
const TIMEOUT_BUFFER_MS = 100;

const adUnits = [{
  code: 'div-1',
  mediaTypes: {
    banner: {
      sizes: [[300, 250]]
    }
  },
  bids: [{
    bidder: 'msft',
    params: {
      placement_id: 13144370 // placeholder; the test intercept answers this bid, not for prod
    }
  }]
}];

window.pbjs = window.pbjs || {};
pbjs.que = pbjs.que || [];

pbjs.que.push(function() {
  pbjs.addAdUnits(adUnits);
});

window.googletag = window.googletag || {};
googletag.cmd = googletag.cmd || [];

googletag.cmd.push(function() {
  googletag.defineSlot('/19968336/header-bid-tag-1', [[300, 250]], 'div-1')
    .addService(googletag.pubads());

  // Enable single-request mode; requestHookTimeoutMs defaults to 'auto'.
  googletag.setConfig({
    singleRequest: true
  });

  // Run a Prebid auction and apply targeting before every outgoing GPT ad request
  // (initial display, lazy load, or refresh).
  googletag.pubads().registerRequestHook(async ({ slots, timeoutMs }) => {
    // GPT's timeoutMs deadline starts when the hook is called, so waiting for
    // Prebid to load spends part of it.
    const hookStartMs = performance.now();
    await new Promise(resolve => pbjs.que.push(resolve));
    const remainingMs = typeof timeoutMs === 'number'
      ? timeoutMs - (performance.now() - hookStartMs)
      : null;
    // Map requested GPT slots to Prebid adUnit.code values (div IDs here; use
    // slot.getAdUnitPath() or a custom matcher if keyed by GPT ad unit path).
    const adUnitCodes = slots.map(slot => slot.getSlotElementId());
    // Not enough time left for an auction before GPT sends the request anyway.
    // Reset the slots' Prebid targeting to the bids that are still valid, so the
    // request doesn't carry expired or already-used hb_* values.
    if (remainingMs !== null && remainingMs <= TIMEOUT_BUFFER_MS) {
      pbjs.setTargetingForGPTAsync(adUnitCodes);
      return;
    }
    const timeout = remainingMs !== null
      ? Math.max(1, Math.floor(Math.min(PREBID_TIMEOUT, remainingMs - TIMEOUT_BUFFER_MS)))
      : PREBID_TIMEOUT;
    await pbjs.requestBids({
      adUnitCodes,
      timeout
    });
    pbjs.setTargetingForGPTAsync(adUnitCodes);
  }, 'prebid-docs-request-hook');

  googletag.enableServices();
});
{% endcapture %}

{% include code/web-example.html id="gpt-request-hook-example" html=htmlCodePrebid js=jsCode scripts="pbjs,gpt" %}

## Integration Notes

- **Hook timeout:** GPT waits for request hooks up to `requestHookTimeoutMs` (default `"auto"`) and passes the active deadline to the hook as `timeoutMs`. Because that deadline starts when GPT calls the hook, waiting for Prebid.js to load spends part of it: cap `pbjs.requestBids({ timeout })` to `Math.min(bidderTimeout, remaining - buffer)`, where `remaining` is `timeoutMs` minus the time spent waiting for Prebid.js, and skip the auction (still calling `pbjs.setTargetingForGPTAsync()` to clear stale `hb_*` keys) when no usable budget remains. Pre-auction waits inside `requestBids` (such as consent, floors fetch, or user ID / RTD `auctionDelay`) run before Prebid's auction timer starts and count against the same GPT deadline. Publishers who want a fixed cap can also set `requestHookTimeoutMs` explicitly via `googletag.setConfig()`. Because GPT's hook timeout also covers the case where Prebid.js fails to load, the page needs no separate failsafe timer.
- **Slot matching:** This example keys `adUnits` by div ID, so the hook maps slots with `slot.getSlotElementId()`. If your `adUnits` are keyed by GPT ad unit path, use `slot.getAdUnitPath()` or the same logic as your [`customGptSlotMatching`](/dev-docs/publisher-api-reference/setConfig.html#customGptSlotMatching) function.
- **Other header bidding wrappers:** The hook runs only when GPT starts an ad request. A wrapper that still uses `disableInitialLoad()` and calls `googletag.pubads().refresh()` after its own auction therefore delays the Prebid auction. Register each wrapper as a GPT request hook so that the auctions run in parallel.
