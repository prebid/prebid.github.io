---
layout: bidder
title: Epom Ad Server
description: Prebid Epom Ad Server Bidder Adapter
pbjs: true
pbs: true
pbs_app_supported: true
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

Epom Ad Server is white-label: each network runs its own deployment. A bid names its network with `params.networkId` (for example `n2494`) and is sent to that network's address on Epom's header-bidding domain, `https://n2494.eashb.com/hb/bid`. In Prebid.js, `params.host` optionally sends it to the network's own serving domain instead, where the network's identity cookie lives. Only a hostname varies — the request path is fixed by the adapter — and a page may mix several networks, in which case the adapter sends one request to each.

All ad units on the page are auctioned in a **single request**, one `imp` per ad unit. Epom Ad Server resolves a page as a unit, so its roadblock and one-campaign-per-page rules require every slot to be decided in the same auction.

## Bid Parameters

{: .table .table-bordered .table-striped }
| Name           | Scope    | Description                                                                                                                                                                                                                                                            | Example              | Type     |
|----------------|----------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------|----------|
| `networkId`    | required | The Epom network, as `n` followed by the network number, as printed on the network's header-bidding Code tab. The adapter POSTs to `https://{networkId}.eashb.com/hb/bid`.                                                                                             | `'n2494'`            | `string` |
| `host`         | optional | The network's own serving domain, as a bare hostname with an optional port — no scheme, path or query. Prebid.js only: the bid goes to `https://{host}/hb/bid` so the network's identity cookie comes along. Prebid Server does not take it.                           | `'ads.example.com'`  | `string` |
| `placementKey` | required | Placement identifier, copied from the placement's invocation-code tab in the Epom UI. Must not be empty. Sent as `imp.tagid`.                                                                                                                                          | `'a4f21c9e7b'`       | `string` |
| `channel`      | optional | Epom channel — a publisher traffic-slice label used for channel targeting and reporting. Sent as `imp.ext.epom_as.channel`. An empty value is ignored.                                                                                                                 | `'sports-uk'`        | `string` |
| `customParams` | optional | Epom custom parameters, for custom targeting and creative macros. Values must be strings, numbers or booleans; they are stringified and merged into `imp.ext.data`.                                                                                                    | `{section: 'sport'}` | `object` |
| `bidFloor`     | optional | CPM floor for this impression, applied only when no floor has already been resolved — a value from the Price Floors module always wins. `0` means no floor, and it may not be negative.                                                                                | `0.50`               | `number` |
| `bidFloorCur`  | optional | Currency of `bidFloor`, as an ISO-4217 code. Defaults to `USD`.                                                                                                                                                                                                        | `'EUR'`              | `string` |

Two details the table cannot hold comfortably:

- `networkId` must be `n` followed by digits, since it becomes a hostname label. Prebid.js also accepts a bid that carries only `host`, for configurations that predate `networkId`; Prebid Server requires `networkId`.
- `host` accepts a single-label hostname such as `'ads-eu'` as well as a dotted one, because an Epom deployment may be reached over an internal name. It never accepts a scheme, a path, a query, a fragment or userinfo, on either transport.
- `customParams` carries no key-count or length limit at the adapter. Epom Ad Server applies its own ingest limits on top — at most 32 keys, keys to 128 and values to 512 characters — and ignores anything beyond them. When a key in `customParams` collides with one already on the impression, the impression's value wins; see [First Party Data](#first-party-data).

## Prebid.js and Prebid Server

The parameters above are the same on both transports, and the OpenRTB payload Epom Ad Server reads is the same, so an ad unit needs no change when it moves between them.

