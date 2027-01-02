---
layout: analytics
title: Ad Generation
description: Ad Generation Analytics Adapter
modulecode: adgeneration
tcfeu_supported: false
---

## About

The Ad Generation Analytics Adapter reports the auction results of ad units that include an Ad Generation bid request
(the `adgeneration` bidder or one of its aliases), including the results of the other bidders of those ad units.
No account or option is needed. Ad Generation controls the endpoint and the share of ad units that are sent.

Bidder params other than the Ad Generation ad unit ID (`params.id`) are not sent. The adapter does not read user ids,
ad markup or first party data. Ad Generation has no IAB GVL ID: like the Ad Generation bid adapter, the adapter is
registered with the Google Additional Consent provider ID 2567, so under `tcfControl` it runs only when that provider
has consent.

## Example Configuration

```javascript
pbjs.enableAnalytics({
    provider: 'adgeneration'
});
```

## Contact

[ssp-ope@supership.jp](mailto:ssp-ope@supership.jp)
