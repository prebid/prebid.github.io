---
layout: page_v2
title: Deal Metadata and Priority Bids
description: How ad servers, SSPs and other demand partners describe deals to Prebid, so that trusted bids compete on priority and priority-adjusted CPM
top_nav_section: dev_docs
nav_section: adapters
sidebarType: 1
---

# Deal Metadata and Priority Bids

{:.no_toc}

A bid with a deal ID can tell Prebid what kind of deal it is, how urgently it needs to deliver, and where it ranks among the responder's other deals. When the publisher trusts the responder, Prebid.js uses that deal metadata to pick the winner: a sponsorship can win over higher-priced open market bids, a reservation campaign behind schedule can bid up without changing its price, and a house campaign can fill at a CPM of 0 when nothing else bids.

This page is the reference for ad servers, SSPs and other demand partners that respond to Prebid, and for the publishers who set them up.

* TOC
{:toc}

## Why use deal metadata

Prebid normally ranks bids on CPM. That works for programmatic demand, but not for an ad server that [bids into Prebid](/adops/ad-server-integration.html#the-ad-server-bids-into-prebid) with its direct-sold campaigns: a sponsorship has to take the slot whatever other bidders offer, a reservation campaign's value depends on how far it is behind its delivery goal, and house campaigns should only fill what's left. Deal metadata carries those decisions to Prebid, so one auction can rank the ad server's campaigns against all other demand, the way the ad server would rank them itself.

Deal metadata is ignored for ranking unless the publisher trusts the bidder, so a bidder can't raise its own bids' priority. See [Publisher setup](#publisher-setup).

## The deal metadata object

Responders send deal metadata in the OpenRTB bid, as `seatbid[].bid[].ext.prebid.deal`. Prebid.js exposes it on the bid as `bid.meta.deal` (since Prebid.js 11.43).

{: .table .table-bordered .table-striped }
| `meta.deal` field | ORTB `ext.prebid.deal` field | Type | Description |
| --- | --- | --- | --- |
| `type` | `type` | Integer | Deal type: `0` unknown, `1` sponsorship, `2` reservation, `3` non-reservation, `4` house. Always set; `0` when the ORTB value is missing or not an integer. Informational: ranking doesn't use it. |
| `cpm` | `cpm` | Number, 0 or more | Unadjusted contractual or nominal deal CPM, in the bid's currency. Informational. |
| `priorityAdjustedCpm` | `priority_adjusted_cpm` | Number, 0 or more | CPM-equivalent value the responder ranks the deal at, after any adjustment to its price (for example for pacing or delivery), in the bid's currency. Prebid.js ranks a trusted bid on this value instead of its `cpm`. Named `pacingAdjustedCpm` / `pacing_adjusted_cpm` in Prebid.js 11.43. |
| `onSchedule` | `on_schedule` | Number, 0 or more | Delivery relative to schedule. For example, `0.5` means half of the expected impressions have been served. Informational. |
| `priority` | `priority` | Integer | Relative precedence. Lower integers have higher priority; bids without one have the default priority of `12`. |
| `source` | `source` | Non-empty string | Since Prebid.js 11.45. Who validated the deal metadata. Responders don't set it: Prebid Server is meant to set `"adserver"` on metadata from bidders listed in the request's `ext.prebid.as.apb`. Informational: Prebid.js doesn't use it to decide whether to trust the metadata. |

Informational fields are available to analytics adapters and to the page, for example through [`pbjs.getBidResponses`](/dev-docs/publisher-api-reference/getBidResponses.html), but don't change how Prebid.js ranks bids.

### Validation

Bid adapters built on the [ORTB conversion library](https://github.com/prebid/Prebid.js/blob/master/libraries/ortbConverter/README.md), and bids from Prebid Server, read `ext.prebid.deal` like this:

* The whole object is ignored unless the bid has a non-empty `dealid`. A responder without a real deal ID for a campaign (for example a house campaign) needs to send a synthetic one.
* Only the fields above are copied, and only when they have the expected type. A field with another type, a negative number or an empty `source` is dropped, and the other fields are kept.
* `type` is always set, so a valid object always produces a `meta.deal`, even if all it has is `{ type: 0 }`.

### Which fields to send

Priority is compared first, then the ranking value. What a trusted bid gets depends on which of the two ranking fields it sends:

{: .table .table-bordered .table-striped }
| Fields sent | Priority | Ranked within its priority on |
| --- | --- | --- |
| `priority` and `priority_adjusted_cpm` | `priority` | `priority_adjusted_cpm` |
| Only `priority` | `priority` | the bid's `cpm` (the OpenRTB `price`) |
| Only `priority_adjusted_cpm` | `12` | `priority_adjusted_cpm` |
| Neither | `12` | the bid's `cpm`, as if there were no deal metadata |

Most responders don't need a `priority` for reservation campaigns. Leaving them at the default priority and sending a `priority_adjusted_cpm` lets them compete with programmatic demand at a value that reflects how urgently they need to deliver, while the best-paying bid still wins when a campaign is on schedule. Send a `priority` for campaigns that shouldn't compete on price:

* **Sponsorships:** a priority below 12 (for example 4), so they win over all bids at the default priority.
* **House campaigns:** a priority above 12 (for example 16), so they only fill when nothing at the default or a higher priority bids.

## Examples

All three examples answer this request for a 300x250 banner. A client-side bid adapter builds its own request; the deal metadata is only in the response.

```json
{
  "id": "req-1",
  "cur": ["USD"],
  "imp": [{
    "id": "imp-1",
    "tagid": "top-banner",
    "banner": { "format": [{ "w": 300, "h": 250 }] }
  }],
  "site": { "domain": "publisher.example", "page": "https://publisher.example/article" }
}
```

### Reservation deal behind schedule

The responder has a reservation campaign booked at a $4.00 CPM that has delivered 70% of its expected impressions so far. It raises the value it ranks the campaign at to $6.50, and keeps the default priority:

```json
{
  "id": "req-1",
  "cur": "USD",
  "seatbid": [{
    "seat": "exampleAdServer",
    "bid": [{
      "id": "bid-1",
      "impid": "imp-1",
      "price": 4.00,
      "dealid": "reservation-123",
      "adm": "<div>creative</div>",
      "adomain": ["advertiser.example"],
      "crid": "creative-1",
      "w": 300,
      "h": 250,
      "mtype": 1,
      "ext": {
        "prebid": {
          "deal": { "type": 2, "cpm": 4.00, "priority_adjusted_cpm": 6.50, "on_schedule": 0.7 }
        }
      }
    }]
  }]
}
```

The bid gets `meta.deal` of `{ type: 2, cpm: 4, priorityAdjustedCpm: 6.5, onSchedule: 0.7 }`. If the responder is trusted, it's ranked at $6.50, so it wins over an open market bid of $5.00. Its `cpm` stays $4.00. When the campaign catches up, the responder sends a lower `priority_adjusted_cpm`, and the open market bid wins again.

### Sponsorship

A sponsorship has to win the slot. The responder sends a priority below 12:

```json
{
  "id": "req-1",
  "cur": "USD",
  "seatbid": [{
    "seat": "exampleAdServer",
    "bid": [{
      "id": "bid-2",
      "impid": "imp-1",
      "price": 10.00,
      "dealid": "sponsor-456",
      "adm": "<div>creative</div>",
      "adomain": ["sponsor.example"],
      "crid": "creative-2",
      "w": 300,
      "h": 250,
      "mtype": 1,
      "ext": {
        "prebid": {
          "deal": { "type": 1, "cpm": 10.00, "priority": 4 }
        }
      }
    }]
  }]
}
```

If the responder is trusted, the bid has priority 4, so it wins over every bid at the default priority, even a $20.00 one. It's ranked on its `cpm` only against other bids with priority 4.

### House campaign at CPM 0

A house campaign fills the slot when nothing else bids. The responder sends a CPM of 0, a synthetic deal ID and a priority above 12:

```json
{
  "id": "req-1",
  "cur": "USD",
  "seatbid": [{
    "seat": "exampleAdServer",
    "bid": [{
      "id": "bid-3",
      "impid": "imp-1",
      "price": 0,
      "dealid": "house-789",
      "adm": "<div>house creative</div>",
      "adomain": ["publisher.example"],
      "crid": "creative-3",
      "w": 300,
      "h": 250,
      "mtype": 1,
      "ext": {
        "prebid": {
          "deal": { "type": 4, "priority": 16 }
        }
      }
    }]
  }]
}
```

Prebid.js drops 0 CPM bids by default. This bid is only kept if the publisher has also set [`allowHouseBids`](/dev-docs/publisher-api-reference/bidderSettings.html#213-allowhousebids) for the responder (since Prebid.js 11.45), or [`allowZeroCpmBids`](/dev-docs/publisher-api-reference/bidderSettings.html#27-allowzerocpmbids), which accepts all its 0 CPM bids. `type: 4` alone isn't enough, since the priority above 12 is what makes it a house bid. With priority 16, it only wins when no bid at the default or a higher priority is left.

## How Prebid.js uses deal metadata

### Trust

Prebid.js uses deal metadata for ranking only for bids from bidders the publisher trusts (since Prebid.js 11.44):

* Client-side bid adapters: [`bidderSettings[bidderCode].allowPriorityBids`](/dev-docs/publisher-api-reference/bidderSettings.html#212-allowprioritybids). It's read under the adapter's own code (its alias, if it runs under one), not from `standard`, and also covers bids the adapter makes under [alternate bidder codes](/dev-docs/publisher-api-reference/bidderSettings.html#29-allowalternatebiddercodes).
* Prebid Server bidders: [`s2sConfig.allowPriorityBids`](/dev-docs/modules/prebidServer.html), a list of bidder codes. Prebid.js only trusts bids whose seat is one of the listed bidders.

Bids from other bidders keep their `meta.deal`, but get the default priority and are ranked on `cpm`. An adapter can read `bidderRequest.allowPriorityBids` to tell its endpoint whether the publisher trusts it.

### Ranking

For trusted bids:

* **Priority first.** Each bid gets a `priority`: `meta.deal.priority` for trusted bids that have one, `12` for all other bids. Lower numbers win, and priority is compared before anything else.
* **Then the ranking value.** Within the same priority, the bid's desirability starts from `meta.deal.priorityAdjustedCpm` instead of `cpm`. That value goes through the bidder's [`bidCpmAdjustment`](/dev-docs/publisher-api-reference/bidderSettings.html#22-bidcpmadjustment), like the bid's `cpm` (for example a gross-to-net adjustment), then through [`bidDesirabilityAdjustment`](/dev-docs/publisher-api-reference/bidderSettings.html#23-biddesirabilityadjustment) if set.
* **The price doesn't change.** The bid's `cpm`, its price bucket targeting (`hb_pb`) and the price passed to the creative are the bid's own price, never the priority-adjusted CPM.

Priority and the ranking value decide:

* the winning bid, whose targeting goes in the top-bid keys (`hb_pb`, `hb_adid` and so on);
* the bids kept under [`sendBidsControl.bidLimit`](/dev-docs/publisher-api-reference/setConfig.html#setConfig-Send-Bids-Control);
* the order of a bidder's bids with [multibid](/dev-docs/modules/multibid.html);
* the bids returned by [`pbjs.getBestBids`](/dev-docs/publisher-api-reference/getBestBids.html).

[`pbjs.getHighestCpmBids`](/dev-docs/publisher-api-reference/getHighestCpmBids.html) picks each ad unit's winner on `cpm` alone, so pages that render the winner themselves should use `getBestBids`.

### Deal prioritization

[`sendBidsControl.dealPrioritization`](/dev-docs/publisher-api-reference/setConfig.html#setConfig-Send-Bids-Control) only applies within a priority: bids are ordered by priority first, then deals before non-deals, then by desirability. A higher-priority bid without a deal is kept over a lower-priority deal bid.

### Price floors

Priority doesn't bypass [price floors](/dev-docs/modules/floors.html). Floors are enforced on the bid's `cpm` when the bid is received, before priority or the priority-adjusted CPM is considered. Deal bids are exempt from floor enforcement unless `enforcement.floorDeals` is `true`. So by default, a priority deal or a 0 CPM house bid below the floor is still accepted, while with `floorDeals: true` it's rejected.

### Currency

Deal amounts are in the bid's currency (the response `cur`). When the [Currency module](/dev-docs/modules/currency.html) converts a bid, it converts `meta.deal.cpm` and `meta.deal.priorityAdjustedCpm` at the same rate as the bid's `cpm`.

## Bid adapters

Bid adapters that use the ORTB conversion library get `meta.deal` automatically: the endpoint only needs to return `ext.prebid.deal` on bids with a `dealid`.

Other adapters can set `meta.deal` themselves, on bids that also have a `dealId`. Prebid.js core doesn't validate a `meta.deal` set this way, so the adapter should only copy values with the types above:

```javascript
interpretResponse(serverResponse) {
  return serverResponse.body.bids.map(b => {
    const bid = {
      requestId: b.bidId,
      cpm: b.price,
      currency: 'USD',
      width: b.w,
      height: b.h,
      ad: b.adm,
      ttl: 300,
      creativeId: b.crid,
      netRevenue: true,
      dealId: b.dealId,
      meta: { advertiserDomains: b.adomain }
    };
    if (b.dealId && b.deal) {
      bid.meta.deal = { type: Number.isInteger(b.deal.type) ? b.deal.type : 0 };
      if (Number.isInteger(b.deal.priority)) bid.meta.deal.priority = b.deal.priority;
      if (Number.isFinite(b.deal.adjustedPrice) && b.deal.adjustedPrice >= 0) {
        bid.meta.deal.priorityAdjustedCpm = b.deal.adjustedPrice;
      }
    }
    return bid;
  });
}
```

See [How to Add a New Prebid.js Bidder Adapter](/dev-docs/bidder-adaptor.html#bidder-adaptor-Interpreting-the-Response) for the other bid response fields.

## Prebid Server

When a Prebid Server request includes a bidder listed in `s2sConfig.allowPriorityBids`, Prebid.js adds `ext.prebid.as` to the request (since Prebid.js 11.44):

```json
{
  "ext": {
    "prebid": {
      "as": { "ap": true, "apb": ["exampleAdServer"] }
    }
  }
}
```

`ap: true` means priority bids are allowed, and `apb` lists the requested bidders the publisher trusts. `ext.prebid.as` is omitted when no requested bidder is listed. Prebid.js doesn't rely on Prebid Server for trust: it applies `s2sConfig.allowPriorityBids` to the bids it receives itself.

Neither Prebid Server implementation (PBS-Go or PBS-Java) reads `ext.prebid.as` or returns the `ext.prebid.deal` object a bidder sends: both rebuild each bid's `ext.prebid` from the fields they support, so the deal metadata doesn't reach Prebid.js and `source` isn't set. Deal metadata therefore currently takes effect only for bids from client-side bid adapters.

For a responder that reaches the page through Prebid Server, such as an ad server bidding through an alias of an existing Prebid Server bidder:

* Send `dealid` and `ext.prebid.deal` anyway, so the bids rank by priority as soon as the Prebid Server host supports it. Prebid.js reads deal metadata only from `ext.prebid.deal`: Prebid Server keeps other keys in a bid's `ext`, but metadata placed there is ignored.
* Return bids under the bidder code itself, not an alternate bidder code: Prebid.js trusts only bids whose seat is listed in `s2sConfig.allowPriorityBids`.
* To use priority bids before then, call the responder through its client-side Prebid.js bid adapter, if it has one.

## Publisher setup

1. Check that the responder sends `ext.prebid.deal` (or sets `meta.deal` in its adapter), and agree on the priorities it uses: the default of 12 for price-competitive campaigns, below 12 for sponsorships, above 12 for house campaigns.
2. Trust the responder: `allowPriorityBids: true` in its [`bidderSettings`](/dev-docs/publisher-api-reference/bidderSettings.html#212-allowprioritybids), or its bidder code in `s2sConfig.allowPriorityBids` for Prebid Server. Use its own bidder code, or alias, not `standard`.
3. To accept its house bids at a 0 CPM, also set [`allowHouseBids: true`](/dev-docs/publisher-api-reference/bidderSettings.html#213-allowhousebids) in its `bidderSettings`, for client-side and Prebid Server bidders alike.
4. If you use [price floors](/dev-docs/modules/floors.html) with `enforcement.floorDeals: true`, check that the responder's deal bids are above the floor; house bids at 0 CPM aren't.
5. If the page renders the winner itself, use [`pbjs.getBestBids`](/dev-docs/publisher-api-reference/getBestBids.html), not `getHighestCpmBids`. If the winner goes to an ad server as key-values instead, the ad server still picks the final winner on price: with [`enableSendAllBids`](/dev-docs/publisher-api-reference/setConfig.html#setConfig-Send-All-Bids) (the default), every bidder's bidder-specific keys carry its own price bucket, so a $10 priority sponsorship would lose to a $20 bid there. To keep Prebid's priority winner, set `enableSendAllBids: false` (without `targetingControls.alwaysIncludeDeals`) or target the line items only on the top-bid keys, and create line items for the price buckets the trusted bids report, including the zero bucket for 0 CPM house bids.
6. Check the result in the browser: `pbjs.getBidResponses()` shows each bid's `meta.deal`, `priority` and `desirability`.

## Further reading

* [Ad Server Integration](/adops/ad-server-integration.html)
* [Deals in Prebid](/adops/deals.html)
* [pbjs.bidderSettings](/dev-docs/publisher-api-reference/bidderSettings.html)
* [Prebid Server module](/dev-docs/modules/prebidServer.html)
