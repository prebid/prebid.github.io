---
layout: bidder
title: Primis
description: Prebid Primis Bidder Adapter
pbjs: true
pbs: false
biddercode: primis
gvl_id: 228
tcfeu_supported: true
usp_supported: true
gpp_sids: tcfeu
schain_supported: true
dchain_supported: false
floors_supported: true
userIds: all
media_types: banner, video, native
safeframes_ok: true
deals_supported: true
sidebarType: 1
fpd_supported: true
multiformat_supported: will-bid-on-any

---

## Bid Params

{: .table .table-bordered .table-striped }
| Name        | Scope     | Description      | Example            | Type     |
|-------------|-----------|------------------|--------------------|----------|
| `tagId`     | required* | Primis tag ID    | `"testnexx"`       | `string` |
| `placement` | required* | Primis placement | `"TEST_PLACEMENT"` | `string` |

\* Exactly one of `tagId` or `placement` is required; if both are passed, `tagId` takes precedence. Ask your account manager which one to use.

## TCF Consent

Requests are served by Nexx360, so the adapter declares two GVL IDs: 228 (Primis) and 965 (Nexx360). When TCF applies, both vendors need a legal basis.

## First Party Data

Publishers should use the `ortb2` method of setting [First Party Data](/features/firstPartyData).

## Test Parameters

```javascript
var adUnits = [
   // Banner adUnit
   {
      code: 'banner-div',
      mediaTypes: {
        banner: {
          sizes: [[300, 250], [300,600]]
        }
      },
      bids: [{
         bidder: 'primis',
         params: {
            tagId: 'testnexx'
         }
       }]
   },
   // Video adUnit
   {
        code: 'video1',
        mediaTypes: {
            video: {
                playerSize: [640, 480],
                context: 'instream'
            }
        },
        bids: [{
            bidder: 'primis',
            params: {
               tagId: 'testnexx'
            }
        }]
    },
     // Native adUnit
   {
        code: 'native1',
        mediaTypes: {
            native: {
                title: {
                    required: true
                },
                image: {
                    required: true
                },
                sponsoredBy: {
                    required: true
                }
            }
        },
        bids: [{
            bidder: 'primis',
            params: {
               tagId: 'testnexx'
            }
        }]
    }
];
```
