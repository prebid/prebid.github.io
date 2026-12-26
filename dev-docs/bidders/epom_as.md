---
layout: bidder
title: Epom Ad Server
description: Prebid Epom Ad Server Bidder Adapter
pbjs: true
pbs: false
pbs_app_supported: false
biddercode: epom_as
media_types: banner, video, native
multiformat_supported: will-bid-on-one
gvl_id: 849
tcfeu_supported: true
usp_supported: true
coppa_supported: true
gpp_sids: tcfeu, usp
dsa_supported: false
schain_supported: true
dchain_supported: false
userIds: all
floors_supported: true
fpd_supported: true
deals_supported: true
ortb_blocking_supported: false
safeframes_ok: true
prebid_member: false
privacy_sandbox: no
sidebarType: 1
---

## Overview

The **Epom Ad Server** bid adapter lets a publisher put their own direct-sold campaigns — booked in Epom Ad Server — into the header auction alongside programmatic demand.

This is a different product from the [Epom DSP](/dev-docs/bidders/epomDspBidAdapter.html) adapter. The DSP **buys** impressions on the open market; this adapter **sells** a publisher's own inventory.

Epom Ad Server is white-label: each network runs its own deployment. A bid names its network with `params.networkId` (for example `n2494`) and is sent to that network's address on Epom's header-bidding domain, `https://n2494.eashb.com/hb/bid`. `params.host` optionally sends it to the network's own serving domain instead, where the network's identity cookie lives. Only a hostname varies — the request path is fixed by the adapter — and a page may mix several networks, in which case the adapter sends one request to each.

All ad units on the page are auctioned in a **single request**, one `imp` per ad unit. Epom Ad Server resolves a page as a unit, so its roadblock and one-campaign-per-page rules require every slot to be decided in the same auction.

## Bid Parameters

{: .table .table-bordered .table-striped }
| Name           | Scope    | Description                                                                                                                                                                                                                                                            | Example              | Type     |
|----------------|----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------|----------|
| `networkId`    | required | The Epom network, as `n` followed by the network number, as printed on the network's header-bidding Code tab. The adapter POSTs to `https://{networkId}.eashb.com/hb/bid`.                                                                                             | `'n2494'`            | `string` |
| `host`         | optional | The network's own serving domain, as a bare hostname with an optional port — no scheme, path or query. The bid then goes to `https://{host}/hb/bid`, so the network's identity cookie comes along.                                                                     | `'ads.example.com'`  | `string` |
| `placementKey` | required | Placement identifier, copied from the placement's invocation-code tab in the Epom UI. Must not be empty. Sent as `imp.tagid`.                                                                                                                                          | `'a4f21c9e7b'`       | `string` |
| `channel`      | optional | Epom channel — a publisher traffic-slice label used for channel targeting and reporting. Sent as `imp.ext.epom_as.channel`. An empty value is ignored.                                                                                                                 | `'sports-uk'`        | `string` |
| `customParams` | optional | Epom custom parameters, for custom targeting and creative macros. Values must be strings, numbers or booleans; they are stringified and merged into `imp.ext.data`.                                                                                                    | `{section: 'sport'}` | `object` |
| `bidFloor`     | optional | CPM floor for this impression, applied only when no floor has already been resolved — a value from the Price Floors module always wins. `0` means no floor, and it may not be negative.                                                                                | `0.50`               | `number` |
| `bidFloorCur`  | optional | Currency of `bidFloor`, as an ISO-4217 code. Defaults to `USD`.                                                                                                                                                                                                        | `'EUR'`              | `string` |

Details the table cannot hold comfortably:

- `networkId` must be `n` followed by digits, since it becomes a hostname label. A bid that carries only `host` is accepted too, for configurations that predate `networkId`.
- `host` accepts a single-label hostname such as `'ads-eu'` as well as a dotted one, because an Epom deployment may be reached over an internal name. It never accepts a scheme, a path, a query, a fragment or userinfo.
- `customParams` carries no key-count or length limit at the adapter. Epom Ad Server applies its own ingest limits on top — at most 32 keys, keys to 128 and values to 512 characters — and ignores anything beyond them. When a key in `customParams` collides with one already on the impression, the impression's value wins; see [First Party Data](#first-party-data).

## Example Ad Unit Configuration

```javascript
var adUnits = [{
  code: 'leaderboard',
  mediaTypes: {
    banner: { sizes: [[728, 90], [970, 250]] }
  },
  bids: [{
    bidder: 'epom_as',
    params: {
      networkId: 'n3057',
      placementKey: 'a4f21c9e7b'
    }
  }]
}];
```

## Registration

A publisher needs two values from Epom, and the inventory has to be sold by a header-bidding tag before either is worth anything:

1. Epom creates or confirms the placements and their placement keys.
2. Epom creates an **active header-bidding tag listing those placements**. This is the step that is easy to skip and impossible to diagnose from outside: Epom Ad Server answers a bid only for a placement an active tag sells, and the placement key alone does not authorise anything — it is public by design, since it travels in every invocation code on the page.
3. Epom hands over the `networkId`, one `placementKey` per ad unit and the network's serving `host` if it wants bids sent there.

