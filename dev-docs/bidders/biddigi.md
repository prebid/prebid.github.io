---
layout: bidder
title: BidDigi
description: Prebid BidDigi Bidder Adapter
biddercode: biddigi
sidebarType: 1
pbjs: true
pbs: true
pbs_app_supported: true
prebid_member: false
media_types: banner, video, native
multiformat_supported: will-bid-on-one
safeframes_ok: true
gvl_id: none
gdpr_supported: true
usp_supported: true
coppa_supported: true
dsa_supported: false
gpp_sids: tcfeu, tcfca, usnat, usstate_all, usp
schain_supported: true
dchain_supported: false
deals_supported: false
floors_supported: true
fpd_supported: true
userId: all
---

## Note

BidDigi is a programmatic SSP. This adapter connects to BidDigi's own OpenRTB 2.5+ auction
endpoint, letting any Prebid.js publisher request bids from BidDigi's demand.

The adapter is built on `ortbConverter`, so first-party data, EIDs, SupplyChain, GDPR/TCF,
US Privacy, GPP and COPPA signals are forwarded from `ortb2` unmodified, and price floors are
read through the Price Floors module's `getFloor()`. A `bidfloor` supplied in `params` is used
only when the Price Floors module has not already set one.

## Bid Params

{: .table .table-bordered .table-striped }
| Name | Scope | Description | Example | Type |
| ------ | ----- | ----------- | ------- | ---- |
| `placementId` | required | BidDigi placement identifier, from your BidDigi dashboard | `'placement-123'` | `string` |
| `publisherId` | required | BidDigi publisher/account identifier | `'publisher-abc'` | `string` |
| `region` | optional | Routes the bid request to a regional BidDigi endpoint. Defaults to `'in'`. | `'in'`, `'us'` | `string` |
| `bidfloor` | optional | Per-imp floor override, in `bidfloorcur` (defaults to INR). Ignored when the Price Floors module supplies a floor. | `12.5` | `float` |
| `bidfloorcur` | optional | Currency of `bidfloor` | `'INR'` | `string` |

## Test Parameters

```js
const adUnits = [
  {
    code: 'banner-div',
    mediaTypes: {
      banner: {
        sizes: [[300, 250], [300, 600]],
      },
    },
    bids: [
      {
        bidder: 'biddigi',
        params: {
          placementId: 'placement-123',
          publisherId: 'publisher-abc',
        },
      },
    ],
  },
  {
    code: 'video-div',
    mediaTypes: {
      video: {
        context: 'instream',
        playerSize: [640, 480],
        mimes: ['video/mp4'],
        protocols: [2, 5],
        minduration: 5,
        maxduration: 30,
      },
    },
    bids: [
      {
        bidder: 'biddigi',
        params: {
          placementId: 'placement-video-1',
          publisherId: 'publisher-abc',
          region: 'us',
        },
      },
    ],
  },
  {
    code: 'native-div',
    mediaTypes: {
      native: {
        title: { required: true, len: 80 },
        image: { required: true },
        sponsoredBy: { required: true },
        clickUrl: { required: true },
        body: { required: false },
      },
    },
    bids: [
      {
        bidder: 'biddigi',
        params: {
          placementId: 'placement-native-1',
          publisherId: 'publisher-abc',
        },
      },
    ],
  },
];
```

## Prebid Server

BidDigi is also available as a Prebid Server bidder. Prebid Server calls BidDigi's OpenRTB 2.6
endpoint server-to-server and authenticates each call with a seat key issued by BidDigi when the
integration is onboarded. The seat key is sent as an `Authorization` header and is removed from
the bid request body, so it never appears in debug output or stored auction records. Prebid
Server bids are not enabled for EEA traffic until BidDigi holds an IAB Europe GVL vendor ID.

### Prebid Server Bid Params

{: .table .table-bordered .table-striped }
| Name | Scope | Description | Example | Type |
| ------ | ----- | ----------- | ------- | ---- |
| `seatKey` | required | Seat key issued by BidDigi for this integration | `'bds_xxxxxxxx'` | `string` |
| `placementId` | optional | BidDigi placement identifier for this ad unit | `'placement-123'` | `string` |

There is no publisher parameter: BidDigi identifies the publisher from the seat key together with
`site.domain` or `app.bundle`.

```json
{
  "imp": [
    {
      "id": "imp-1",
      "banner": { "format": [{ "w": 300, "h": 250 }] },
      "ext": {
        "prebid": {
          "bidder": {
            "biddigi": {
              "seatKey": "bds_xxxxxxxx",
              "placementId": "placement-123"
            }
          }
        }
      }
    }
  ]
}
```
