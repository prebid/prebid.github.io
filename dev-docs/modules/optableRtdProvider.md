---
layout: page_v2
title: Optable RTD Provider Module
display_name: Optable RTD Module
description: Optable Real Time Data Module
page_type: module
module_type: rtd
module_code : optableRtdProvider
enable_download : true
vendor_specific: true
sidebarType : 1
---

{: .alert.alert-warning :}
This module may load a publisher-specific JavaScript bundle. The external resource provides flexibility in ID handling without the need to modify the RTD submodule source code.

# Optable RTD Submodule
{:.no_toc}

* TOC
{:toc}

## Description

Optable RTD submodule enriches the OpenRTB request by populating `user.ext.eids` and `user.data` using an identity graph and audience segmentation service hosted by Optable on behalf of the publisher. This RTD submodule primarily relies on the Optable SDK bundle loaded on the page, which leverages the Optable-specific Visitor ID and other PPIDs to interact with the identity graph, enriching the bid request with additional user IDs and audience data.

## Usage

### Integration

Compile the Optable RTD Module with other modules and adapters into your Prebid.js build:

```bash
gulp build --modules="rtdModule,optableRtdProvider,msftBidAdapter,..."
```

> Note that Optable RTD module is dependent on the global real-time data module, `rtdModule`.

### Preloading Optable SDK bundle

In order to use the module you first need to register with Optable and obtain a bundle URL. Add the bundle directly to the page source:

```html
<script async src="<bundleURL>"></script>
```

If targeting data is cached from a previous page, auctions don't wait for the bundle to load (see [Default handler](#default-handler)).

### Configuration

This module is configured as part of the `realTimeData.dataProviders`. We recommend not delaying auctions: leave `auctionDelay` unset. The module then uses targeting data cached on a previous page right away, and an auction that starts before the bundle has loaded, with nothing cached, runs without Optable data. To wait for the bundle in that case, set `auctionDelay` and `waitForIt: true`.
Prebid delays an auction only when `auctionDelay` is set and at least one data provider has `waitForIt: true`. Otherwise the module does not wait, even with `auctionDelay` set.
To call the DCN when the bundle hasn't loaded yet, enable [direct targeting mode](#direct-targeting-mode).

```javascript
pbjs.setConfig({
  // debug: true, // turn this on for testing only, as it adds more logging
  realTimeData: {
    dataProviders: [
      {
        name: 'optable',
        params: {
          adserverTargeting: true, // optional, default true: also set GAM targeting keywords on ad slots
          instance: 'instance', // optional, default 'instance': name of the SDK instance on window.optable
        },
      },
    ],
  },
});
```

### Parameters

{: .table .table-bordered .table-striped }

| Name                     | Type     | Description                                                                                                                                                                                                                                                     | Default          | Notes    |
|--------------------------|----------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------|----------|
| name                     | String   | Real time data module name                                                                                                                                                                                                                                      | Always `optable` |          |
| waitForIt                | Boolean  | Set to `true` together with `auctionDelay` to wait for the bundle when nothing is cached. Not needed when auctions are not delayed (recommended)                                                                                                                | `false`          |          |
| params                   | Object   |                                                                                                                                                                                                                                                                 |                  |          |
| params.bundleUrl         | String   | Optable SDK bundle URL                                                                                                                                                                                                                                          | `null`           | Optional |
| params.adserverTargeting | Boolean  | If set to `true`, targeting keywords will be passed to the ad server upon auction completion                                                                                                                                                                    | `true`           | Optional |
| params.instance          | String   | Name of the Optable SDK instance on `window.optable`. The module uses `window.optable[instance]` to tell whether the bundle has loaded and to read targeting data. Set it when the page names its SDK instance something other than `instance`.                 | `'instance'`     | Optional |
| params.handleRtd         | Function | Custom function that enriches `reqBidsConfigObj` with Optable data, called as soon as the auction starts. Signature: `[async] (reqBidsConfigObj, optableExtraData, mergeFn, instance) => {}`. If not set, the [default handler](#default-handler) is used       | `null`           | Optional |

## Default handler

When `handleRtd` is not provided, the module enriches each auction as soon as it starts:

1. If the Optable SDK bundle has loaded and exposes `window.optable.rtd.handleRtd`, the module calls it. Bundles can
   override that function to change how data is merged. The bundle also counts as loaded when the SDK instance named
   by `params.instance` exists on `window.optable`. If it exposes no `rtd.handleRtd`, the module merges the instance's
   targeting data instead: the data the instance already holds, or else the data from its next `optable-targeting:change`
   event, waiting up to `auctionDelay`. When the auction is not delayed, it does not wait for the event.
2. If the bundle has not loaded yet, the module merges the targeting data the bundle cached on a previous page
   (`localStorage` key `OPTABLE_RESOLVED`, read through Prebid's storage manager, so `deviceAccess` and activity
   controls apply), without waiting. The whole cached ORTB2 object is merged. Cache-only fields whose names start
   with `_` (such as `_ref`) are removed from EIDs first.
3. If nothing is cached, or the cache holds no EIDs in `user.eids`, the module waits for the bundle to load (up to `auctionDelay`
   when `waitForIt` is `true`), then continues as in step 1. When the auction is not delayed, it does not wait, and
   that auction runs without Optable data.

When the module merges the data itself, on either path, EIDs are placed in `user.ext.eids`, where Prebid's User ID
module puts them, rather than in `user.eids`. When the bundle provides `rtd.handleRtd`, the bundle decides where
they go.

Most publishers should not need a custom `handleRtd`.

## Publisher Customized RTD Handler Function

When more processing is needed before or after calling the Optable SDK bundle, a custom `handleRtd` function can be
supplied to do that.
This function will also be responsible for the `reqBidsConfigObj` enrichment.
Its 4th argument, `instance`, is `params.instance`, or `null` when that is not set.
It will also receive the `optableExtraData` object, which can contain the extra data required for the enrichment and
shouldn't be shared with other RTD providers/bidders.
`mergeFn` parameter taken by `handleRtd` is a standard Prebid.js utility function that takes an object to be enriched and
an object to enrich with: the second object's fields will be merged into the first one (also see the code of an example
mentioned below):

