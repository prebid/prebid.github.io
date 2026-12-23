---
layout: analytics
title: GoAdserver
description: GoAdserver Analytics Adapter
modulecode: goadserver
---

## Registration

The adapter reports to the publisher's own GoAdserver deployment. It needs the deployment's domain and the publisher's SSP campaign token, the same token the [goadserver bidder](/dev-docs/bidders/goadserver.html) uses, from the GoAdserver panel. For setup, contact <support@goadserver.com>.

## What it sends

Prebid.js auction events, batched and sent as a `text/plain` POST with `keepalive` to `https://{host}/openrtb2/analytics`: `auctionInit`, `bidRequested` and `bidTimeout` (one event per bid), `bidResponse`, `bidWon` and `auctionEnd`. Each event carries only auction data: the auction ID, ad unit code, bidder, bid ID, CPM and currency, media type, size, creative ID and response time. The batch also carries the page's hostname. It sends no user identifiers and no cookies.

Events for an auction are sent when it ends, other events every `flushInterval` milliseconds, and anything still queued when the page is hidden. Sending runs as low-priority background work. The publisher sees the results in the Prebid analytics report of their GoAdserver panel: bid rate, timeout rate, win rate, CPMs, revenue and response times per bidder, ad unit, domain, day and media type.

## Analytics Options

{: .table .table-bordered .table-striped }

| Name | Scope | Description | Example | Type |
| --- | --- | --- | --- | --- |
| `host` | required | The GoAdserver deployment's domain. Events are sent to `https://{host}/openrtb2/analytics`. | `'ads.example.com'` | `string` |
| `token` | required | The publisher's SSP campaign token from the GoAdserver panel. Events are attributed to the publisher by it. | `'a1b2c3d4'` | `string` |
| `flushInterval` | optional | Milliseconds between batch sends (default `5000`). The end of an auction always sends at once. | `5000` | `number` |

## Example Configuration

```js
pbjs.enableAnalytics({
  provider: 'goadserver',
  options: {
    host: 'ads.example.com',
    token: 'a1b2c3d4'
  }
});
```
