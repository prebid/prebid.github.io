---
layout: bidder
title: Nexus
description: Nexus bidder parameters for web banners in Prebid.js
biddercode: nexus
pbjs: true
pbs: false
media_types: banner
floors_supported: true
tcfeu_supported: false
gpp_sids: usnat
usp_supported: false
coppa_supported: false
schain_supported: true
deals_supported: false
ortb_blocking_supported: false
dsa_supported: false
sidebarType: 1
---

## Registration

Contact `contacts@nexus-soft.org` with the exact HTTPS publisher origin and the banner width and height. Nexus issues a public placement ID for that origin and size. Include `nexusBidAdapter` in your Prebid.js build.

## Bid parameters

| Name | Scope | Type | Description |
| --- | --- | --- | --- |
| `endpoint` | Commercial auctions | string | The HTTPS `/prebid/bid` URL of the linked Nexus exchange. The adapter recognizes XID subdomains of approved RTB hosts. |
| `placementId` | Fixed-size slot | string | Nexus-issued ID, 1–80 letters, digits, underscores or hyphens. |
| `placements` | Responsive slot | array | Ordered `{ size: [width, height], placementId }` entries for registered sizes. Nexus tries the first mapping allowed by the auction's banner sizes. An attributed no-bid can unlock one reserve size within the auction deadline. |

For a commercial auction, set `endpoint` and exactly one of `placementId` or `placements`. Each responsive entry needs a distinct size and placement ID.

## Requesting a bid

Run Prebid on the registered publisher origin and use the site's existing privacy integration. The page reported by Prebid, including any `pageUrl` override, must share the origin of the browser page and the window running the auction.

The adapter forwards the timeout supplied by Prebid. The Nexus gateway limits its own processing time to 1,000 ms. This example starts an auction with an 800 ms timeout.

```js
window.pbjs = window.pbjs || { que: [] };
pbjs.que.push(async () => {
  const adUnit = {
    code: 'article-banner',
    mediaTypes: { banner: { sizes: [[300, 250]] } },
    bids: [{ bidder: 'nexus', params: { placementId: 'YOUR_PLACEMENT_ID', endpoint: 'https://123.rtb.example.com/prebid/bid' } }]
  };
  const { bids } = await pbjs.requestBids({ adUnits: [adUnit], timeout: 800 });
  const nexusBid = bids[adUnit.code]?.bids.find(bid => bid.bidderCode === 'nexus');
  if (nexusBid) console.info('Nexus bid', nexusBid.cpm, nexusBid.currency);
});
```

When Prebid debug logging is on, the adapter logs bidder timeouts and supported gateway no-bid reasons in the browser console.

## Inventory, floors and privacy

Nexus bids on web banners in first-price open auctions. Each bid request contains a single registered size. For responsive inventory, configure Prebid's allowed sizes for the page and list the corresponding Nexus placements in preference order. The adapter requests a USD floor from Prebid Floors and returns net USD CPM. Include `priceFloors` in a custom Prebid.js build to apply rules from `pbjs.setConfig({ floors: ... })`. Publisher seat, advertiser, category (including either `acat` or `bcat`), app or language restrictions, private deals, interstitial or rewarded inventory and explicit creative attribute, type or MIME restrictions are ineligible. An explicit OpenRTB test auction requires a Nexus test placement.

This Prebid.js release requires an explicit determination that GDPR does not apply. GPP is supported for approved sections and compatible OpenRTB 2.6 buyers. US National section 7 includes version 3 for publishers with a registered MSPA ID and a buyer that supports that version. Unknown GDPR scope, COPPA, Global Privacy Control, legacy US Privacy and mandatory DSA requirements yield no bid. The adapter avoids device storage and user syncs. [Prebid TCF](https://docs.prebid.org/dev-docs/modules/consentManagementTcf.html) · [Prebid GPP](https://docs.prebid.org/dev-docs/modules/consentManagementGpp.html)

Commercial placements can use Prebid's `ortb2.source.schain` or the legacy `ortb2.source.ext.schain`. The adapter forwards SupplyChain 1.0 or 1.1 in the supplied order, including technical nodes with `hp: 0`. Confirm that your exchange accepts the configured version and seller path. Nexus verifies the seller path against `ads.txt` and `sellers.json`. Placements with automatic verification enabled stop bidding when the configured seller path is withdrawn. Test placements do not forward commercial SupplyChain data. [Prebid Supply Chain](https://docs.prebid.org/dev-docs/modules/schain.html)

The bid body includes the publisher origin, impression ID, placement ID, dimensions, floor, timeout and any eligible GPP and SupplyChain signals. The gateway receives the browser's IP address and ordinary browser headers. Same-origin requests may include publisher cookies and referrers depend on the publisher's referrer policy. The gateway builds a separate RTB request from the registered origin, IP, user agent and language.
