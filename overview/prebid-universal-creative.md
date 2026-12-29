---
layout: page_v2
title: Prebid Universal Creative
description: An overview of Prebid Universal Creative
sidebarType: 3
nav_section: intro
---

<div class="bs-docs-section" markdown="1">

# Prebid Universal Creative
{:.no_toc}

- TOC
{:toc}

## Overview

The Prebid Universal Creative (PUC) is a set of scripts for ad server creatives. On the web, the creative uses the winning ad ID to request the ad from Prebid.js. On AMP, it uses a cache ID to retrieve the ad from Prebid Cache.

### Choosing a rendering method for web banners

{: .table .table-bordered .table-striped }
| Setup | Rendering method | What to check |
| --- | --- | --- |
| Your page selects the winner and needs an isolated frame | [Safe Rendering](/dev-docs/modules/safeRendering.html) with `pbjs.renderBid(bid)` (Prebid.js 11.51+) | Prebid.js creates the isolated iframe. Your Content Security Policy must allow `data:` frames. The creative has no direct cookie or local storage access and no SafeFrame `$sf` API. |
| Your page selects the winner and controls a same-origin iframe | [`pbjs.renderAd(iframe.contentDocument, bid.adId)`](/dev-docs/publisher-api-reference/renderAd.html) | Prebid.js must be able to write to the iframe document. A same-origin iframe alone does not isolate the ad from the page. |
| An ad server selects the winner | PUC or a [dynamic creative](/adops/js-dynamic-creative.html) (Prebid.js 8.36+) | Dynamic creatives require Prebid.js for every impression. For cross-origin rendering, both methods need a `pubUrl` that identifies the window running Prebid.js. |

For cross-origin messaging, pass an HTTP or HTTPS URL whose scheme, host and port match the auction window. For example, if that window inherits `https://news.example` from its parent, use `https://news.example` even if its URL is `about:blank` or `about:srcdoc`. If the auction runs in a `blob:` document, use its underlying HTTP or HTTPS origin. An opaque auction window has no such origin. Run the auction on the publisher page and isolate the creative instead.

### Choosing a PUC script

