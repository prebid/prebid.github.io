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

{% assign example = site.data.prebidjs_examples["integrationExamples/gpt/hello_world_request_hook.html"] %}
{% capture htmlCodePrebid %}
<!-- DO NOT add this script in prod -->
<script src="intercept-banner-not-for-prod.js"></script>
<!-- END -->

<button class="btn btn-primary mb-3" onclick="googletag.cmd.push(function() { googletag.pubads().refresh(); })">Refresh Ad Unit</button>
{{ example.html }}
{% endcapture %}

{% include code/web-example.html id="gpt-request-hook-example" html=htmlCodePrebid js=example.js scripts="pbjs,gpt" %}

This example's code comes from [`integrationExamples/gpt/hello_world_request_hook.html`](https://github.com/prebid/Prebid.js/blob/11.58.0/integrationExamples/gpt/hello_world_request_hook.html) in the Prebid.js repository.

## Integration Notes

- **Hook timeout:** GPT waits for request hooks up to `requestHookTimeoutMs` (default `"auto"`) and passes the active deadline to the hook as `timeoutMs`. Because that deadline starts when GPT calls the hook, waiting for Prebid.js to load spends part of it: cap `pbjs.requestBids({ timeout })` to `Math.min(bidderTimeout, remaining - buffer)`, where `remaining` is `timeoutMs` minus the time spent waiting for Prebid.js, and skip the auction (still calling `pbjs.setTargetingForGPTAsync()` to clear stale `hb_*` keys) when no usable budget remains. Pre-auction waits inside `requestBids` (such as consent, floors fetch, or user ID / RTD `auctionDelay`) run before Prebid's auction timer starts and count against the same GPT deadline. Publishers who want a fixed cap can also set `requestHookTimeoutMs` explicitly via `googletag.setConfig()`. Because GPT's hook timeout also covers the case where Prebid.js fails to load, the page needs no separate failsafe timer.
- **Slot matching:** This example keys `adUnits` by div ID, so the hook maps slots with `slot.getSlotElementId()`. If your `adUnits` are keyed by GPT ad unit path, use `slot.getAdUnitPath()` or the same logic as your [`customGptSlotMatching`](/dev-docs/publisher-api-reference/setConfig.html#customGptSlotMatching) function.
- **Other header bidding wrappers:** The hook runs only when GPT starts an ad request. A wrapper that still uses `disableInitialLoad()` and calls `googletag.pubads().refresh()` after its own auction therefore delays the Prebid auction. Register each wrapper as a GPT request hook so that the auctions run in parallel.
