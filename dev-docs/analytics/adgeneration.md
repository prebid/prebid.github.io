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
ad markup or first party data. Ad Generation has no IAB GVL ID, so under `tcfControl` the adapter does not run on
pages that enforce TCF vendor consent.

`bidViewable` events are sent only when the `bidViewability` or `bidViewabilityIO` module is included and enabled.

## Analytics Options

{: .table .table-bordered .table-striped }
| Name | Scope | Description | Example | Type |
| ------ | ------- | ------------- | --------- | ------ |
| configUrl | optional | URL of the config file (https only). Set it only for testing, as instructed by Ad Generation. | `'https://example.com/test/config-v1.json'` | string |

## Example Configuration

```javascript
pbjs.enableAnalytics({
    provider: 'adgeneration'
});
```

## Contact

[ssp-ope@supership.jp](mailto:ssp-ope@supership.jp)
