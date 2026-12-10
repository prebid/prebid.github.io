---
layout: bidder
title: Panxo
description: Prebid Panxo Bidder Adapter
biddercode: panxo
tcfeu_supported: true
gvl_id: 1527
usp_supported: true
coppa_supported: true
gpp_sids: tcfeu, tcfca, usnat, usstate_all, usp
schain_supported: true
dchain_supported: true
dsa_supported: true
floors_supported: true
fpd_supported: true
userIds: all
media_types: banner, video, native
safeframes_ok: true
deals_supported: false
pbjs: true
pbs: true
pbs_app_supported: true
prebid_member: true
multiformat_supported: will-bid-on-one
ortb_blocking_supported: false
privacy_sandbox: no
sidebarType: 1
---

## Before You Begin

Register at [app.panxo.ai](https://app.panxo.ai) for a bidder `propertyKey` and
an RTD `siteId`. Include and configure the
[Panxo RTD provider](/dev-docs/modules/panxoRtdProvider.html): it classifies AI
visits, and the Panxo runtime it loads writes the Panxo ID (see
[User ID](#user-id)). The adapter accepts absent RTD signals and bids without
them.

This page describes the adapter in Prebid.js PANXO_ID_PREBID_VERSION and later.
For earlier versions, see [Version History](#version-history).

## Version History

{: .table .table-bordered .table-striped }
| Prebid.js | Adapter |
| --- | --- |
| 10.23.0 to 11.47.0 | OpenRTB 2.5 adapter: banner only, and no request without the Panxo ID |
| 11.48.0 to the release before PANXO_ID_PREBID_VERSION | OpenRTB 2.6 adapter without the Panxo ID, `site.page`, `site.ref`, GPID, EIDs or user sync |
| PANXO_ID_PREBID_VERSION and later | OpenRTB 2.6 adapter described on this page |

## Property-key migration restriction

The adapter does not support path-scoped zone keys. The `/openrtb/2.6/bid`
endpoint rejects a key whose trusted zone configuration has a non-root
`pathPrefix`. The adapter sends `site.page` as inventory context only; it does
not authorize a path-scoped key.

Before moving an existing `propertyKey` to this adapter, confirm its trusted
inventory scope. An ordinary host-based property or root-zone success does not
prove section membership. Root-zone keys retain their host, device and other
authorization checks. An unknown key scope is not evidence of compatibility; do
not silently substitute a host or root-zone key to make a request bid.

Contact Panxo before moving a path-scoped key.

## Bid Params

{: .table .table-bordered .table-striped }
| Name | Scope | Description | Example | Type |
| --------------- | ---------- | -------------------------------------------------- | ---------------------- | ---------- |
| `propertyKey` | required | Property identifier from Panxo dashboard | `'abc123def456'` | `string` |
| `floor` | deprecated, legacy Prebid.js only | Legacy CPM fallback in USD; use standard Price Floors rules/defaults or an OpenRTB floor for new configurations | `0.50` | `number` |

For new configurations, use publisher-controlled Price Floors rules/defaults
or a static OpenRTB floor. The legacy JS `params.floor` is deprecated but remains
available in USD when no standard floor control is active. Existing fallback
values must not be relabeled as the ad-server currency during migration.

An active Price Floors model controls the floor even when a rule yields zero,
null, no match, an A/B skip or `noFloorSignalBidders`. Those cases do not restore
the legacy bidder fallback. If the module reports no floor data, the existing
fallback remains available. Without active Price Floors control, JS preserves
an explicit `ortb2Imp.bidfloor` and `bidfloorcur` before considering the legacy
parameter; an omitted OpenRTB floor currency means USD.

Panxo transport uses USD. The adapter requests floors in USD and uses Prebid's
configured Currency module to convert any foreign impression or deal floor.
A positive floor without a valid rate causes that impression to be skipped;
the amount is never relabeled, ignored or replaced with a legacy fallback.
Zero can be normalized without a rate. Publisher inputs and other impressions
are preserved. Prebid converts the returned USD bid to the configured ad-server
currency after adapter response validation.

For Prebid Server, configure standard floors through its core or supply OpenRTB
`imp.bidfloor` and `bidfloorcur`. The Server adapter converts copied impression
and deal floors to USD using PBS currency rates, while the exchange retains the
original auction currency. It does not read `params.floor`. Migrate the legacy
value to an equivalent standard
rule/default before changing routes; `floorMin` is a mandatory minimum and is
not an equivalent fallback. Keep explicit zero and skip behavior in migration
checks. If a static positive floor is also present, both the pinned
Prebid.js-to-PBS serializer and PBS core floor processing can retain it when a
dynamic rule returns zero. Resolve that configuration conflict before asserting
equivalence across routes.

## Setup Example

```bash
gulp build --modules=panxoBidAdapter,rtdModule,panxoRtdProvider
```

```javascript
pbjs.setConfig({
    realTimeData: {
        auctionDelay: 300,
        dataProviders: [{
            name: 'panxo',
            waitForIt: true,
            params: { siteId: 'YOUR_SITE_ID' }
        }]
    }
});
```

Allow the adapter to read the Panxo ID, keeping any existing bidder settings:

```javascript
pbjs.bidderSettings = pbjs.bidderSettings || {};
pbjs.bidderSettings.panxo = Object.assign({}, pbjs.bidderSettings.panxo, {
    storageAllowed: ['html5']
});
```

```javascript
var adUnits = [{
    code: 'banner-ad',
    mediaTypes: {
        banner: {
            sizes: [[300, 250], [728, 90]]
        }
    },
    bids: [{
        bidder: 'panxo',
        params: {
            propertyKey: 'your-property-key'
        }
    }]
}];
```

## User ID

The Panxo runtime that the RTD provider loads writes a first-party Panxo ID to
local storage under `panxo_uid`, outside Prebid's storage manager. The adapter
reads it through the storage manager, never writes it, and sends it as
`user.buyeruid` only when all of these hold:

- `pbjs.bidderSettings.panxo.storageAllowed` is `true` or includes `'html5'`.
  Prebid.js denies bidders storage by default, so this is required on every
  Prebid.js version. For aliases, Prebid reads the `panxo` entry.
- The `transmitUfpd` and `transmitEids` activities are both allowed for the
  bidder.
- Where GDPR applies, the TCF consent grants Purpose 1. With the
  [tcfControl](/dev-docs/modules/tcfControl.html) module, reading also requires
  vendor 1527 consent and sending requires Purpose 4; an alias needs
  `useBaseGvlid: true`.
- COPPA does not apply, and the US Privacy string does not opt out of sale.
- The publisher has not set `ortb2.user.buyeruid`; a non-empty publisher value
  is sent instead.

Prebid's activity controls, such as the `gppControl_usnat` module, enforce GPP
opt-outs. Without the Panxo ID the adapter still bids. EIDs from User ID modules
are forwarded as Prebid core leaves them (see
[First Party Data](#first-party-data)).

## First Party Data

The adapter forwards First Party Data from `ortb2` and `ortb2Imp`:

- `site`: all fields. `page` and `ref` are sent as they are in `ortb2.site`,
  where Prebid core fills them from the page unless the publisher sets them; an
  empty publisher value suppresses the field. An explicit `ortb2.app` is sent
  instead of `site`, and DOOH requests (`ortb2.dooh`) carry no `site`.
- `user`: consent, `buyeruid`, `eids`, `ext.eids` and `data` as Prebid core
  leaves them after its `transmitEids` and `transmitUfpd` activity checks.
  Other user fields are not sent.
- `device`: all fields and `device.ext`, except IFA, hashed device IDs, IP
  addresses and `device.ext.panxo`, which is never sent.
- `regs` and `source`, including supply chain data and the transaction ID that
  core leaves.
- `ortb2Imp`: media, placement, PMP and floor fields, and `imp.ext` as core
  leaves it, including the GPID (`imp.ext.gpid`), `imp.ext.data` and
  `imp.ext.tid`. Core adds transaction IDs only when
  [`enableTIDs`](/dev-docs/publisher-api-reference/setConfig.html#setConfig-enableTIDs)
  is set and the `transmitTid` activity allows them.

The top-level request `ext` is not sent. In `site.ext.data.panxo` and
`app.ext.data.panxo` the adapter keeps only a boolean `ai`; for app requests it
moves the RTD context from `site` to `app`.

## User Sync

The adapter returns one image sync,
`https://panxo-sys.com/usersync?source=prebid`, adding `gdpr`, `gdpr_consent`,
`us_privacy`, `gpp` and `gpp_sid` when Prebid supplies them. Where GDPR applies,
it requires TCF Purpose 1, and it returns no sync when COPPA applies. It returns
no iframe sync.

Prebid's default
[user sync configuration](/dev-docs/publisher-api-reference/setConfig.html#setConfig-Configure-User-Syncing)
allows image syncs for every bidder. No sync runs when:

- `userSync.filterSettings.image` or `userSync.filterSettings.all` excludes
  `panxo`;
- the bidder is an alias and `userSync.aliasSyncEnabled` is not set;
- the browser is Safari, Firefox or Chrome on iOS, or has cookies disabled.

The sync sets Panxo's `_psid` cookie on `panxo-sys.com`. Panxo's server does not
set `_psid` without valid consent or after a US opt-out (USP, or GPP with US
sections), and on a US opt-out it expires an existing `_psid`. `_psid` is
Panxo's browser identifier on `panxo-sys.com`. Panxo uses it to recognise the
browser and to match the user IDs of its demand partners established through
user syncs. Bid requests carry it
only when Prebid allows request credentials: the `accessRequestCredentials`
activity, governed by `deviceAccess` and, with tcfControl, Purpose 1.
When Prebid Server sends the `_psid` value as `user.buyeruid`, Panxo uses it
as it uses `panxo_uid`.

## Prebid Server

Up to the release that includes
[prebid-server#5152](https://github.com/prebid/prebid-server/pull/5152), the
Server adapter sends consent but no user IDs, EIDs or other `user` data. It
omits `site.page`, `site.ref`, `imp.ext` (including the GPID), `device.ext`,
IFA, hashed device IDs, IP addresses and the top-level request `ext`, and
registers no user sync.

From that release, the Server adapter forwards `user`, the device IDs and the IP
addresses as Prebid Server core leaves them after its TCF, COPPA, US privacy and
GPP enforcement. When COPPA applies, it also removes the EIDs, `user.data`,
`user.ext.data`, `user.keywords`, `user.kwarray`, `user.customdata` and
`device.ext.ifv`, which core leaves. It also forwards `site.page`, `site.ref`,
`imp.ext` without the Prebid-internal `bidder` and `prebid` keys, and
`device.ext` without `device.ext.panxo`, which is never sent. It registers a
redirect user sync to `https://panxo-sys.com/usersync`.

In both cases it keeps only a boolean `ai` in `site.ext.data.panxo` and
`app.ext.data.panxo`, and does not send the top-level request `ext`.

## Additional Notes

- **Net Revenue**: Bids are returned as net revenue.
- **Prebid.js TTL**: A finite OpenRTB `bid.exp` of at least one second is rounded down and capped at 300 seconds. If absent, non-finite or smaller, the adapter uses 300 seconds (5 minutes). This describes the client adapter; PBS expiration follows its own core configuration.
- **Media and App Readiness**: The adapter supports banner, video and native transport across `site` and `app` inventory. CTV uses standard Video + `app` + connected-TV `device.devicetype`; InApp uses `app`. Audio is unsupported.
- **Currency**: Panxo requests and responses use USD. Prebid's configured currency service converts foreign impression/deal floors before transport and converts returned bids to the publisher's currency afterward. Positive floors without a valid rate reject their impression. Malformed explicit ad-server currency values fail closed. The legacy `params.floor` and notice prices retain their USD denomination.
- **Request Validation**: Property key, Banner sizes, Video parameters, Native request and privacy signals are normalized and type-checked before a bid request is emitted; Prebid's `gpp_sid = -1` no-applicable-section sentinel is supported without accepting malformed mixed values
- **Private Deals**: The ordinary endpoint does not support private deals. Impressions with `pmp.private_auction: 1` receive no bid; open-auction siblings remain eligible. Transporting optional deal fields does not establish deal matching or fulfillment.
- **Response Validation**: Request/bid/impression IDs, currency, requested media type, dimensions, price and media-specific creative markup must match the grouped request; omitted `mtype` is accepted only for a single-format impression, optional notification/deal/TTL fields are sanitized, and omitted response currency means USD per OpenRTB
- **Safeframes**: Supported
- **Advertiser Domains**: Available in bid responses at `meta.advertiserDomains`
- **Bid Transparency**: Standard `adomain`, `cat`, `cattax`, `attr`, `ext.dsa`, `ext.dchain`, `ext.eventtrackers` and extensible `ext.prebid.meta` response data are exposed through Prebid's canonical bid fields

## Win and Billing Notifications

In Prebid.js, a non-empty OpenRTB `nurl` is sent from `onBidWon`, and a
non-empty `burl` is sent from `onBidBillable`. Both use Prebid's pixel helper
and require a finite price. The `${AUCTION_PRICE}` macro uses `originalCpm`
when finite, otherwise `cpm`.

By default a winning bid is also billable. If the publisher sets
`adUnit.deferBilling: true`, the win callback still runs, but billing waits for
the publisher's `pbjs.triggerBilling(winningBid)` call when appropriate.
Prebid core processes impression image trackers (`event: 1`, `method: 1`)
before calling `onBidBillable`. If the expanded `burl` exactly matches one of
those tracker URLs, the adapter leaves that notification to core rather than
sending a second pixel. This does not assert general deduplication of all
notification types or backend charging behavior.

These callbacks describe the client adapter. Prebid Server uses its own core
and integration tracking path; it does not execute the JavaScript hooks.
