---
layout: bidder
title: Melvad
description: Prebid Melvad Bidder Adapter
biddercode: melvad
tcfeu_supported: false
usp_supported: false
coppa_supported: false
gpp_supported: false
schain_supported: false
dchain_supported: false
userId:
media_types: banner, video, native
safeframes_ok: true
deals_supported: true
floors_supported: true
fpd_supported: true
pbjs: true
pbs: true
pbs_app_supported: true
prebid_member: false
multiformat_supported: will-bid-on-one
ortb_blocking_supported: true
sidebarType: 1
---

## Registration

The Melvad bidding adapter requires setup before beginning. Please contact us at <support@melvad.com> to get your placement IDs (Prebid.js) or your `sspId` (Prebid Server).

## Bid Params

Prebid.js and Prebid Server take different parameters: the Prebid.js adapter calls the Melvad supply side with a
`placementId`, the Prebid Server adapter calls the Melvad bidder with an `sspId`. They are not interchangeable.

{: .table .table-bordered .table-striped }
| Name          | Scope                       | Description                                                                      | Example                                    | Type     |
|---------------|-----------------------------|----------------------------------------------------------------------------------|--------------------------------------------|----------|
| `placementId` | required (Prebid.js)        | Placement ID issued by Melvad                                                    | `'pl-a962d9cff'`                           | `string` |
| `endpoint`    | optional (Prebid.js)        | Endpoint URL for testing; `https://pub.supplier.melvad.com/prebid` by default | `'https://pub.supplier.melvad.com/prebid'` | `string` |
| `sspId`       | required (Prebid Server)    | SSP identifier issued by Melvad                                                  | `'prebid'`                                 | `string` |

### Prebid Server through Prebid.js

When Prebid.js sends `melvad` to Prebid Server (`s2sConfig`), the ad unit must carry the Prebid Server parameter
`sspId`, not `placementId`: Prebid Server checks the parameters against its schema and refuses the whole auction
request when they do not match, the other bidders included.

```javascript
bids: [{ bidder: 'melvad', params: { sspId: 'prebid' } }]
```

## Prebid.js

The adapter sends one OpenRTB 2.5 request per auction as `text/plain` without cookies, so no preflight is made; `endpoint` of the first bid replaces the URL for testing (a value that is not an http(s) URL is ignored with a warning). Video bids are returned as `vastXml` only, without a `vastUrl`. The adapter calls the win and billing URLs of a bid on the `bidWon` and `billable` events and runs no user sync of its own. A malformed bid is skipped with a warning; the other bids of the response are kept.

Melvad bids in the ad server currency of the request: USD, EUR, GBP or RUB.

The user is the `buyeruid` of the first party data given to Melvad; without it the request gets no bid.

### Configuration

Give the user id to Melvad only, so that the other bidders of the page do not receive it as their own `buyeruid`:

```javascript
pbjs.setBidderConfig({
  bidders: ['melvad'],
  config: { ortb2: { user: { buyeruid: 'prebid-test-user' } } }
});
```

Video bids carry the VAST XML only. Whether the page needs the page-wide `cache.allowVastXmlOnly` (or a cache URL) depends on the video player of the publisher and applies to every bidder; check it against the player rather than set it for Melvad.

### Test Parameters

```javascript
var adUnits = [
  {
    code: 'banner-div',
    mediaTypes: { banner: { sizes: [[300, 250]] } },
    bids: [{ bidder: 'melvad', params: { placementId: 'pl-a962d9cff' } }]
  },
  {
    code: 'native-div',
    mediaTypes: {
      native: {
        ortb: {
          assets: [
            { id: 1, required: 1, title: { len: 25 } },
            { id: 4, required: 1, img: { type: 3, wmin: 1200, hmin: 627 } },
            { id: 2, data: { type: 2, len: 90 } }
          ]
        }
      }
    },
    bids: [{ bidder: 'melvad', params: { placementId: 'pl-c4ead8e7b' } }]
  }
];
```
