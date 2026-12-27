---
layout: internal_api_prebidjs
title: pbjs.registerBidAdapter(adapter, bidderCode, spec)
description: register a bid adapter
sidebarType: 1
---

This function registers a bid adapter for use by Prebid.js from page code, for example a non-open-source adapter that a publisher adds to their page. After calling it, Prebid.js recognizes the bidder code in ad units and everywhere a bidder code can be used.

{: .table .table-bordered .table-striped }

| Param | Scope | Type | Description |
| --- | --- | --- | --- |
| adapter | Required | `null` | Ignored. Pass `null`. |
| bidderCode | Required | `string` | Code to correlate with the bid adapter. Use the same value as `spec.code`. |
| spec | Required | `object` | A bidder spec, the same object a bid adapter module passes to `registerBidder`. See the [bidder adapter guide](/dev-docs/bidder-adaptor.html). |

```javascript
pbjs.registerBidAdapter(null, 'mybidder', spec);
```

See [pbjs.registerBidAdapter](/dev-docs/publisher-api-reference/registerBidAdapter.html) for a complete example.
