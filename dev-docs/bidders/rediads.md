---
layout: bidder
title: Rediads
description: Prebid Rediads Bidder Adapter
biddercode: rediads
prebid_member: false
media_types: banner, video, native
pbjs: true
pbs: true
tcfeu_supported: false
usp_supported: true
coppa_supported: false
schain_supported: true
dchain_supported: false
safeframes_ok: false
deals_supported: false
floors_supported: true
fpd_supported: true
userIds: rediadsId
ortb_blocking_supported: partial
privacy_sandbox: no
multiformat_supported: will-bid-on-one
sidebarType: 1
---

## Bid Params

{: .table .table-bordered .table-striped }

| Name       | Scope    | Description                                                                                             | Example      | Type              |
| ---------- | -------- | ------------------------------------------------------------------------------------------------------- | ------------ | ----------------- |
| account_id | required | Account ID generated on the Rediads Platform.                                                           | `'123xyz'`   | string or integer |
| endpoint   | optional | Only to be used if RediAds team provides you with one. In Prebid.js it must be a plain sub-domain name. | `'bidding2'` | string            |
| slot       | optional | Unique identifier for the ad slot generated on the platform.                                            | `'54321'`    | string or integer |

---

## Debugging and Test Bids

Add `#rediads_debug=<options>` to the page URL. Options are comma separated:

{: .table .table-bordered .table-striped }

| Option    | Effect                                                                 |
| --------- | ---------------------------------------------------------------------- |
| `staging` | Send bids to the RediAds staging endpoint                              |
| `test`    | Mark the request as a test (`test: 1`) to get test bids                |
| `raw`     | Send the request body uncompressed, without turning on `pbjs_debug`    |
| `log`     | Print the RediAds request and response in the browser console          |
| `all`     | All of the above                                                       |

For example: `https://domain.com/page#rediads_debug=test,log`

The older `#rediads-test-bids` and `#rediads-staging` hashes still work.

---

## Gzip

Prebid.js can gzip the request body. It is off by default; turn it on with:

```javascript
pbjs.setConfig({ rediads: { gzipEnabled: true } });
```

Prebid.js sends the body uncompressed in debug mode and in browsers without gzip support.

---

## User Sync

In Prebid.js the adapter returns one iframe sync per page, with the GDPR, US Privacy and GPP values when present. Allow iframe syncs for `rediads` to use it:

```javascript
pbjs.setConfig({
  userSync: {
    filterSettings: {
      iframe: { bidders: ['rediads'], filter: 'include' }
    }
  }
});
```

---

## AdUnit Examples

### AdUnit Format for Banner

```javascript
var adUnits = [
  {
    code: 'test-div',
    mediaTypes: {
      banner: {
        sizes: [[300, 250], [300, 600]]
      }
    },
    bids: [
      {
        bidder: 'rediads',
        params: {
          account_id: '12345',
          slot: '54321'
        }
      }
    ]
  }
];
```

## First Party Data Support
The following fields are supported for First Party Data (FPD):

- `ortb2.site.*`
- `ortb2.publisher.*`
- `ortb2.content.*`
- `ortb2.devices.locations parameters`

For additional implementation or support, contact us at <support@rediads.com>.

## User ID Support

The Rediads bidder supports the `rediadsId` user ID submodule. To build both together:

```bash
gulp build --modules=rediadsBidAdapter,userId,rediadsIdSystem
```
