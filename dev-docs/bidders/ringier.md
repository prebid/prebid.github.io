---
layout: bidder
title: Ringier
description: Prebid Ringier Bidder Adapter
biddercode: ringier
media_types: video, native
pbjs: true
pbs: false
prebid_member: false
gvl_id: 1436
tcfeu_supported: true
gpp_sids: tcfeu
usp_supported: false
coppa_supported: false
schain_supported: true
dchain_supported: false
userIds: all
safeframes_ok: true
deals_supported: true
floors_supported: true
fpd_supported: true
ortb_blocking_supported: true
dsa_supported: true
multiformat_supported: will-bid-on-one
sidebarType: 1
---

## Note

The Ringier adapter connects publishers to the Ringier Advertising Bidlayer, a server-side auction built on Prebid Server. Bidders, bidder parameters and rules are configured on the server for each `publisherId` and `placementId`. Please contact Ringier Advertising to get your IDs.

All bids are returned under the bidder code `ringier`. The demand source of a bid is available as an opaque identifier in `bid.meta.demandSource`.

## Bid Params

{: .table .table-bordered .table-striped }
| Name          | Scope    | Description                                   | Example         | Type     |
| ------------- | -------- | --------------------------------------------- | --------------- | -------- |
| `publisherId` | required | Publisher ID provided by Ringier Advertising. | `'pub-123'`     | `string` |
| `placementId` | required | Placement ID provided by Ringier Advertising. | `'example-top'` | `string` |

Sizes, consent, user IDs and first-party data come from the ad unit and the Prebid.js configuration.

Use one `publisherId` per auction. The Bidlayer processes up to 18 valid impressions per request in the order sent.

The adapter sends the Prebid Floors Module value in `imp.bidfloor`. The Bidlayer replaces it with the configured placement floor or removes it if the placement has none. Use client-side enforcement in the Floors Module to enforce your Prebid floor.

## Configuration

Optional settings via `pbjs.bidderSettings.ringier`:

{: .table .table-bordered .table-striped }
| Name            | Description                                                                                                     | Type       |
| --------------- | --------------------------------------------------------------------------------------------------------------- | ---------- |
| `clientBidders` | Bidders the publisher calls client-side on the page. The Bidlayer does not call them a second time server-side. | `string[]` |
| `sendEvents`    | `true` switches on the event pixels (win, render, timeout, error). Default: `false`.                            | `boolean`  |

```javascript
pbjs.bidderSettings.ringier = {
  ...pbjs.bidderSettings.ringier,
  clientBidders: ['exampleBidder']
};
```

## Multiformat

For ad units with several media types the Bidlayer bids with one of them: banner, then video, then native, as far as the placement allows. For outstream video the publisher provides the renderer.

## Deals

Deal IDs carry the demand source as a prefix (`<demand source>:<deal ID>`), so line items for deals have to target this value.

## First Party Data

The adapter sends the OpenRTB first party data of the request as it is: `ortb2.site.*`, `ortb2.user.*` and the ad unit's `ortb2Imp.ext.*`. User IDs are sent as `user.ext.eids`.

## ORTB Blocking

The following blocking parameters are passed on to the bidders of the Bidlayer: `bcat`, `badv`, `battr` and `bapp` of the request, and `battr` of `imp.banner` and `imp.video`.

## User Sync

The adapter uses the `publisherId` from the request that produced the response, including HTTP 204. It skips syncing unless exactly one response maps to a usable account. The ID must contain only ASCII letters, digits, `.`, `_` and `-` and cannot consist entirely of digits.

The Bidlayer iframe (`/static/load-cookie.html`) calls `/cookie_sync` for the bidders configured for that account. The iframe can load both nested iframes and image pixels. The adapter registers it only when `userSync.filterSettings` allows both sync types for all bidders.

```javascript
pbjs.setConfig({
  userSync: {
    filterSettings: {
      iframe: { bidders: '*', filter: 'include' }
    }
  }
});
```

If only image syncs are open to all bidders, the adapter can register HTTPS image syncs from the auction response. Restricting image syncs to particular bidders disables both paths.

The iframe passes GDPR, GPP and US Privacy signals to Prebid Server. COPPA disables all syncs. When GDPR applies or the TCF module reports an unknown scope, syncing requires purpose 1 consent.

## Disclosures

- Events: the adapter can record win, render, timeout and error events with a keepalive request to the Bidlayer domain. They are off by default; `sendEvents: true` in `pbjs.bidderSettings.ringier` switches them on. The requests carry the cookies of the Bidlayer domain. If the auction spans multiple publisher IDs, the adapter skips HTTP error events because Prebid.js does not identify which request failed.
- Billing: billing URLs (`burl`) are handed to Prebid.js as impression trackers and fire when the bid wins. They do not depend on `sendEvents`. The adapter has no `onBidBillable` handler, so for ad units with `deferBilling` the creative shows only after `pbjs.triggerBilling()`.
- Video: bids are answered with VAST XML, so an instream ad unit needs a configured cache, for example `pbjs.setConfig({ cache: { useLocal: true } })`.
- Requests are gzip-compressed where the browser supports it and sent with credentials.
