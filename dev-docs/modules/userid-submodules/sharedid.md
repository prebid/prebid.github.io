---
layout: userid
title: SharedID
description: SharedID User ID sub-module
useridmodule: sharedIdSystem
bidRequestUserId: sharedid
eidsource: sharedid.org
example: '{"id":"01EAJWWN...", "third":"01EAJ..."}'
---


This module stores an unique user id in the first party domain and makes it accessible to all adapters. Similar to IDFA and AAID, this is a simple UUID that can be utilized to improve user matching, especially for iOS and MacOS browsers, and is compatible with ITP (Intelligent Tracking Prevention). It’s lightweight and self contained. Adapters that support SharedId will be able to pick up the user ID and return it for additional server-side cross device tracking.

There is no special registration or configuration for SharedID. Each publisher's privacy policy should take
SharedID into account.  Prebid  recommends implementing a method where users can easily opt-out of targeted advertising. See [User opt-out](#user-opt-out) below. For more information check out Prebid's dedicated [identity page](/identity/sharedid.html)

Add it to your Prebid.js package with:

```bash
gulp build --modules=sharedIdSystem
```

## SharedID ID Configuration

In addition to the parameters documented above in the Basic Configuration section the following SharedID specific configuration is available:

{: .table .table-bordered .table-striped }

| Param under userSync.userIds[] | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| name | Required | String | The name of this module. | `'sharedId'` |
| params | Optional | Object | Customized parameters | |
| params.create | Optional | Boolean | For publisher server support only.  If true, the publisher's server will create the (pubcid) cookie.  Default is true. | `true` |
| params.pixelUrl | Optional | String | For publisher server support only. Where to call out to for a server cookie -- see [Prebid Identity](/identity/sharedid.html) for more information. See also [Using pixelUrl](#using-pixelurl). | `/wp-json/pubcid/v1/extend/` |
| params.pixelConsent | Optional | Boolean | For publisher server support only. If true, the `pixelUrl` request also carries the page's consent data, so the endpoint can decide on storage with the same consent as Prebid.js. See [Sending consent to the pixelUrl endpoint](#sending-consent-to-the-pixelurl-endpoint). Default is false. Since Prebid.js 11.52. | `true` |
| params.pixelCookieDomain | Optional | Boolean | For publisher server support only. If true, the `pixelUrl` request also carries `cookie_domain`, the domain Prebid.js writes the ID cookie on, so the endpoint can set its cookie on the same domain. See [Sending the cookie domain to the pixelUrl endpoint](#sending-the-cookie-domain-to-the-pixelurl-endpoint). Default is false. Since Prebid.js 11.52. | `true` |
| params.copyOptOutToCookie | Optional | Boolean | Copy a localStorage-only [opt-out](#user-opt-out) to a cookie for a first-party endpoint. Defaults to false. | `false` |
| params.extend | Optional | Boolean | If true, the expiration time of the stored IDs will be refreshed during each page load.  Default is false. | `false` |
| storage | Required | Object | The publisher must specify some kind of local storage in which to store the results of the call to get the user ID. This can be either cookie or HTML5 storage. | |
| storage.expires | Integer | Required | How long the user ID information will be stored. | `365` |
| storage.name | String | Required | The name of the cookie or html5 local storage where the user ID will be stored. | `_pubcid` |
| storage.type | String | Required | This is where the results of the user ID will be stored. Must be either: Must be either: "cookie" or "html5". For server side implementations, which have the best identifier life and revenue impact, this must be a cookie. | `cookie` |

Besides `storage.name`, the User ID module stores companion keys such as `_sharedid_cst`, `_sharedid_last` and `_sharedid_exp`. See [Storage Keys](/dev-docs/modules/userId.html#storage-keys) for what each one holds.

### Using pixelUrl

With `pixelUrl`, Prebid.js calls the endpoint as a pixel, with the ID it holds as `id=pubcid:<id>`, and the endpoint sets the ID cookie from the server, so browsers that cap the lifetime of cookies written from script (such as Safari) keep it for its full lifetime. The pixel is called whenever Prebid.js asks SharedID for an ID (when nothing is stored, on a refresh, or when consent changed) and, with `extend: true`, also on page views that reuse the stored ID, refreshing the cookie.

Since Prebid.js 11.52, after the pixel loads, Prebid.js reads the ID cookie again and follows what the endpoint left there, without writing the ID again from script:

- If the cookie holds an ID, for example one the endpoint generated (with `create: false`) or restored, Prebid.js uses it.
- If the endpoint deleted the cookie (for example for Global Privacy Control), Prebid.js deletes the rest of its stored ID data and drops the ID: later auctions on the page don't send it. Auctions that started before the pixel loaded, such as the first auction when `auctionDelay` is 0, have already sent it, and a Publisher Provided ID already sent to Google Ad Manager through `userSync.ppid` can't be withdrawn.

When there is no stored ID yet, Prebid.js writes the ID it creates (unless `create` is false) from script before calling the pixel; the endpoint can then set it again from the server.

Use `storage.type: "cookie"` with `pixelUrl`. The endpoint can't delete localStorage, so with `html5` or `cookie&html5` storage, an ID it deletes from the cookie is still read from localStorage. Prebid.js logs a warning when `pixelUrl` is used with any storage type other than `cookie`.

### Sending consent to the pixelUrl endpoint

Since Prebid.js 11.52, `params.pixelConsent: true` adds the page's consent data to the `pixelUrl` request, both when an ID is created and when it is extended. A `pixelUrl` endpoint sets and deletes the ID cookie itself, so it needs to decide on consent too. Without these parameters it has to find the consent on its own, for example from a CMP cookie, which may be missing or out of date.

The request keeps its `id=pubcid:<id>` parameter and adds, each only when the consent data is available:

{: .table .table-bordered .table-striped }

| Query parameter | Value |
| --- | --- |
| `gdpr` | `1` if GDPR applies, `0` if it doesn't; left out when that is unknown |
| `gdpr_consent` | The TCF consent string |
| `us_privacy` | The US Privacy (CCPA) string |
| `gpp` | The GPP string |
| `gpp_sid` | The applicable GPP section IDs, comma-separated |
| `gcm_ad_storage` | `granted` or `denied`: the page's Google Consent Mode `ad_storage` signal |
| `gcm_analytics_storage` | `granted` or `denied`: the page's Google Consent Mode `analytics_storage` signal |
| `gcm_ad_user_data` | `granted` or `denied`: the page's Google Consent Mode `ad_user_data` signal |
| `gcm_ad_personalization` | `granted` or `denied`: the page's Google Consent Mode `ad_personalization` signal |

The `gcm_*` parameters need the Google Consent Mode consent management module (`consentManagementGcm`). A signal the page never set is left out, as is any value other than `granted` or `denied`.

Values are URL-encoded, for example:

```text
/wp-json/pubcid/v1/extend/?id=pubcid%3A<id>&gdpr=1&gdpr_consent=<TC string>&gpp=DBABMA~<TC string>&gpp_sid=2%2C7
```

Without `pixelConsent`, the request is unchanged.

### Sending the cookie domain to the pixelUrl endpoint

Since Prebid.js 11.52, `params.pixelCookieDomain: true` adds `cookie_domain` to the `pixelUrl` request, both when an ID is created and when it is extended. Its value is the domain Prebid.js writes the ID cookie on: the topmost domain the browser accepts a cookie for, found by writing test cookies (for example `example.com` on `www.example.com`). A server can't run that check itself, so with this parameter a first-party endpoint can set its cookie with the same `Domain` as Prebid.js. The endpoint should only accept a value that equals the request host or is a parent domain of it (ending in `.` plus the value), and ignore anything else.

`cookie_domain` is left out when no domain can be determined, for example when cookies can't be written. The test cookies are only written when this parameter is set. It works with or without `pixelConsent`:

```text
/wp-json/pubcid/v1/extend/?id=pubcid%3A<id>&us_privacy=1YNN&cookie_domain=example.com
```

Without `pixelCookieDomain`, the request is unchanged.

### User opt-out

SharedID turns itself off when a `_pubcid_optout` cookie or localStorage item is present (any non-empty value). It then provides no ID and never calls `pixelUrl`.

SharedID deletes the stored ID (`storage.name`) and its companion entries (`_cst`, `_last` and, for HTML5 storage, `_exp`). If another tab opts out, the next `refreshUserIds()` clears the ID held by the open page.

By default, a localStorage opt-out stays in localStorage. Set `params.copyOptOutToCookie` to `true` if a first-party endpoint also needs to see it. SharedID then writes a missing `_pubcid_optout` cookie (value `1`, 365 days, `SameSite=Lax`, same domain as the ID cookie). It leaves an existing cookie and its expiration unchanged. The endpoint sees the cookie on its next request and can delete its own copies of the ID, including HttpOnly cookies. SharedID sends no extra request.

Prebid.js storage controls apply. If [activity controls](/dev-docs/activity-controls.html) block the cookie write, SharedID skips it and logs the result. The localStorage opt-out still applies.

When a user opts back in, clear `_pubcid_optout` from each location where it exists. If you enabled cookie copying, clearing localStorage alone leaves the cookie in effect.

## SharedID Examples

1. Publisher supports SharedID and first party domain cookie storage

    ```javascript
    pbjs.setConfig({
        userSync: {
            userIds: [{
                name: "sharedId",
                storage: {
                    type: "cookie",
                    name: "_sharedid",         // create a cookie with this name
                    expires: 365             // expires in 1 years
                }
            }]
        }
    });
    ```

2. Publisher supports both UnifiedID and SharedID and first party domain cookie storage

    ```javascript
    pbjs.setConfig({
        userSync: {
            userIds: [{
                name: "unifiedId",
                params: {
                    partner: "myTtdPid"
                },
                storage: {
                    type: "cookie",
                    name: "pbjs-unifiedid",       // create a cookie with this name
                    expires: 60
                }
            },{
                name: "sharedId",
                params: {
                    pixelUrl: "/wp-json/pubcid/v1/extend/"
                },
                storage: {
                    type: "cookie",
                    name: "_sharedid",      // create a cookie with this name
                    expires: 180
                }
            }],
            syncDelay: 5000       // 5 seconds after the first bidRequest()
        }
    });
    ```

3. Publisher supports SharedID and first party domain cookie storage initiated by a first party server (see [Using pixelUrl](#using-pixelurl))

    ```javascript
    pbjs.setConfig({
        userSync: {
            userIds: [{
                name: "sharedId",
                params: {
                    pixelUrl: "/wp-json/pubcid/v1/extend/", //pixelUrl should be specified when the server plugin is used
                    pixelConsent: true,                     // optional: send the page's consent data with the pixelUrl request
                    pixelCookieDomain: true                 // optional: send the domain Prebid.js writes the cookie on
                },
                storage: {
                    type: "cookie",
                    name: "_sharedid",        // create a cookie with this name
                    expires: 365              // expires in 1 year
                }
            }]
        }
    });
    ```
