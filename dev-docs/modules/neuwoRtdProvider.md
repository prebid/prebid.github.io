---
layout: page_v2
title: Neuwo RTD Module
display_name: Neuwo RTD Module
description: Enrich bids with contextual data from the Neuwo API.
page_type: module
module_type: rtd
module_code: neuwoRtdProvider
enable_download: true
vendor_specific: true
sidebarType: 1
---

# Neuwo RTD Module

{: .alert.alert-info :}
This page describes version 4.0.2 of the module, which needs Prebid.js 12 or later.

## Overview

The module sends your API token and the page URL to the Neuwo Edge API. The API applies the token's settings, which are managed on the Neuwo portal, puts the request in the `enriched` or the `baseline` group, and answers with OpenRTB data for the page. In the enriched group, the module merges that data into the global `ortb2` fragments, only under these paths:

{: .table .table-bordered .table-striped }
| Path                | Content                                             |
| :------------------ | :-------------------------------------------------- |
| `site.cat`          | IAB Content Taxonomy 1.0 category IDs (OpenRTB 2.5) |
| `site.sectioncat`   | IAB Content Taxonomy 1.0 category IDs (OpenRTB 2.5) |
| `site.pagecat`      | IAB Content Taxonomy 1.0 category IDs (OpenRTB 2.5) |
| `site.content.cat`  | IAB Content Taxonomy 1.0 category IDs (OpenRTB 2.5) |
| `site.content.data` | IAB Content Taxonomy segments                       |
| `user.data`         | IAB Audience Taxonomy segments                      |

Which paths an answer fills depends on the token's settings. Values already in the request are kept, and anything else in the answer is ignored. In the baseline group, the module adds nothing to the request. Prebid.js leaves out `user.data` when the `enrichUfpd` activity is denied to the module.

An example of the merged data:

```javascript
ortb2: {
  site: {
    cat: ["IAB12", "IAB12-3", "IAB12-5"],
    sectioncat: ["IAB12", "IAB12-3", "IAB12-5"],
    pagecat: ["IAB12", "IAB12-3", "IAB12-5"],
    content: {
      cat: ["IAB12", "IAB12-3", "IAB12-5"],
      data: [{
        name: "www.neuwo.ai",
        segment: [{ id: "274" }, { id: "42" }, { id: "210" }],
        ext: { segtax: 6 },
      }],
    },
  },
  user: {
    data: [{
      name: "www.neuwo.ai",
      segment: [{ id: "49" }, { id: "161" }, { id: "6" }],
      ext: { segtax: 4 },
    }],
  },
}
```

To get an API token, generate one at <https://neuwo.ai/generatetoken/> or contact <neuwo-helpdesk@neuwo.ai>. The domain where Prebid.js runs must be on the token's list of allowed origins.

## Build

```bash
gulp build --modules=rtdModule,neuwoRtdProvider
```

## Configuration

```javascript
pbjs.setConfig({
  realTimeData: {
    auctionDelay: 500,
    dataProviders: [
      {
        name: "NeuwoRTDModule",
        waitForIt: true,
        params: {
          neuwoApiUrl: "https://ctx.neuwo.ai/api/aitopics/edge/v2/iab",
          neuwoApiToken: "<TOKEN>",
        },
      },
    ],
  },
});
```

We recommend `waitForIt: true` and an `auctionDelay` of `500` to start with. See the [Real-Time Data guide](/dev-docs/add-rtd-submodule.html) for how these work.

{: .table .table-bordered .table-striped }
| Name                         | Scope       | Type    | Description                                                                                                                                                                                                          | Example                                            |
| :--------------------------- | :---------- | :------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------- |
| `name`                       | required    | string  | The module name                                                                                                                                                                                                      | `'NeuwoRTDModule'`                                 |
| `waitForIt`                  | recommended | boolean | We recommend `true`                                                                                                                                                                                                  | `true`                                             |
| `params.neuwoApiUrl`         | required    | string  | The Neuwo Edge API endpoint: an absolute URL whose path ends in `/edge/v2/iab`. Any other URL logs a warning.                                                                                                        | `'https://ctx.neuwo.ai/api/aitopics/edge/v2/iab'`  |
| `params.neuwoApiToken`       | required    | string  | Your API token                                                                                                                                                                                                       | `'<TOKEN>'`                                        |
| `params.websiteToAnalyseUrl` | optional    | string  | A URL to analyse instead of the current page                                                                                                                                                                         | `'https://www.example.com/article'`                |
| `params.enableCache`         | optional    | boolean | Keeps the final answer for a page URL for later auctions. Defaults to `true`. With `false`, only the call started at `setConfig` is shared, and only with the first auction; every other auction makes its own call. | `false`                                            |

The module sends the page URL without its fragment. When the `transmitPageDetail` activity is denied to the module and `websiteToAnalyseUrl` is not set, it sends the site's home page instead.

## Settings on the Neuwo Portal

Everything else is set per token on the Neuwo portal's Bid Enrichment page, so changing it needs no change on the page. A new token starts with these defaults:

