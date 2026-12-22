---
layout: api_prebidjs
title: pbjs.yield
description: yield setting
sidebarType: 1
---

`pbjs.yield` is a property of the `pbjs` global, not a [`setConfig`](/dev-docs/publisher-api-reference/setConfig.html) option. When it is `true` (the default since version 10), [pbjs.processQueue](/dev-docs/publisher-api-reference/processQueue.html) yields the main browser thread after executing each command in the queue (`pbjs.que` / `pbjs.cmd`), to improve UX (and some related metrics such as [interaction to next paint](https://web.dev/articles/inp)).

In browsers that do not implement [`scheduler.yield`](https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield), queued commands still run asynchronously, one after another, each after a resolved promise; the main thread is not actually yielded.

You can disable yielding by setting `pbjs.yield` to `false`:

```javascript
pbjs.yield = false;

pbjs.que.push(/* ... */)
```

Setting `pbjs.yield` to `false` also impacts the default value of [`auctionOptions.viewabilityMeasurement`](/dev-docs/publisher-api-reference/setConfig.html#auction-options).

## `pbjs.yield` and `auctionOptions.yield`

`pbjs.yield` does not make auctions yield between bid adapter calls; for that, see [`auctionOptions.yield`](/dev-docs/publisher-api-reference/setConfig.html#auctionOptions-yield) (since Prebid.js 11.41). The two settings are independent:

{: .table .table-bordered .table-striped }
| Setting | Where it is set | Yields between | Default | Browsers without `scheduler.yield` | Side effects |
| --- | --- | --- | --- | --- | --- |
| `pbjs.yield` | `pbjs.yield = false`, on the `pbjs` global | Commands in `pbjs.que` / `pbjs.cmd` | `true` | Commands run asynchronously, but the main thread is not yielded | `false` makes `auctionOptions.viewabilityMeasurement` default to `'boundingBox'` |
| `auctionOptions.yield` | `pbjs.setConfig({auctionOptions: {yield: true}})` | Bid adapter calls in an auction | `false` in 11.x, `true` starting in 12.0 | No effect; adapters are called back to back | None |
