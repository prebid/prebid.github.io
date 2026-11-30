---
layout: bidder
title: Anzu Prebid
description: Prebid Anzu Prebid Server Bidder Adapter
biddercode: anzuprebid
pbjs: false
pbs: true
pbs_app_supported: true
gvl_id: 733
tcfeu_supported: true
dsa_supported: false
usp_supported: true
coppa_supported: true
gpp_sids: tcfeu, usnat, usstate_all, usp
schain_supported: true
dchain_supported: false
userId: none
media_types: banner, video, native
deals_supported: true
floors_supported: true
fpd_supported: true
ortb_blocking_supported: true
multiformat_supported: will-bid-on-one
privacy_sandbox: no
prebid_member: false
sidebarType: 1
---

## Registration

The Anzu Prebid adapter requires setup before use. Contact [prebid@anzu.io](mailto:prebid@anzu.io) to get your Anzu ID.

The adapter is available in Prebid Server only, for in-app traffic (banner, video and native). Site requests are not sent to Anzu.

## Bid Params

{: .table .table-bordered .table-striped }
| Name     | Scope    | Description                                                                                                                  | Example        | Type     |
| -------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------- | -------- |
| `anzuId` | required | Your Anzu ID, as provided by Anzu. Lowercase letters, digits and `.`, `_`, `~`, `-` only, at most 64 characters.              | `'anzu-pub-1'` | `string` |

Parameter names are case-sensitive.

Requests for imps with the same `anzuId` are sent to Anzu together.

## Example

Prebid Mobile SDK publishers set these params in the impression-level stored request (the SDK's Config ID) on their Prebid Server:

```json
{
  "ext": {
    "prebid": {
      "bidder": {
        "anzuprebid": {
          "anzuId": "anzu-pub-1"
        }
      }
    }
  }
}
```

Publishers that call Prebid Server's `/openrtb2/auction` endpoint directly can put the same `anzuprebid` object in `imp[].ext.prebid.bidder`.

## Test Requests

The Anzu ID `example` returns an example bid for every banner, video and native imp, so an integration can be checked before a real Anzu ID is set up.

## First Party Data

The adapter forwards the full OpenRTB 2.6 request to Anzu without modification, so first-party data in `app`, `app.content`, `app.ext.data`, `user.data` and `user.ext.data` reaches Anzu's bid endpoint.