{: .table .table-bordered .table-striped }
| Setting                                                                                         | Default     |
| :---------------------------------------------------------------------------------------------- | :---------- |
| IAB Content Taxonomy version                                                                    | 2.2         |
| OpenRTB 2.5 category fields (`site.cat`, `site.sectioncat`, `site.pagecat`, `site.content.cat`) | On          |
| Taxonomy filters (relevance threshold and count per tier)                                       | No filters  |
| URL cleaning (query parameters)                                                                 | No cleaning |
| Enrichment share                                                                                | Off         |

The enrichment share is the share of requests the server puts in the enriched group; the rest are in the baseline group. While it is off, every request is in the enriched group. The server draws the group on every request, so one page load can get several draws, for example after a 404, with `enableCache: false` or after a single-page app changes the URL. The server applies the URL cleaning after receiving the URL.

## The `neuwo_rtd_group` Key

The module sets the ad server targeting key `neuwo_rtd_group` on every ad unit of an auction, with the group of the answer that served the auction: `enriched` or `baseline`. An auction whose call failed, or whose answer arrived after Prebid.js stopped waiting for it, gets `none`, so its ad units do not keep the group of an earlier auction. If you pass your own `auctionId` to `requestBids` and set `enableCache: false`, give overlapping auctions different ids: the module keeps one group per auction id. While comparing the groups, keep `useBidCache` off (its default): with it on, a cached bid from an earlier auction can win a later auction that has another group. `pbjs.setTargetingForGPTAsync()` applies the key; wrappers that set GPT targeting themselves can read it with `pbjs.getAdserverTargetingForAdUnitCode()`. The group is not added to bid requests.

To report revenue per group in Google Ad Manager:

1. Create the key `neuwo_rtd_group` with the predefined values `enriched`, `baseline` and `none`.
2. In the key's settings, choose "Include values in the Key-values dimension & add key as custom dimension".
3. Split a report by the `neuwo_rtd_group` custom dimension and compare `enriched` with `baseline`. GAM reports the key only for ad requests made after it was set up.

{: .alert.alert-warning :}
If you copy Neuwo data elsewhere on the page, for example into GAM Publisher Provided Signals, never reuse it on baseline page loads. Otherwise the baseline group receives Neuwo data and the measured difference shrinks.

## When the Module Calls the API

The module starts the call as soon as Prebid.js processes `setConfig({ realTimeData })`, so the answer is usually ready for the first auction. The call therefore leaves the browser before the consent management platform answers. It carries only the page URL and your token. To make the call after consent, call `setConfig({ realTimeData })` once consent is resolved.

If you set `pageUrl`, set it before `realTimeData` or in the same `setConfig` call. A `pageUrl` set later changes the analysed URL after the call has started, so the first auction makes a second call.

A 200 answer is kept for its page URL while `enableCache` is `true`, so the group stays the same for that URL. A page the API has not analysed yet gets a 404 that carries only the group. A 404 or another error status gives only the group it carries and is not kept; after it, or after a failed call or a timeout, the next auction on the page calls again.

## Page Snippet

The optional page snippet starts the call while the page is still loading, before Prebid.js has downloaded. Paste it inline in the page `<head>`, before the Prebid.js script tag, and replace `<TOKEN>` with your API token:

```html
<script>
(function (u, t) {
  var w = window, h = w.history;
  if (w.neuwoRtd) return;
  function ask() {
    var p = w.location.href;
    try { p = w.top.location.href; } catch (e) {}
    p = p.split("#")[0];
    if (w.neuwoRtd && w.neuwoRtd.url === p) return;
    var o = { url: p, version: "4.0.2", endpoint: u, token: t, data: null };
    try {
      var s = w.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(3000) } : {};
      var q = u + (u.indexOf("?") < 0 ? "?" : "&") + "token=" + encodeURIComponent(t) + "&url=" + encodeURIComponent(p);
      o.data = fetch(q, s)
        .then(function (r) {
          return r.json().then(function (b) { return !r.ok && b ? { group: b.group } : b; });
        })
        .catch(function () { return null; });
    } catch (e) {}
    w.neuwoRtd = o;
  }
  ask();
  ["pushState", "replaceState"].forEach(function (m) {
    var f = h && h[m];
    if (typeof f === "function") h[m] = function () {
      var r = f.apply(this, arguments);
      try { ask(); } catch (e) {}
      return r;
    };
  });
  if (w.addEventListener) w.addEventListener("popstate", ask);
})("https://ctx.neuwo.ai/api/aitopics/edge/v2/iab", "<TOKEN>");
</script>
```

The snippet stores the call in `window.neuwoRtd`, and calls again when the page changes its address through `history.pushState`, `history.replaceState` or the back and forward buttons. The module uses the snippet's answer instead of calling itself when the snippet called the same endpoint with the same token as the module's params and analysed the same host, path and query, and waits up to 3 seconds for it. When it finds a snippet it cannot use, it logs a warning and calls itself. The snippet runs outside Prebid.js, so it also calls before the consent management platform answers, and Prebid.js activity controls such as `transmitPageDetail` do not apply to it.
