---
layout: bidder
title: Azberry
description: Prebid Azberry Bidder Adapter
biddercode: azberry
media_types: banner, video, native
multiformat_supported: will-bid-on-any
gvl_id: 1548
tcfeu_supported: true
usp_supported: true
coppa_supported: true
schain_supported: true
dchain_supported: false
dsa_supported: true
fpd_supported: true
deals_supported: true
floors_supported: true
safeframes_ok: true
prebid_member: false
ortb_blocking_supported: true
privacy_sandbox: no
endpoint_compression: true
pbjs: true
pbs: true
pbs_app_supported: true
sidebarType: 1
---

## Before You Begin

For questions or setup help, contact <prebid@azberry.com>.

Azberry issues you a sid, and it is required on every ad unit. See
[Bid Params](#bid-params) before you go live.

For full functionality in GDPR territories, please ensure Azberry is configured
in your CMP.

## Bid Params

{: .table .table-bordered .table-striped }

| Name  | Scope    | Description      | Example         | Type     |
|-------|----------|------------------|-----------------|----------|
| `sid` | required | Your Azberry sid | `'azberry_x_g'` | `string` |

```javascript
{
  bidder: 'azberry',
  params: {
    sid: 'azberry_x_g'
  }
}
```

Note:

* sid will be issued by Azberry. Contact <prebid@azberry.com> to get one.
* Use the same sid on every ad unit. The Prebid Server adapter sends one call
  per bid request, under the sid of the first impression. The Prebid.js adapter
  sends one call per distinct sid.

## User Sync

Azberry uses iframe user syncs. Make sure `userSync.filterSettings` allows them
for `azberry`: Prebid.js blocks iframe syncs by default, while Prebid Server
allows them unless you restrict them.

## Multi-format Ad Units

Azberry accepts banner, video and native, and will bid on any of the media
types present on an ad unit. If you define an ad unit with more than one media
type, Azberry may return a bid for each of them, and the highest bid competes
as usual.

## Testing

Contact <prebid@azberry.com> to have test bids enabled for your sid. Remember to
disable them before going live.
