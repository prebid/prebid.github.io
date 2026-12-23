---
layout: bidder
title: Metron
description: Prebid Metron Bidder Adapter
biddercode: metron
tcfeu_supported: true
dsa_supported: true
gvl_id: 1464
usp_supported: true
coppa_supported: true
gpp_sids: tcfeu, tcfca, usnat, usstate_all, usp
schain_supported: true
dchain_supported: false
userId: all
media_types: banner
safeframes_ok: true
deals_supported: true
floors_supported: true
fpd_supported: true
pbjs: true
pbs: false
prebid_member: false
multiformat_supported: will-not-bid
ortb_blocking_supported: true
sidebarType: 1
---

{% include dev-docs/reports-timeout-events.md endpoint="e01.atmtd.com/bidanalytics-event/json" data="the auction id, ad unit code, site id, configured timeout, and bid id" %}

## Disclosure

The adapter also posts auction, bid, win, render, and billable events to the same collector, on the background queue. A creative in a friendly iframe can call `window.metron` on the parent page.

## Note

Metron ([metron.exchange](https://metron.exchange)) sends an OpenRTB 2.6 request to `https://bid.mtrnx.com/v1/request`. Bids are grouped by `siteId`, so one auction can produce more than one request. The body is `text/plain`. A bid is sent only when it has `mediaTypes.banner` and a `siteId`. Banner is the only declared format. Contact [bidder@metron.exchange](mailto:bidder@metron.exchange).

The request keeps every first-party field already on `bidderRequest.ortb2` and each bid's `ortb2Imp`. A publisher value is left as it is. `user.buyeruid` is removed. OpenRTB 2.6 copies are added when only the Prebid extension is present (`source.schain`, `user.eids`, `user.consent`, `regs.gdpr`, `regs.us_privacy`, `regs.gpp`, `regs.gpp_sid`).

Metron reuses GVL ID 1464. With Prebid's default TCF control, the bid request is allowed when GDPR applies and vendor 1464 has a legal basis.

The adapter does not store its own identifier. A SharedID already on the request is forwarded as `user.eids`. The adapter does not write `publisher.id`; the server fills publisher from the site document.

## Bid Params

{: .table .table-bordered .table-striped }
| Name | Scope | Description | Example | Type |
| --- | --- | --- | --- | --- |
| `siteId` | required | Metron site id. Sent as `ext.metron.siteId`. | `'HYSS70KJ'` | `string` |
| `placementId` | optional | Metron placement id. Sent as `imp.ext.placementId`. Also used as `imp.tagid` when the impression has none. | `'1'` | `string` |

## Test Parameters

```javascript
var adUnits = [{
  code: 'test-banner',
  mediaTypes: {
    banner: {
      sizes: [[300, 250]]
    }
  },
  bids: [{
    bidder: 'metron',
    params: {
      siteId: 'HYSS70KJ',
      placementId: '1'
    }
  }]
}];
```

`placementId` can be omitted.

## First Party Data

Publishers should use the `ortb2` method of setting First Party Data. The adapter forwards the OpenRTB request built from `bidderRequest.ortb2` and each bid's `ortb2Imp`, including:

* `ortb2.site` and `ortb2.site.ext`
* `ortb2.site.content`
* `ortb2.site.keywords`
* `ortb2.user` and `ortb2.user.ext`
* `ortb2.user.eids` / `user.eids`
* `ortb2Imp.ext`
* currency, supply chain, deals, and floors already on the request

Example first party data that's available to all bidders:

```javascript
pbjs.setConfig({
  ortb2: {
    site: {
      keywords: 'kw1,kw2',
      ext: {
        data: {
          prodtype: ['tech', 'mobile']
        }
      }
    },
    user: {
      ext: {
        data: {
          ucat: ['new']
        }
      }
    }
  }
});
```

The adapter fills these when the publisher has not already set them:

* `imp.displaymanager`, `imp.displaymanagerver`, `imp.ext.adUnitCode`, and `imp.ext.placementId`
* slot counters on `imp.ext.counters`
* the GPT slot path and element id on `imp.ext.gpt`
* one viewability metric when the slot element can be measured
* page detail, when the publisher allows it, on `site.ext.pageDetail`
* the referrer chain on `site.ext.frames`
* device pixel ratio, connection, timezone, UTC offset, visibility, webdriver, and `device.js`
* `ext.metron.siteId` and the other `ext.metron` auction fields listed in the adapter

The Prebid auction id is not added to the bid request.

## ORTB Blocking

The adapter forwards `bcat`, `badv`, `bapp`, and banner `battr` when they are already on the OpenRTB request.

```javascript
pbjs.setConfig({
  ortb2: {
    badv: ['domain1.com', 'domain2.com'],
    bcat: ['IAB25'],
    bapp: ['com.example.app']
  }
});
```

## User Sync

Upstream bidders are synced through `https://scripts.mtrnx.com/user-sync/load-cookie.html`. The adapter registers that iframe once per page, and only after the publisher allows iframe syncs for `metron`:

```javascript
pbjs.setConfig({
  userSync: {
    filterSettings: {
      iframe: { bidders: ['metron'], filter: 'include' }
    }
  }
});
```

The iframe posts cookie sync to `https://bid.mtrnx.com/cookie_sync`. Consent on the auction is copied onto the iframe URL. The bid request is sent with credentials, so that cookie goes with it.

## Auction Trace

Each auction posts to `https://e01.atmtd.com/bidanalytics-event/json` on the background queue. The event type starts with `metron-bidder-` and `bidder` is `metron`. `auctionID` is the Prebid auction id and `metaData.impressionID` is the bid id. The same two values are on the auction (`metron-bidder-request`), the returned bids (`metron-bidder-bids`), the win (`metron-bidder-win-notify`), the render (`metron-bidder-render`), the billable event (`metron-bidder-billable`), and the timeout (`metron-bidder-timeout`). `siteUID` is the `siteId`.

## Creative API

A creative running in a friendly iframe can call the adapter on the parent page. `track` is for tracking. `call` is for anything else. Both accept whatever arguments the creative sends and do nothing until a behavior is attached. Calls queued on `que` before the adapter loads run once it does.

```javascript
var metron = window.parent.metron;
metron.track('card-view', { position: 2 });
metron.call('hook-name', { any: true });
```

## Bid Response

`mtype` sets the media type. When `mtype` is absent, `ext.prebid.type` is used. The seat is copied to `meta.demandSource`, and `meta.mediaType` is set. `burl` becomes an impression image tracker and `ext.prebid.events.win` becomes a win image tracker. Currency defaults to USD when the response has no `cur`. The bid TTL is 300 seconds and revenue is net.
