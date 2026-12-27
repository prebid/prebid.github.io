---
layout: bidder
title: Refinery89
description: Prebid Refinery89 Bidder Adapter
biddercode: refinery89
tcfeu_supported: true
gvl_id: 1264
usp_supported: true
coppa_supported: true
gpp_sids: tcfeu
schain_supported: true
dchain_supported: false
userIds: all
media_types: banner, video
deals_supported: true
floors_supported: true
fpd_supported: true
pbjs: true
pbs: false
prebid_member: true
multiformat_supported: will-bid-on-any
ortb_blocking_supported: true
sidebarType: 1
---

## Note

The Refinery89 adapter sends requests to Refinery89's Prebid Server. Each ad unit is configured there as a stored
impression, which holds the demand partners and their parameters, so publishers only pass the Refinery89 ids.
Bids are returned under the `refinery89` bidder code and the demand partner that won is reported in
`bid.meta.demandSource`.

Video is supported in instream and outstream contexts. Outstream ad units must define their own renderer.

Please contact your account manager or [prebid@refinery89.com](mailto:prebid@refinery89.com) to get your
`websiteId` and `adUnitId` values and the ads.txt / sellers.json entries you need.

## User syncing

Enable iframe user syncs for `refinery89`. The adapter cookie-syncs the demand partners that took part in the
auction through Refinery89's Prebid Server; without it they bid without user ids.

```javascript
pbjs.setConfig({
  userSync: {
    filterSettings: {
      iframe: { bidders: ['refinery89'], filter: 'include' }
    }
  }
});
```

## Bid Params

{: .table .table-bordered .table-striped }
| Name        | Scope    | Description                                                                                                                                                                                                                                                                              | Example | Type                 |
|-------------|----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------|----------------------|
| `websiteId` | required | Refinery89 website id, provided by your account manager                                                                                                                                                                                                                                  | `'1'`   | `string` or `number` |
| `adUnitId`  | required | Refinery89 ad unit id, provided by your account manager                                                                                                                                                                                                                                  | `'787'` | `string` or `number` |
| `tmax`      | optional | Milliseconds Prebid Server waits for its demand partners. Overrides `ortb2.tmax`; without either, defaults to 500. Capped at the Prebid timeout minus 100ms, or at half of it for timeouts under 200ms. Read from the first ad unit of the request, so set the same value on all of them | `400`   | `number`             |
| `test`      | optional | Returns a stored test response instead of running a real auction                                                                                                                                                                                                                         | `true`  | `boolean`            |

## Test Parameters

```javascript
var adUnits = [{
  code: 'test-div',
  mediaTypes: { banner: { sizes: [[300, 250]] } },
  bids: [{
    bidder: 'refinery89',
    params: {
      websiteId: 'r89-test',
      adUnitId: 'r89-test-banner',
      test: true
    }
  }]
}];
```
