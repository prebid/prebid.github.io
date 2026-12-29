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
| An ad server selects a Prebid.js bid | Prefer a [dynamic creative](/adops/js-dynamic-creative.html) (Prebid.js 8.36+) | Prebid.js must supply the ad on every impression. The inline script gets the renderer from Prebid.js without a separate PUC download. |

For cross-origin messaging, both dynamic creatives and PUC use `pubUrl` to identify the auction window. Pass an HTTP or HTTPS URL whose scheme, host and port match the auction window. For example, if that window inherits `https://news.example` from its parent, use `https://news.example` even if its URL is `about:blank` or `about:srcdoc`. If the auction runs in a `blob:` document, use its underlying HTTP or HTTPS origin. An opaque auction window has no such origin. Run the auction on the publisher page and isolate the creative instead.

### Choosing a PUC script

Use `amp.js` for AMP banners. The web files below are for integrations that require PUC. If you currently share a creative between AMP and Prebid.js, see [migrating from legacy `creative.js`](#limitations-of-legacy-creativejs).

{: .table .table-bordered .table-striped }
| Use Case | PUC file | Alternate Approach |
| --- | --- | --- |
| Web Banner: iframe | `banner.js` | [Dynamic creatives](#alt-dyn), [Banner and In-Renderer Video iframes](#alt-iframes) |
| Web Banner: safeframe | `banner.js` | [Dynamic creatives](#alt-dyn), [Banner Safeframes](#alt-safeframes) |
| Web In-Renderer Video: iframe | `video.js` | [Dynamic creatives](#alt-dyn), [Banner and In-Renderer Video iframes](#alt-iframes) |
| Web In-Renderer Video: safeframe | n/a | Renderers each choose where to render differently, but none writes to the safeframe. |
| AMP Banner: always safeframe | `amp.js` | n/a |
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

Avoid `creative.js` for new AMP and web banner setups. The legacy bundle loads more code than either dedicated script. It infers AMP from the cache ID and access to the top window. That can leave the slot blank in two ways.

- **AMP in a frame that can access the top window.** Even with a valid cache ID, the script looks for Prebid.js instead of fetching the cached ad.
- **Web in a frame that cannot access the top window.** If the creative receives a nonempty `uuid`, the script requests the cached ad even when a valid web ad ID is present.

**To migrate an existing shared creative**, create two separately targeted banners. Use `amp.js` with the winning cache ID in a SafeFrame for AMP. Use a [dynamic creative](/adops/js-dynamic-creative.html) with the winning web ad ID for Prebid.js. Verify that each placement serves the intended creative before retiring the shared one.

## Features of the PUC

### What the PUC does for Web iframe Banners/In-Renderer

For web banners, the standard PUC scripts (`banner.js` and legacy `creative.js`) call `pbjs.renderAd` if they can access `pbjs` in an ancestor window. Otherwise they request the ad by message using `pubUrl` and the winning ad ID.

If both `pbjs` and a renamed instance such as `customPb` run on the page, PUC can call `pbjs.renderAd` for a bid that belongs to `customPb`. This can leave the slot blank. A [dynamic creative](/adops/js-dynamic-creative.html#custom-global-names) uses messaging even in a same-origin iframe.

### What the PUC does for Web Safeframe Banners

PUC uses `postMessage` to request the winning ad from Prebid.js. When Prebid.js supplies a compatible renderer, PUC runs it in the creative frame. Otherwise, PUC can render the returned banner markup or ad URL in a nested iframe.

### What the PUC does for AMP and Mobile Apps

For an [AMP banner in GAM](/adops/gam-creative-banner-sbs.html), use `amp.js`. It reads the winning bid from Prebid Cache without having to detect AMP. Supply the winning cache ID (`hb_cache_id`) as `uuid` or through the targeting map.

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

For Prebid.js web banners, the [dynamic creative](/adops/js-dynamic-creative.html) works in both regular iframes and SafeFrames. The renderer updates with the Prebid.js build on the page.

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

1. Use a [Prebid.js dynamic creative](/adops/js-dynamic-creative.html).
1. If you need PUC, copy the contents of `banner.js` into each ad server creative.

## Further Reading

- [Step by Step Guide to Google Ad Manager Setup](/adops/step-by-step.html)
- [Setting up Prebid with the Xandr Monetize Ad Server](/adops/setting-up-prebid-with-the-appnexus-ad-server.html)
- [Prebid.js dynamic creatives](/adops/js-dynamic-creative.html)
