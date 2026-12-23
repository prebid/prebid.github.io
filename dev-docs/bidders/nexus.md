---
layout: bidder
title: Nexus
description: Nexus bidder parameters for web banners in Prebid.js
biddercode: nexus
pbjs: true
pbs: false
media_types: banner
multiformat_supported: will-bid-on-one
gvl_id: none
tcfeu_supported: false
gpp_sids: usnat
usp_supported: false
coppa_supported: false
dsa_supported: false
schain_supported: true
dchain_supported: false
userIds: ""
safeframes_ok: false
deals_supported: false
floors_supported: true
fpd_supported: false
ortb_blocking_supported: false
endpoint_compression: false
privacy_sandbox: "no"
sidebarType: 1
---

## Registration

1. In Nexus, open **Exchange Integration** for your exchange (XID). Under **RTB Integration → One Tag & Prebid.js**, select **Add website**.
2. Enter the exact HTTPS origin where ads will run, select the exchange endpoint and add your slots, sizes and net CPM floors. Select **Submit for approval**.
3. Track the request under **My requests**. New sites start paused. Once approved, ask your administrator to enable the placements.
4. Select the website in the **Prebid.js** tab and copy the endpoint and placement IDs. Each ID identifies one slot size on that origin.

If **Add website** is unavailable, contact <contacts@nexus-soft.org> with your publisher origin and required sizes.

## Bid Params

Include `nexusBidAdapter` in your build. For commercial auctions, use an active first-price exchange with impression billing. Supply `endpoint` and exactly one of `placementId` or `placements`.

{: .table .table-bordered .table-striped }
| Name | Scope | Description | Example | Type |
| --- | --- | --- | --- | --- |
| `endpoint` | required | HTTPS bid URL issued for the exchange. Omit it for the public demo below. | `'https://123.rtb.example.com/prebid/bid'` | `string` |
| `placementId` | optional | ID for one registered size. Use 1–80 ASCII letters, digits, underscores or hyphens. | `'YOUR_300X250_ID'` | `string` |
| `placements` | optional | Ordered list of 1–16 mappings. Each size and each placement ID must be unique within the list. | `[{ size: [300, 250], placementId: 'YOUR_300X250_ID' }]` | `object[]` |
| `placements[].size` | required per entry | `[width, height]` in pixels. Both values must be integers from 1 to 8192. Only sizes listed in `mediaTypes.banner.sizes` are eligible. | `[300, 250]` | `[number, number]` |
| `placements[].placementId` | required per entry | ID registered for this size. Use the same length and character rules as for the top-level `placementId`. | `'YOUR_300X250_ID'` | `string` |

Replace the **entire** example URL and all example IDs with the values from the same website and XID. The adapter accepts only approved HTTPS hosts with the exact path `/prebid/bid`. A standard RTB URL such as `/rtb/?id=123&type=openrtb` will fail validation.

The page reported by Prebid, including any `pageUrl` override, and the window running the auction must share the registered origin. Use the site's existing privacy integration.

## Fixed size

```js
window.pbjs = window.pbjs || { que: [] };
pbjs.que.push(async () => {
  const adUnit = {
    code: 'article-banner',
    mediaTypes: { banner: { sizes: [[300, 250]] } },
    bids: [{
      bidder: 'nexus',
      params: {
        endpoint: 'https://123.rtb.example.com/prebid/bid',
        placementId: 'YOUR_300X250_ID'
      }
    }]
  };
  const { bids } = await pbjs.requestBids({ adUnits: [adUnit], timeout: 800 });
  const bid = bids[adUnit.code]?.bids.find(b => b.bidderCode === 'nexus');
  if (bid) console.info('Nexus bid', bid.cpm, bid.currency);
});
```

## Responsive sizes

Run this example after the `article-banner` element has a width. It prefers 728 × 90 when both sizes fit and skips the auction below 300 pixels. Nexus can try one eligible reserve size after an attributed no-bid if time remains.

```js
window.pbjs = window.pbjs || { que: [] };
pbjs.que.push(() => {
  const slot = document.getElementById('article-banner');
  if (!slot) return;

  const placements = [
    { size: [728, 90], placementId: 'YOUR_728X90_ID' },
    { size: [300, 250], placementId: 'YOUR_300X250_ID' }
  ].filter(({ size }) => size[0] <= slot.clientWidth);
  if (!placements.length) return;

  const adUnit = {
    code: slot.id,
    mediaTypes: { banner: { sizes: placements.map(p => p.size) } },
    bids: [{
      bidder: 'nexus',
      params: { endpoint: 'https://123.rtb.example.com/prebid/bid', placements }
    }]
  };
  pbjs.requestBids({ adUnits: [adUnit], timeout: 800 });
});
```

## Test banner

Open the [Nexus demo](https://demo.nexus-soft.org/prebid/review/) and select **Request test banner**. Expect creative `1` at 300 × 250 and USD 1.00 net CPM, with no billing callbacks.

To inspect the bid, run this request on the demo page only. The demo ID is bound to that origin. Keep the floor at or below USD 1.00. The test and GDPR values below apply only to this demo auction.

```js
pbjs.requestBids({
  ortb2: { test: 1, regs: { gdpr: 0 } },
  timeout: 1000,
  adUnits: [{
    code: 'nexus-review-slot',
    mediaTypes: { banner: { sizes: [[300, 250]] } },
    bids: [{ bidder: 'nexus', params: { placementId: 'nexus-demo-direct-300x250' } }]
  }]
}).then(({ bids }) => console.info(bids['nexus-review-slot']?.bids));
```

## Inventory, floors and privacy

Nexus returns net CPM in USD for open auctions. Include the [Price Floors module](/dev-docs/modules/floors.html) (`priceFloors`) to apply publisher rules. The adapter uses the highest applicable USD minimum for each eligible size. A bid at the floor qualifies. The adapter forwards the auction timeout and the gateway limits processing to 1,000 ms.

Publisher seat, advertiser, category (`acat` or `bcat`), app or language restrictions, private deals, interstitial or rewarded inventory and explicit creative attribute, type or MIME restrictions are ineligible. With Prebid debug logging enabled, check the browser console for timeouts and supported no-bid reasons.

The [consent configuration](/dev-docs/modules/consentManagementTcf.html) must explicitly indicate that GDPR does not apply. Unknown GDPR scope, COPPA, Global Privacy Control, legacy US Privacy and mandatory DSA requirements yield no bid. The adapter uses no device storage or user syncs. [GPP](/dev-docs/modules/consentManagementGpp.html) requires approved sections and compatible OpenRTB 2.6 buyers. US National section 7 version 3 also requires a registered MSPA ID and a buyer that supports that version.

Commercial placements can use [SupplyChain](/dev-docs/modules/schain.html) in `ortb2.source.schain` or the legacy `ortb2.source.ext.schain`. Nexus preserves node order and technical nodes with `hp: 0` in versions 1.0 and 1.1. Confirm the version and seller path with your exchange. Automatic verification stops bids when the configured seller path is withdrawn from `ads.txt` or `sellers.json`. Test placements do not forward commercial SupplyChain data.

The bid body includes the publisher origin, bid ID, placement ID, dimensions, floor, timeout and eligible GPP and SupplyChain signals. The gateway receives the browser's IP address and ordinary browser headers. Same-origin requests may include publisher cookies. Referrers depend on the publisher's referrer policy. The gateway builds a separate RTB request from the registered origin, IP, user agent and language.
