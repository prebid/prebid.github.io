---
layout: page_v2
title: Prebid.js dynamic creatives
head_title: Prebid.js dynamic creatives 
sidebarType: 3
---

# Prebid.js dynamic creatives
{:.no_toc}

- TOC
{: toc}

## Overview

For ad server line items where Prebid.js supplies every winning banner, prefer a dynamic creative. The inline script requests the winning ad and its rendering code from Prebid.js on the page. It works in cross-origin frames, including GAM SafeFrames.

## Comparison vs PUC for Prebid.js

A CDN-hosted [Prebid Universal Creative (PUC)](/overview/prebid-universal-creative.html) adds a script request before it can ask Prebid.js for the ad. When a cross-origin banner receives a compatible renderer from Prebid.js, PUC runs that same renderer in the creative frame. A dynamic creative skips the PUC download and still gets renderer updates with your Prebid.js build.

Use separate creatives for AMP and mobile app inventory where Prebid.js is absent. For AMP banners, use [`amp.js`](/adops/gam-creative-banner-sbs.html#prebid-universal-creative) to retrieve the ad from Prebid Cache.

## How to use

{: .alert.alert-warning :}
Dynamic creatives require Prebid.js version 8.36 or higher.

Set up the creative following [this example](https://github.com/prebid/Prebid.js/blob/master/integrationExamples/gpt/x-domain/creative.html). If you are not using GAM, replace the macros in the second `script` tag with appropriate equivalents.

Check what `%%PATTERN:url%%` expands to. The creative uses `pubUrl` to target the window running Prebid.js. If the auction runs in an iframe, the top page URL may point to a different origin. See [choosing a rendering method for web banners](/overview/prebid-universal-creative.html#choosing-a-rendering-method-for-web-banners) for iframe examples.

Since Prebid.js 11.27, any fields passed to `pbRender` besides `adId` and `pubUrl` are forwarded to Prebid.js as render options. The example passes the GAM view-tracking URL as `viewUrl: "%%VIEW_URL_UNESC%%"`; Prebid.js stores it on the rendered bid as `bid.viewUrl` but does not fire it.

To render native ads, you also need to include the [nativeRendering](/dev-docs/modules/nativeRendering.html) module in your Prebid.js bundle.

### Custom global names

If you rename `pbjs` with `globalVarName`, use the same dynamic creative. It sends the winning `adId` to the auction window using `pubUrl`. You don't need to put the global name in the creative or build a custom PUC.

Use one Prebid.js instance per window where possible. With [multiple instances](/dev-docs/faq.html#can-i-run-multiple-different-versions-of-prebidjs-concurrently), each can receive the request. An instance that doesn't own the bid can report `cannotFindAd` even when the winning instance renders the ad.

## Click tracking

Since Prebid.js 11.50, the dynamic creative can register **banner** clicks in GAM (experimental: the counts are not expected to match GAM's or the bidder's exactly): the example passes GAM's click URL (`clickUrl: "%%CLICK_URL_UNESC%%"`), and with [`bidClickTracking`](/dev-docs/modules/bidClickTracking.html) and `fireTrackers` enabled, Prebid.js requests it when it observes a click on the winning creative. This banner-click mechanism does not apply to native creatives: native GAM clicks must still be tracked through the native template's click links. It is not available with the Prebid Universal Creative. The dynamic creative is intended for browser-only line items; split any line item also serving AMP or Prebid Mobile before replacing PUC.

## Further reading

- [Creative Considerations](/adops/creative-considerations.html)
- [Prebid Universal Creative](/overview/prebid-universal-creative.html)
- [Native rendering module](/dev-docs/modules/nativeRendering.html)
- [Bid Click Tracking module](/dev-docs/modules/bidClickTracking.html)