📩 [support@epom.com](mailto:support@epom.com)

## Test Parameters

Live placements on an Epom-operated demo deployment, which always fill, one per media type, for checking the integration end to end. Each key names a placement of that type on the same host, because the ad server decides what a placement may answer from the placement's own type.

```javascript
var adUnits = [{
  code: 'test-div',
  mediaTypes: {
    banner: { sizes: [[300, 250]] }
  },
  bids: [{
    bidder: 'epom_as',
    params: {
      networkId: 'n2494',
      placementKey: '63bad7a99f270394e7b4b370952cbff2'
    }
  }]
}, {
  code: 'test-video',
  mediaTypes: {
    video: {
      context: 'instream',
      playerSize: [[640, 480]],
      mimes: ['video/mp4'],
      protocols: [2, 3, 5, 6]
    }
  },
  bids: [{
    bidder: 'epom_as',
    params: {
      networkId: 'n2494',
      placementKey: '7659fd47e17263ba6ae1de3c9e137c74'
    }
  }]
}, {
  code: 'test-native',
  mediaTypes: {
    native: {
      ortb: {
        assets: [
          { id: 1, required: 1, title: { len: 90 } },
          { id: 2, required: 1, img: { type: 3, w: 1200, h: 627 } },
          { id: 3, required: 0, img: { type: 1, w: 128, h: 128 } },
          { id: 4, required: 0, data: { type: 1, len: 50 } }
        ]
      }
    }
  },
  bids: [{
    bidder: 'epom_as',
    params: {
      networkId: 'n2494',
      placementKey: 'f4dd0f413d5c4f8d8c515f8a999e038f'
    }
  }]
}];
```

Instream video needs a cache setting, or Prebid discards the bid before `bidsBackHandler` runs: `pbjs.setConfig({ cache: { allowVastXmlOnly: true } })` for a player that takes VAST as a string, or a Prebid Cache `url` when the ad server is rendered through Google Ad Manager.

## Multiple Deployments

Inventory sold by two Epom networks can run in the same auction. Each network receives its own request, containing only the impressions addressed to it.

```javascript
pbjs.addAdUnits([
  {
    code: 'slot-a',
    mediaTypes: { banner: { sizes: [[300, 250]] } },
    bids: [{
      bidder: 'epom_as',
      params: { networkId: 'n3057', placementKey: 'a4f21c9e7b' }
    }]
  },
  {
    code: 'slot-b',
    mediaTypes: { banner: { sizes: [[728, 90]] } },
    bids: [{
      bidder: 'epom_as',
      params: { networkId: 'n4120', placementKey: '6d0e83b415' }
    }]
  }
]);
```

## First Party Data

The adapter forwards first party data unchanged; it neither filters nor reshapes it.

Global and bidder-scoped data set through `pbjs.setConfig({ortb2: ...})` or `pbjs.setBidderConfig({bidders: ['epom_as'], config: {ortb2: ...}})` is merged into the OpenRTB request as supplied, so `site.*` (including `site.content` and `site.keywords`), `user.*` (including `user.data`) and `app.*` all reach Epom Ad Server. Ad-unit data set as `ortb2Imp` — most usefully `ortb2Imp.ext.data` and `ortb2Imp.ext.gpid` — is merged into that ad unit's `imp` object.

`params.customParams` lands in the same place as ad-unit first party data: `imp.ext.data`. The two are merged, and **first party data wins** — a key already present on the impression, whether it came from `ortb2Imp.ext.data`, from a Real-Time Data module or from `gptPreAuction`, is not overwritten by an entry of the same name in `customParams`. Use `customParams` for values that belong to Epom's own targeting and macros, and `ortb2Imp.ext.data` for values every bidder should see.

User IDs are forwarded the same way. Any ID module enabled on the page writes its EIDs into `user.ext.eids`, which the adapter passes through untouched; the adapter itself resolves no identifiers.

## Deals

A bid for a campaign the network sold directly carries the deal id `epom-direct`, surfaced by Prebid as `bid.dealId` and as the `hb_deal_epom_as` targeting key. A house campaign's bid carries `epom-house` instead, and programmatic demand bought through Epom carries no deal id. Publishers who want those direct campaigns to take precedence over programmatic demand rather than compete with it on price can target an ad server line item on `hb_deal_epom_as` set to `epom-direct` — the value, not only the key, or house bids match it too. A low-priority line item on `epom-house` lets house campaigns fill below everything else.

## Notes

Epom Ad Server sends `seatbid.bid[].adomain` when the advertiser behind the bid has a domain set, and it reaches Prebid as `bid.meta.advertiserDomains`. A bid whose advertiser has none arrives without it, so brand-safety or blocking line items keyed on advertiser domain will not match that bid.

## Privacy

The adapter forwards the consent signals and enforces none of them itself; Epom Ad Server does.

Per-user frequency capping counts against an identity cookie that Epom Ad Server sets on the host the bid is sent to. Set `params.host` to the network's own serving domain when header bidding and the network's regular ad tags should share that cookie, and with it one cap.

## Support

📩 [support@epom.com](mailto:support@epom.com)
