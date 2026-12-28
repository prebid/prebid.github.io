---
layout: api_prebidjs
title: pbjs.registerBidAdapter(adapter, bidderCode, spec)
description: registerBidAdapter API
sidebarType: 1
---

Registers a bid adapter at runtime from page code, without building it into the Prebid.js bundle. Use it for a custom or private adapter, or to try out an adapter during development.

**Kind**: static method of `pbjs`.

**Request Params:**

{: .table .table-bordered .table-striped }

| Param | Type | Description |
| --- | --- | --- |
| `adapter` | `null` | Ignored. Pass `null`. |
| `bidderCode` | `string` | Code that identifies the adapter in ad units and targeting. Use the same value as `spec.code`. |
| `spec` | `object` | A bidder spec: the same object a bid adapter module passes to `registerBidder`. See the [bidder adapter guide](/dev-docs/bidder-adaptor.html) for every property. |

The spec needs at least `code`, `isBidRequestValid`, `buildRequests` and `interpretResponse`. Optional properties such as `supportedMediaTypes`, `gvlid`, `getUserSyncs`, `onBidWon` and `onTimeout` work the same as in a bid adapter module.

Call `registerBidAdapter` before the auction that uses the bidder, for example at the start of a `pbjs.que` callback. No build changes are needed: the bundle only needs the Prebid.js core.

**Example**

```javascript
const spec = {
  code: 'mybidder',
  supportedMediaTypes: ['banner'],

  isBidRequestValid(bid) {
    return typeof bid.params?.placementId === 'string';
  },

  buildRequests(validBidRequests, bidderRequest) {
    return {
      method: 'POST',
      url: 'https://ads.mybidder.example/bid',
      data: JSON.stringify({
        page: bidderRequest.refererInfo?.page,
        imps: validBidRequests.map(bid => ({
          id: bid.bidId,
          placementId: bid.params.placementId,
          sizes: bid.mediaTypes.banner.sizes
        }))
      })
    };
  },

  interpretResponse(serverResponse, request) {
    const bids = serverResponse.body?.bids || [];
    return bids.map(bid => ({
      requestId: bid.impId, // the bidId sent in buildRequests
      cpm: bid.price,
      currency: 'USD',
      width: bid.w,
      height: bid.h,
      ad: bid.adm,
      ttl: 300,
      creativeId: bid.crid,
      netRevenue: true,
      meta: {
        advertiserDomains: bid.adomain || []
      }
    }));
  },

  getUserSyncs(syncOptions) {
    if (syncOptions.pixelEnabled) {
      return [{ type: 'image', url: 'https://sync.mybidder.example/pixel' }];
    }
    return [];
  }
};

pbjs.que.push(function () {
  pbjs.registerBidAdapter(null, 'mybidder', spec);

  pbjs.addAdUnits([{
    code: 'div-banner-1',
    mediaTypes: {
      banner: { sizes: [[300, 250], [300, 600]] }
    },
    bids: [{
      bidder: 'mybidder',
      params: { placementId: 'abc123' }
    }]
  }]);

  pbjs.requestBids({
    bidsBackHandler: function () {
      // send targeting to the ad server
    }
  });
});
```

An adapter registered this way can be aliased with [`pbjs.aliasBidder`](/dev-docs/publisher-api-reference/aliasBidder.html), for example `pbjs.aliasBidder('mybidder', 'mybidderAlias')` after the `registerBidAdapter` call. The `aliases` property of the spec is not processed by `registerBidAdapter`.

## Legacy adapter functions

`registerBidAdapter` also accepts a two-argument form, `pbjs.registerBidAdapter(adapterFn, bidderCode)`, where `adapterFn` is a function returning an object with a `callBids` method. This form predates bidder specs and is not recommended: adapters should use the spec form above.
