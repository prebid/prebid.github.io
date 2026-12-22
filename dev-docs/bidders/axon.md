---
layout: bidder
title: Axon
description: Prebid Axon Bidder Adapter
biddercode: axon
pbjs: true
pbs: false
gvl_id: 1679
tcfeu_supported: true
dsa_supported: false
usp_supported: false
coppa_supported: false
gpp_sids: none
schain_supported: true
dchain_supported: false
userIds: none
media_types: banner, video
safeframes_ok: false
deals_supported: false
floors_supported: true
fpd_supported: true
ortb_blocking_supported: false
multiformat_supported: will-bid-on-one
privacy_sandbox: no
prebid_member: false
sidebarType: 1
---

## Note

Axon is the buying platform of Adtech Lab d.o.o. The adapter reads and writes no cookies or local storage and registers no user syncs. Contact <info@adtechlab.eu> for a `publisherId`.

## Bid Params

{: .table .table-bordered .table-striped }
| Name          | Scope    | Description                                               | Example         | Type     |
|---------------|----------|-----------------------------------------------------------|-----------------|----------|
| `publisherId` | required | Publisher ID, assigned by Adtech Lab                      | `'atl-test'`    | `string` |
| `placementId` | optional | Placement ID within the publisher, assigned by Adtech Lab | `'test-banner'` | `string` |

## Test Parameters

`publisherId: 'atl-test'` always returns a test bid (EUR 0.01 CPM) with a test creative.

```javascript
var adUnits = [{
  code: 'test-banner',
  mediaTypes: { banner: { sizes: [[300, 250], [300, 600]] } },
  bids: [{ bidder: 'axon', params: { publisherId: 'atl-test', placementId: 'test-banner' } }]
}];
```
