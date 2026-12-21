---
layout: bidder
title: RTBHouse
description: Prebid RTB House Bidder Adapter
gvl_id: 16
tcfeu_supported: true
usp_supported: false
coppa_supported: false
gpp_supported: true
dsa_supported: true
pbjs: true
pbs: true
biddercode: rtbhouse
prebid_member: true
floors_supported: true
fpd_supported: true
safeframes_ok: true
media_types: banner, native, video (s2s only)
schain_supported: true
userIds: id5Id, identityLink, pubProvidedId
pbs_app_supported: true
ortb_blocking_supported: partial
multiformat_supported: will-bid-on-any
privacy_sandbox: topics
sidebarType: 1
endpoint_compression: true
deals_supported: false
---

## Bid Params

{: .table .table-bordered .table-striped }
| Name          | Scope    | Description                                               | Example             | Type     |
|---------------|----------|-----------------------------------------------------------|---------------------|----------|
| `publisherId` | required | Unique publisher ID                                       | `'ABCDEF'`          | `string` |
| `region`      | required | Assigned region                                           | `'prebid-eu'`       | `string` |
| `bidfloor`    | optional | Minimal CPM value                                         | `0.01`              | `float`  |
| `channel`     | optional | Inventory channel identifier, limited to 50 characters    | `Partner 1 - News`  | `string` |

### Please note

* Since 4.43 the bidfloor param will be ignored if a value is specified via floor module.

* The channel param is available starting from Prebid 6.6.0. Please reach your RTBHouse representative for details on how to enable and use the channel param.

* Video is supported only by the Prebid Server adapters. Support was added in:
  * PBS Go v4.12.0 (released Dec 7, 2026)
  * PBS Java v3.1.0 (released May 29, 2024)

## ORTB Blocking

RTB House supports blocking advertisers in `badv` and categories in `bcat` parameters.
The blocked advertisers/categories list has no length limitation, but response timeout is more likely to occur as the number of entries grow.
Blocked advertisers list (`badv`) is an array of domains as strings.
Blocked categories list (`bcat`) is an array of IAB categories as strings.

For example:

### Globally defined ORTB Blocking

```javascript
pbjs.setConfig({
  ortb2: {
    badv: ["domain1.com", "domain2.com"],
    bcat: ["IAB23-1", "IAB23-5", "IAB25-3", "IAB25-2"]
  }
)};
```

### ORTB Blocking specific only to rtbhouse bidder

```javascript
pbjs.setBidderConfig({
  bidders: ['rtbhouse'],
  config:{
    ortb2: {
      badv: ["domain1.com", "domain2.com"],
      bcat: ["IAB23-1", "IAB23-5", "IAB25-3", "IAB25-2"]
    }
  }
});
```

## Setting up the Prebid Server Adapter

If you’re a Prebid Server host company looking to enable the RTB House server-side adapter, you'll need to contact <prebid@rtbhouse.com>. They will guide you through the process. Do not use the default bidder config file as it will require custom partner code to be entered. It will be provided by RTB House.
