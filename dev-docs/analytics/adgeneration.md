---
layout: analytics
title: Ad Generation
description: Ad Generation Analytics Adapter
modulecode: adgeneration
tcfeu_supported: false
---

## About

The Ad Generation Analytics Adapter (code `adgeneration`) reports the Prebid.js auction results of ad units that
include an Ad Generation bid request (the `adgeneration` bidder or one of its aliases, such as `adg`). For each such
ad unit it reports the result of every bidder, so Ad Generation can compare its results with the other bidders.
Ad units without an Ad Generation bid request are not sent.

Which ad units are sent is decided per Ad Generation bid request, by hashing its `bidId`:

```text
fnv1a32(bidId) % 10000 < round(ratio * 10000)
```

where `fnv1a32` is FNV-1a 32bit over the UTF-8 bytes of `bidId`. The `bidId` is the same value as `imp.id` in the
request sent to Ad Generation, so Ad Generation can reproduce the decision.

Bidder params other than the Ad Generation ad unit ID (`params.id`) are not sent. The adapter does not read user ids,
ad markup or first party data. Ad Generation has no IAB GVL ID, so under `tcfControl` the adapter does not run on
pages that enforce TCF vendor consent.

## Config File

When analytics is enabled, the adapter loads a JSON config file from Ad Generation once per page
(`https://i.socdm.com/sdk/prebid/analytics/config-v1.json` by default). It holds the endpoint, the ratio of Ad
Generation bid requests to send and the batch delay, so Ad Generation can change them, or stop sending with
`ratio: 0`, without a change to the page. If the file cannot be loaded or is invalid, nothing is sent on that page.

## Analytics Options

{: .table .table-bordered .table-striped }
| Name | Scope | Description | Example | Type |
| ------ | ------- | ------------- | --------- | ------ |
| configUrl | optional | URL of the config file (https only). Set it only to point at a test config file. | `'https://example.com/test/config-v1.json'` | string |

`endpoint`, `ratio` and `batchDelay` are not read from the options, and the standard `sampling` option is ignored;
they come from the config file.

## Events

- `auctionEnd`: the status of every bidder of the ad unit (`requested`, `bid`, `noBid`, `timeout` or `rejected`),
  and for bids `cpm`, original cpm and currency, response time, media type, size, creative id and deal id (and the
  reason for rejected bids).
- `bidWon`, `adRenderFailed` and `bidViewable`: only for ad units that were sent on `auctionEnd`. `bidViewable` needs
  the `bidViewability` or `bidViewabilityIO` module.

Each event carries the `bidId` and the Ad Generation ad unit ID (`params.id`) of the Ad Generation bid request. The
page URL, the Prebid.js version and the consent data (GDPR, US Privacy, GPP, COPPA) when available are sent once per
request.

Events are sent in batches: the first event starts a timer of the batch delay (1 second by default), and the
events are sent before the body reaches 60 KB and when the page is hidden or unloaded. Requests are `text/plain`
POSTs sent with `sendBeacon`, or with `fetch` and `keepalive` when `sendBeacon` fails.

## Example Configuration

```javascript
pbjs.enableAnalytics({
    provider: 'adgeneration'
});
```

## Contact

[ssp-ope@supership.jp](mailto:ssp-ope@supership.jp)
