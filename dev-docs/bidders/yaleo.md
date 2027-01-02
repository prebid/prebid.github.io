---
layout: bidder
title: Yaleo
description: Prebid Bidder Adapter for Yaleo
biddercode: yaleo
media_types: banner
tcfeu_supported: true
safeframes_ok: false
floors_supported: true
gvl_id: 783
pbjs: true
pbs: true
pbs_app_supported: true
sidebarType: 1
---

## Note

The Yaleo Bidding adapter requires setup before beginning. Please contact us at [hola@yaleo.com](mailto:hola@yaleo.com).

## Bid Params

{: .table .table-bordered .table-striped }

| Name             | Scope    | Description                                                                                                  | Example                                | Type      |
| ---------------- | -------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------- | --------- |
| `placementId`    | required | Yaleo placement identifier (UUID).                                                                           | `460a301d-a9f7-4104-b55f-2a3d4674a973` | `string`  |
| `memberId`       | optional | Member identifier.                                                                                           | `12345`                                | `integer` |
| `maxCpm`         | optional | Maximum CPM value in the auction currency. Bids with a CPM higher than the specified value will be rejected. | `2.5`                                  | `number`  |
| `forceDarkTheme` | optional | Renders the ad unit in the dark theme.                                                                       | `true`                                 | `boolean` |

## Configuration

The bidder endpoint can be overridden via global configuration for testing against a non-production environment. Only the approved HTTPS Yaleo endpoints are accepted (`https://bidder.yaleo.com/prebid` and `https://dev-bidder.yaleo.com/prebid`); any other value is ignored and the production endpoint is used.

```javascript
pbjs.setConfig({
  yaleo: {
    endpoint: 'https://dev-bidder.yaleo.com/prebid'
  }
});
```

## Test mode

To receive test bids, add `yaleo_test=true` to the page URL, e.g. `https://example.com/page?yaleo_test=true`. The Prebid.js adapter then sends the bid request with the OpenRTB `test: 1` flag.
