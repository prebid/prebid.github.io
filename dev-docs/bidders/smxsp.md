---
layout: bidder
title: SmartXSP
description: SmartXSP Bidder Adapter
biddercode: smxsp
media_types: banner
tcfeu_supported: true
dsa_supported: false
gvl_id: 1338
gpp_supported: false
dchain_supported: false
usp_supported: false
coppa_supported: false
schain_supported: false
deals_supported: false
floors_supported: true
fpd_supported: false
safeframes_ok: true
userIds: none
pbjs: true
pbs: false
pbs_app_supported: false
prebid_member: false
multiformat_supported: will-bid-on-any
ortb_blocking_supported: false
endpoint_compression: false
privacy_sandbox: 'no'
sidebarType: 1
---

## Note

SmartXSP bids with the publisher's own SmartXSP ad server line items and the
SmartXSP DSP. Bids are net, in EUR. The adapter sets no
cookies and performs no user sync; without TCF consent, bids are contextual
only. A SmartXSP publisher account is required: contact
[prebid@smartxsp.io](mailto:prebid@smartxsp.io).

## Bid Params

{: .table .table-bordered .table-striped }
| Name        | Scope    | Description                                                                                                  | Example                                | Type              |
|-------------|----------|--------------------------------------------------------------------------------------------------------------|----------------------------------------|-------------------|
| `accountId` | required | SmartXSP publisher account ID                                                                                | `12`                                   | `integer, string` |
| `unit`      | optional | SmartXSP ad unit path; defaults to the imp `tagid`, then the ad unit code                                    | `'home/top'`                           | `string`          |
| `kv`        | optional | Key-values for SmartXSP line item targeting. Keys are strings; each value is a string or an array of strings | `{section: 'sport', tags: ['a', 'b']}` | `object`          |
| `test`      | optional | Always returns a fixed, non billable test bid                                                                | `true`                                 | `boolean`         |

## Test Parameters

```javascript
var adUnits = [{
  code: 'test-div',
  mediaTypes: { banner: { sizes: [[300, 250]] } },
  bids: [{
    bidder: 'smxsp',
    params: { accountId: 1, test: true }
  }]
}];
```
