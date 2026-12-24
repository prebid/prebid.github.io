---
layout: bidder
title: OnScroll
description: Prebid OnScroll Bidder Adapter
biddercode: onscroll
media_types: banner, video
multiformat_supported: will-bid-on-one
tcfeu_supported: false
usp_supported: true
gpp_supported: true
coppa_supported: false
schain_supported: true
dchain_supported: false
deals_supported: true
floors_supported: true
fpd_supported: true
ortb_blocking_supported: true
safeframes_ok: true
userIds: all
pbjs: true
pbs: false
prebid_member: false
privacy_sandbox: no
sidebarType: 1
---

### Registration

The OnScroll bidder adapter requires a publisher account. Sign up at [ssp.onscrollmedia.com](https://ssp.onscrollmedia.com/portal/) or contact adops@onscrollmedia.com. Each ad unit gets a placement ID in the OnScroll portal, and the OnScroll line must be added to the site's `ads.txt` (or `app-ads.txt`).

### Bid params

{: .table .table-bordered .table-striped }
| Name          | Scope    | Description                                                           | Example          | Type     |
|---------------|----------|-----------------------------------------------------------------------|------------------|----------|
| `placementId` | required | Placement ID from the OnScroll portal                                 | `'plc_ab12cd34'` | `string` |
| `bidFloor`    | optional | Static floor CPM in USD; ignored when the Price Floors module sets one | `0.5`            | `number` |

### Test parameters

The placement IDs `onscroll-test-banner` and `onscroll-test-video` always return a test creative and are never billed.

```javascript
var adUnits = [{
  code: 'test-div',
  mediaTypes: { banner: { sizes: [[300, 250]] } },
  bids: [{ bidder: 'onscroll', params: { placementId: 'onscroll-test-banner' } }]
}];
```