```javascript
mergeFn(
  reqBidsConfigObj.ortb2Fragments.global, // or other nested object as needed
  rtdData,
);
```

The module calls it as soon as the auction starts, so the Optable SDK bundle may not have loaded yet. A handler that needs
the bundle should wait for it first:

```javascript
await new Promise((resolve) => {
  window.optable = window.optable || {};
  window.optable.cmd = window.optable.cmd || [];
  window.optable.cmd.push(resolve);
});
```

> Before Prebid.js 11.52.0, the module called a custom `handleRtd` only after the Optable SDK bundle had loaded.
> Handlers written for older versions that use the bundle right away need the wait above.

The module waits for the handler to finish: if it returns a promise (for example an `async` function), the auction
waits for that promise to settle, within the RTD `auctionDelay`. When the auction is not delayed, it does not wait,
so data merged after the auction starts, such as after the wait above, is not used. If the handler throws or its promise rejects, the
module logs the error and the auction continues without Optable data.

A `handleRtd` function implementation has access to its surrounding context including capturing a `pbjs` object, calling `pbjs.getConfig()` and e.g. reading off the `consentManagement` config to make the appropriate decision based on it.

## Additional input to `handleRtd`

Optable SDK bundle may use PPIDs (publisher provided IDs) from the `user.ext.eids` as input.
In addition, other arbitrary keys can be used as input, e.g. the following:

* `optableRtdConfig.email` - a SHA256-hashed user email
* `optableRtdConfig.phone` - a SHA256-hashed [E.164 normalized phone](https://unifiedid.com/docs/getting-started/gs-normalization-encoding#phone-number-normalization) (meaning a phone number consisting of digits and leading plus sign without spaces or any additional characters, e.g. a US number would be: `+12345678999`)
* `optableRtdConfig.postal_code` - a ZIP postal code string

Each of these identifiers is completely optional and can be provided through `pbjs.mergeConfig(...)` like so:

```javascript
(async () => {
  pbjs.mergeConfig({
    optableRtdConfig: {
      email: await sha256("test@example.com"),
      phone: await sha256("+12345678999"),
      postal_code: "61054"
    }
  });
})();
```

Where `sha256` function can be defined as:

```javascript
async function sha256(input) {
  return [...new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input))
  )].map(b => b.toString(16).padStart(2, "0")).join("");
}
```

The module does not read these values itself. It passes `optableRtdConfig` unchanged to the bundle's `rtd.handleRtd`
(through the [default handler](#default-handler)) or to a custom `handleRtd`, so they only take effect when that
function uses them. Direct targeting mode ignores `optableRtdConfig`; pass identifiers in `params.ids` instead.

## Direct targeting mode

Available from Prebid.js 11.52.0. With `params.enableTargeting: true`, the module fetches targeting itself instead of
handing off to the Optable SDK bundle:

1. If the Optable SDK instance (`window.optable[instance]`) is on the page, the module uses its targeting data, waiting
   for its `optable-targeting:change` event when needed.
2. Otherwise, if `host`, `node` and `site` are all set, it calls the DCN targeting API
   (`https://<host>/v2/targeting`) directly. This covers pages without the Optable SDK bundle and, from Prebid.js 11.54.0,
   pages where the bundle loads after the auction starts. Responses are cached in `localStorage` under
   `params.optableCacheTargeting` (`OPTABLE_RESOLVED` by default), and also in the Optable SDK's own format under
   `OPTABLE_TARGETING_*`. The visitor passport the DCN returns is stored under `OPTABLE_PASSPORT_*`. A cached response that holds EIDs or a split test
   assignment is used right away and refreshed in the background; otherwise the auction waits for the API call.
3. Otherwise (none, or only some, of `host`, `node` and `site` set), it uses the same cache when it holds EIDs or a
   split test assignment, and otherwise waits for the SDK instance. If only some of them are set, it also logs a
   warning. The [default handler](#default-handler) uses the cache only when it holds EIDs.

If a parameter has an invalid value (an empty or non-string `host`, `node` or `site`, `ids` or `hids` that are not
arrays, a `handleRtd` that is not a function, or an empty `optableCacheTargeting`), the module logs an error and adds
no Optable data to the auction.

When the bundle loads after the auction starts, a direct response replaces the cache the bundle wrote on a previous
page, unless the SDK instance exists by the time the response arrives. The bundle rebuilds the cache when it runs.

Waits are bounded by `auctionDelay`; when the auction is not delayed, the module does not wait. `bundleUrl` and
`optableRtdConfig` are ignored in this mode.

The example below delays auctions so that a first visit, with nothing cached, can get the DCN response in time.
Publishers who don't need Optable data on that first auction can leave `auctionDelay` unset: later auctions use the
cached response right away.

```javascript
pbjs.setConfig({
  realTimeData: {
    auctionDelay: 200,
    dataProviders: [
      {
        name: 'optable',
        waitForIt: true,
        params: {
          enableTargeting: true,
          host: 'us.edge.optable.co',
          node: 'customer',
          site: 'my-site',
        },
      },
    ],
  },
});
```

{: .table .table-bordered .table-striped }

| Name | Type | Description | Default |
| :--- | :--- | :--- | :--- |
| params.enableTargeting | Boolean | Turns on direct targeting mode | `false` |
| params.host | String | DCN hostname. Required for direct API calls | None |
| params.node | String | DCN node. Required for direct API calls | None |
| params.site | String | Site slug configured on the DCN. Required for direct API calls | None |
| params.ids | Array | Optable identifiers, e.g. `"e:<sha256>"`, `"c:<ppid>"`. Sent as-is in `id=` query parameters, so values must already carry their prefix, with emails and phone numbers already hashed. Prebid User ID EIDs are not used. When empty, `"__passport__"` is sent, targeting on the visitor passport alone; it is not added to a non-empty list | `[]` |
| params.hids | Array | Hint identifiers, sent as-is in `hid=` query parameters | `[]` |
| params.cookies | Boolean | When `false`, the request is sent without cookies and the visitor passport goes in the query string. Cookies are also never sent when Prebid's `deviceAccess` is `false` | `true` |
| params.timeout | String/Number | Targeting API timeout, e.g. `"500ms"` or a number of ms | `auctionDelay` minus 100 ms when the auction is delayed by more than 100 ms, otherwise none |
| params.skipMergeIfUid2Exists | Boolean | Skip Optable's UID2 EIDs when the request already has one | `false` |
| params.optableCacheTargeting | String | `localStorage` key of the targeting cache | `'OPTABLE_RESOLVED'` |
| params.handleRtd | Function | Custom handler. In this mode it is called as `[async] (reqBidsConfigObj, targetingData, mergeFn, options) => {}`, not as in the default mode. `options` carries `skipMergeIfUid2Exists`, and `targetingData` may have no `ortb2`, e.g. a split test assignment only | `null` |

Without a custom `handleRtd`, EIDs are merged into `user.ext.eids`, and each ad unit gets
`ortb2Imp.ext.optable.variant` (plus `splitTestAssignment` when the DCN returns one). A custom `handleRtd` does
neither unless it does so itself. `adserverTargeting` still requires the Optable SDK bundle on the page.

## GDPR and TCF

The module has no GVL ID. When the `tcfControl` module enforces GDPR, add `optable` to the `softVendorExceptions` of
the `storage` rule, or Prebid blocks its storage, cookies and EID enrichment. This applies to every mode, including the
default handler's cache read. TCF Purpose 1 consent is still required.

In direct targeting mode, the targeting request carries cookies only when `params.cookies` and Prebid's `deviceAccess`
are not `false` and, when GDPR applies, TCF Purpose 1 is granted.

## Example

If you want to see an example of how the optable RTD module works, run the following command:

```bash
gulp serve --modules=optableRtdProvider,consentManagementGpp,consentManagementTcf,msftBidAdapter
```

and then open the following URL in your browser:

[`http://localhost:9999/integrationExamples/gpt/optableRtdProvider_example.html`](http://localhost:9999/integrationExamples/gpt/optableRtdProvider_example.html)

Open the browser console to see the logs. The example page uses [direct targeting mode](#direct-targeting-mode).

## Maintainer contacts

Any suggestions or questions can be directed to [prebid@optable.co](mailto:prebid@optable.co).

Alternatively please open a new [issue](https://github.com/prebid/Prebid.js/issues/new) or [pull request](https://github.com/prebid/Prebid.js/pulls) in the Prebid.js repository.
