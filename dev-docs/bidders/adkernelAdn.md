---
layout: bidder
title: AdKernelAdn
description: Prebid AdKernel Ad Delivery Network Bidder Adaptor
biddercode: adkernelAdn
pbjs: true
pbs: true
pbs_app_supported: true
media_types: banner, video, native
safeframes_ok: true
tcfeu_supported: true
usp_supported: true
coppa_supported: true
gpp_sids: tcfeu, usp
dsa_supported: false
schain_supported: true
dchain_supported: false
deals_supported: false
floors_supported: true
fpd_supported: true
ortb_blocking_supported: true
userId: all
gvl_id: 14
multiformat_supported: will-bid-on-any
prebid_member: false
sidebarType: 1
---

### Note

The AdkernelAdn Header Bidding adaptor requires setup and approval before beginning. Please reach out to <prebid@adkernel.com> for more details

### Bid Params

{: .table .table-bordered .table-striped }
| Name    | Scope    | Description     | Example              | Type      |
|---------|----------|-----------------|----------------------|-----------|
| `host`  | optional | Ad network host | `'tag.adkernel.com'` | `string`  |
| `pubId` | required | Publisher Id    | `102`                | `integer` |