Use the script for the inventory you target. The legacy `creative.js` bundle lets you share one creative across web and AMP, but it loads extra code and can [choose the wrong source for the ad](#limitations-of-legacy-creativejs).

{: .table .table-bordered .table-striped }
| Use Case | PUC file | Alternate Approach |
| --- | --- | --- |
| Web Banner: iframe | `banner.js` | [Dynamic creatives](#alt-dyn), [Banner and In-Renderer Video iframes](#alt-iframes) |
| Web Banner: safeframe | `banner.js` | [Dynamic creatives](#alt-dyn), [Banner Safeframes](#alt-safeframes) |
| Web In-Renderer Video: iframe | `video.js` | [Dynamic creatives](#alt-dyn), [Banner and In-Renderer Video iframes](#alt-iframes) |
| Web In-Renderer Video: safeframe | n/a | Renderers each choose where to render differently, but none writes to the safeframe. |
| AMP Banner: always safeframe | `amp.js` for AMP-only banners | n/a |
| native: iframe | native.js (or native-render.js) | [Dynamic creatives](#alt-dyn) |
| native: safeframe | native.js (or native-render.js) | [Dynamic creatives](#alt-dyn) |

For Prebid.js web inventory, PUC 1.15 and later let you use the `hb_format` ad server key to load `banner.js`, `video.js` or `native.js`. Starting with Prebid.js 10.11.0, use `hb_ver` to select the PUC version.

```html
<script src="https://cdn.jsdelivr.net/npm/prebid-universal-creative@%%PATTERN:hb_ver%%/dist/%%PATTERN:hb_format%%.js"></script>
```

This loads the PUC from the Prebid-maintained location. Your managed
service provider may have a different location.

To see specific examples of how to use the PUC within your ad server, see the guides for [GAM](/adops/gam-creative-banner-sbs.html), [Microsoft](/adops/setting-up-prebid-with-the-appnexus-ad-server.html), or [other ad servers](/adops/adops-general-sbs.html).

### Limitations of legacy creative.js

For web and AMP banners, `creative.js` infers the rendering method from the cache ID and whether the creative can access the top window. It does not check for an AMP context. This can leave the slot blank in either of these cases.

- **AMP in a frame that can access the top window.** Even with a valid cache ID, the script looks for Prebid.js instead of fetching the cached ad.
- **Web in a frame that cannot access the top window.** If the creative receives a nonempty `uuid`, the script requests the cached ad even when a valid web ad ID is present.

If you share a creative, check the values after the ad server expands the macros. For web banners, verify that neither `uuid` nor the targeting map's `hb_cache_id` supplies a cache ID. For AMP, provide the winning cache ID and serve into a SafeFrame. If you cannot meet both conditions, target separate creatives. Mobile apps select the mobile rendering path with `hb_env` set to `mobile-app`.

## Features of the PUC

### What the PUC does for Web iframe Banners/In-Renderer

1. Simply calls the Prebid.js renderAd function

### What the PUC does for Web Safeframe Banners

1. Calls PostMessage to get the winning ad from Prebid.js
1. Creates an iframe of the appropriate size and displays the winning ad within it

### What the PUC does for AMP and Mobile Apps

For an [AMP-only banner in GAM](/adops/gam-creative-banner-sbs.html), use `amp.js`. It reads the winning bid from Prebid Cache without having to detect AMP. Supply the winning cache ID (`hb_cache_id`) as `uuid` or through the targeting map.

Once PUC selects AMP or mobile app rendering, it performs these steps.

1. Updates the size of the iframe to the size of the winning ad.
1. Retrieves the body of the creative from Prebid Cache based on the UUID
1. If the 'burl' parameter is present, creates a tracking pixel. Includes special support for triggering the viewable billing url for mobile MRAID creatives.
1. If the 'nurl' parameter is present, creates the appropriate HTML to fire the notice URL.
1. If the Prebid Server 'wurl' (win URL) parameter is present, creates a tracking pixel.
1. Resolves any `${AUCTION_PRICE}` macro in the creative body.

### What the PUC does for Native

1. Retrieves the native attributes from the winning ad.
1. Coordinates the rendering of the native ad using the template method specified by the publisher.

## Alternate Approaches

Publishers who want to avoid a separate script download at render time can use the options below. If you copy PUC code into an ad server creative, you need to update that copy to pick up fixes.

<a name="alt-dyn"></a>

### Prebid.js dynamic creatives

If you only need to display creatives rendered by Prebid.js (as opposed platforms like AMP or mobile SDKs), 
you can avoid loading the PUC script - and the performance cost that entails - but still keep some of its advantages, such as regular updates,
by using [Prebid.js dynamic creatives](/adops/js-dynamic-creative.html). 

<a name="alt-iframes"></a>

### Alternate methods for Banner and In-Renderer Video iframes

If you only ever need to display non-safeframed banner and in-renderer-video creatives, there are several ways to replace the `jsdelivr` call in your ad server creative:

1. Copy the contents of the appropriate PUC script (`banner.js` or `video.js`) into each creative.
1. Directly call the Prebid.js `renderAd` function:

```html
<script> var w = window; for (i = 0; i < 10; i++) { w = w.parent; if (w.pbjs) { try { w.pbjs.renderAd(document, '%%PATTERN:hb_adid%%'); break; } catch (e) { continue; } } } </script>
```

<a name="alt-safeframes"></a>

### Alternate Method for Banner Safeframes

If safeframe support is required, some options are:

1. Copy the contents of PUC's `banner.js` into each ad server creative.
2. [Prebid.js dynamic creatives](/adops/js-dynamic-creative.html)

## Further Reading

- [Step by Step Guide to Google Ad Manager Setup](/adops/step-by-step.html)
- [Setting up Prebid with the Xandr Monetize Ad Server](/adops/setting-up-prebid-with-the-appnexus-ad-server.html)
- [Prebid.js dynamic creatives](/adops/js-dynamic-creative.html)