The server-side adapter is written for **Prebid Server Go**; there is no Prebid Server Java implementation. It is not in a released build yet — it is open as [prebid-server PR #4916](https://github.com/prebid/prebid-server/pull/4916), so a host that wants it today builds from that branch. A build without it refuses the impression by name rather than ignoring it: `request.imp[0].ext.prebid.bidder contains unknown bidder: epom_as`.

The endpoint is the same on both transports: `https://{networkId}.eashb.com/hb/bid`, templated in Prebid Server as `https://{% raw %}{{.Host}}{% endraw %}.eashb.com/hb/bid` and resolved per impression from `networkId`, so a Prebid Server host operator does not configure a per-publisher endpoint. The one difference is `host`: Prebid.js sends a bid there when it is given, so the network's identity cookie comes along, while Prebid Server ignores it — a server-side request carries no browser cookie to bring.

One difference is worth knowing rather than discovering. A browser request carries the reader's cookies, and Epom's per-user frequency capping counts against the identity in one of them; a server-side request carries none. Epom Ad Server then takes the reader's id from `user.buyeruid` when it is one the network issued, which a user sync puts there (see below); without one it falls back to the device advertising id in apps and to the reader's address and user agent on the web. The reader's address does reach Epom: the adapter forwards it from `device.ip`, since on a server-to-server call the connection itself comes from the Prebid Server host rather than from the reader.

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

### Prebid Server

Through a Prebid Server the same parameters travel in the impression, under `ext.prebid.bidder`:

```json
{
  "id": "some-request-id",
  "imp": [{
    "id": "leaderboard",
    "banner": { "format": [{ "w": 728, "h": 90 }] },
    "ext": {
      "prebid": {
        "bidder": {
          "epom_as": {
            "networkId": "n3057",
            "placementKey": "a4f21c9e7b"
          }
        }
      }
    }
  }]
}
```

`networkId` and `placementKey` are both required and there is no server-side default for either: the endpoint is resolved per impression from `networkId`, so an entry without one is not bid.

A page already running Prebid.js can route the bidder server-side instead, leaving its ad units and the `bids` entry above unchanged:

```javascript
pbjs.setConfig({
  s2sConfig: [{
    accountId: 'the-id-the-server-issued',
    bidders: ['epom_as'],
    enabled: true,
    endpoint: 'https://prebid-server.example.com/openrtb2/auction'
  }]
});
```

The `accountId` is issued by the Prebid Server host, not by Epom.

## Registration

A publisher needs two values from Epom, and the inventory has to be sold by a header-bidding tag before either is worth anything:

1. Epom creates or confirms the placements and their placement keys.
2. Epom creates an **active header-bidding tag listing those placements**. This is the step that is easy to skip and impossible to diagnose from outside: Epom Ad Server answers a bid only for a placement an active tag sells, and the placement key alone does not authorise anything — it is public by design, since it travels in every invocation code on the page.
3. Epom hands over the `networkId`, one `placementKey` per ad unit and, for Prebid.js, the network's serving `host` if it wants browser bids sent there.
4. For a server-side integration, the publisher gets the `accountId` from their own Prebid Server host — Epom does not issue it.
5. For a server-side integration, the host must run a Prebid Server Go build carrying `epom_as` (see above).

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

Global and bidder-scoped data set through `pbjs.setConfig({ortb2: ...})` or `pbjs.setBidderConfig({bidder: 'epom_as', config: {ortb2: ...}})` is merged into the OpenRTB request as supplied, so `site.*` (including `site.content` and `site.keywords`), `user.*` (including `user.data`) and `app.*` all reach Epom Ad Server. Ad-unit data set as `ortb2Imp` — most usefully `ortb2Imp.ext.data` and `ortb2Imp.ext.gpid` — is merged into that ad unit's `imp` object.

`params.customParams` lands in the same place as ad-unit first party data: `imp.ext.data`. The two are merged, and **first party data wins** — a key already present on the impression, whether it came from `ortb2Imp.ext.data`, from a Real-Time Data module or from `gptPreAuction`, is not overwritten by an entry of the same name in `customParams`. Use `customParams` for values that belong to Epom's own targeting and macros, and `ortb2Imp.ext.data` for values every bidder should see.

User IDs are forwarded the same way. Any ID module enabled on the page writes its EIDs into `user.ext.eids`, which the adapter passes through untouched; the adapter itself resolves no identifiers.

## Deals

A bid for a campaign the network sold directly carries the deal id `epom-direct`, surfaced by Prebid as `bid.dealId` and as the `hb_deal_epom_as` targeting key. A house campaign's bid carries `epom-house` instead, and programmatic demand bought through Epom carries no deal id. Publishers who want those direct campaigns to take precedence over programmatic demand rather than compete with it on price can target an ad server line item on `hb_deal_epom_as` set to `epom-direct` — the value, not only the key, or house bids match it too. A low-priority line item on `epom-house` lets house campaigns fill below everything else. The deal id also lets Prebid Server accept a house bid priced at 0.

## Notes

Epom Ad Server sends `seatbid.bid[].adomain` when the advertiser behind the bid has a domain set, and it reaches Prebid as `bid.meta.advertiserDomains`. A bid whose advertiser has none arrives without it, so brand-safety or blocking line items keyed on advertiser domain will not match that bid.

## Privacy

The adapter registers IAB TCF Global Vendor List ID **849**.

It forwards the standard OpenRTB privacy signals to Epom Ad Server unchanged, and enforces none of them itself — enforcement is the ad server's: `regs.ext.gdpr` and `user.ext.consent` for TCF EU, `regs.ext.us_privacy` for US Privacy, `regs.gpp` with `regs.gpp_sid` for GPP, and `regs.coppa`. The GPP sections the ad server acts on are the TCF EU and US Privacy ones.

The adapter sets `withCredentials: true`, so an existing Epom identity cookie — set by the ad server on its own domain, never by the adapter — reaches the auction; the ad server answers with the request origin rather than a wildcard. The adapter itself uses no storage manager and writes nothing to cookies or local storage.

The Prebid.js adapter performs no user syncs: the bid itself carries the network's cookie. Server-side the adapter declares a redirect sync whose URL the host configures, because Epom Ad Server is white-label and the sync endpoint lives on each network's own serving domain, where its cookie is. A Prebid Server serving one Epom network sets `adapters.epom_as.usersync.redirect.url` to `https://<serving domain>/hb/usersync?gdpr={% raw %}{{.GDPR}}{% endraw %}&gdpr_consent={% raw %}{{.GDPRConsent}}{% endraw %}&redirect={% raw %}{{.RedirectURL}}{% endraw %}` with `user_macro: "$UID"`; contact Epom for the domain. The endpoint redirects only to the Prebid Server the network is configured with, and passes no id when GDPR applies and the reader has not consented. A server shared by several networks cannot sync — one URL cannot serve two of them — and nothing breaks without a sync.

## Support

📩 [support@epom.com](mailto:support@epom.com)
