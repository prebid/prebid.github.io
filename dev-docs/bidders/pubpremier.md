---
layout: bidder
title: Pub Premier
description: Prebid Pub Premier Bidder Adapter
biddercode: pubpremier
media_types: banner
tcfeu_supported: false
dsa_supported: false
gvl_id: none
usp_supported: false
coppa_supported: false
schain_supported: true
dchain_supported: false
deals_supported: false
floors_supported: false
fpd_supported: false
ortb_blocking_supported: false
multiformat_supported: will-bid-on-one
userIds: none
prebid_member: false
pbjs: true
pbs: false
sidebarType: 1
---

### Note

The Pub Premier adapter requires setup and approval from Pub Premier. Please reach out to [prebid@pubpremier.me](mailto:prebid@pubpremier.me) to get your website ID.

### Bid Params

{: .table .table-bordered .table-striped }

| Name | Scope | Description | Example | Type |
| --- | --- | --- | --- | --- |
| `siteId` | required | Pub Premier website ID (UUID), shown in the Pub Premier portal | `'0eef23e4-e42e-45d4-b411-9e3a95ca13e1'` | `string` |
| `test` | optional | Test mode: always returns a sample 0.50 USD bid that is never paid | `true` | `boolean` |

### Example Ad Unit

```javascript
var adUnits = [{
  code: 'div-1',
  mediaTypes: { banner: { sizes: [[300, 250], [336, 280]] } },
  bids: [{
    bidder: 'pubpremier',
    params: { siteId: '00000000-0000-0000-0000-000000000000', test: true }
  }]
}];
```
