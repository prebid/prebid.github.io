---
layout: page_v2
title: How to Add a Prebid.js Analytics Adapter
description: How to add a Prebid.js analytics adapter
pid: 28
top_nav_section: dev_docs
nav_section: adapters

sidebarType: 1
---



# How to Add a Prebid.js Analytics Adapter

{:.no_toc}

The Prebid Analytics API provides a way to get analytics data from `Prebid.js` and send it to the analytics provider of your choice, such as Google Analytics.  Because it's an open source API, you can write an adapter to send analytics data to any provider you like.  Integrating with the Prebid Analytics API has the following benefits:

* It decouples your analytics from the `Prebid.js` library so you can choose the analytics provider you like, based on your needs.

* You can selectively build the `Prebid.js` library to include only the analytics adapters for the provider(s) you want.  This keeps the library small and minimizes page load time.

* Since this API separates your analytics provider's code from `Prebid.js`, the upgrade and maintenance of the two systems are separate.  If you want to upgrade your analytics library, there is no need to upgrade or test the core of `Prebid.js`.

[//]: # (This comment is a separator that allows the list above and the TOC to be rendered at the same time)

{:toc }

## Architecture of the Analytics API

Before we jump into looking at code, let's look at the high-level architecture.  As shown in the diagram below, `Prebid.js` calls into an _analytics adapter_.  The analytics adapter is the only part of the code that must be stored in the `Prebid.js` repo.

The analytics adapter listens to events and may call out directly to the analytics backend, or it may call out to an analytics _library_ that integrates with the analytics server.

For instructions on integrating an analytics provider, see the next section.

![Prebid Analytics Architecture Diagram]({{ site.baseurl }}/assets/images/prebid-analytics-architecture.png){: .pb-md-img :}

## Analytics Labels

Prebid events can carry an object of **analytics labels** that annotate the payload with experiment, rollout, or troubleshooting context. Labels are available to every analytics adapter in two places:

* as a top-level `labels` object that combines every active label
* as `args.analyticsLabels` inside the event payload so adapters that only inspect the args can still read them

Publishers can declare their own labels with standard configuration:

```javascript
pbjs.setConfig({
  analyticsLabels: {
    experiment_1: 'group_a',
    releaseTrain: 'B'
  }
});
```

Modules can also contribute labels by calling `setLabels` from `AnalyticsAdapter`. One example is the [Enrichment Lift Measurement Module](/dev-docs/modules/enrichmentLiftMeasurement.html), which attaches the active A/B test configuration so analytics adapters can report on each test run. All labels defined by publishers or modules are merged together before being delivered to analytics adapters.

Analytics adapters that want to use this metadata simply read either `event.labels` or `event.args.analyticsLabels` in their `track` implementation.

## Creating an Analytics Module

Working with any Prebid project requires using Github. In general, we recommend the same basic workflow for any project:

1. Fork the appropriate Prebid repository (e.g. [Prebid.js](https://github.com/prebid/Prebid.js)).
2. Create a branch in your fork for your proposed code change. (e.g. feature/exAnalyticsAdapter)
3. Build and test your feature/bug fix in the branch.
4. Open a [pull request](https://help.github.com/en/desktop/contributing-to-projects/creating-a-pull-request) to the appropriate repository's master branch with a good description of the feature/bug fix.
5. If there's something that needs to change on the prebid.org website, follow the above steps for the [website repo](https://github.com/prebid/prebid.github.io).

{: .alert.alert-warning :}
Analytics adapters are subject to a number of specific technical rules. Please become familiar
with the [module rules](/dev-docs/module-rules.html) that apply globally and to analytics adapters in particular.

### Step 1: Add a markdown file describing the module

Create a markdown file under `modules` with the name of the bidder suffixed with 'AnalyticsAdapter', e.g., `exAnalyticsAdapter.md`

Example markdown file:

```md

# Overview

Module Name: Ex Analytics Adapter
Module Type: Analytics Adapter
Maintainer: prebid@example.com

# Description

Analytics adapter for Example.com. Contact prebid@example.com for information.

```

### Step 2: Add analytics source code

1. Create a TypeScript file under `modules` with the provider name suffixed with `AnalyticsAdapter`, e.g., `exampleAnalyticsAdapter.ts`. A JavaScript adapter must import its exported parameter types from an adjacent `.d.ts` file.

2. Create an analytics adapter to listen for [Prebid events](/dev-docs/prebid-events.html) and call the analytics library or server. See the existing *AnalyticsAdapter.js files in the repo under [modules](https://github.com/prebid/Prebid.js/tree/master/modules).

3. There are two types of analytics adapters. The example here focuses on the 'endpoint' type. See [AnalyticsAdapter.ts](https://github.com/prebid/Prebid.js/blob/master/libraries/analyticsAdapter/AnalyticsAdapter.ts) for more info on the 'bundle' type.

    1. endpoint - Calls the specified URL on analytics events. Doesn't require a global context.
    2. bundle - An advanced option expecting a global context.

4. In order to get access to the configuration passed in from the page, the analytics
adapter needs to specify an enableAnalytics() function, but it should also call
the base class function to set up the events.

5. Doing analytics may require user permissions under [GDPR](/dev-docs/modules/consentManagementTcf.html), which means your adapter will need to be linked to your [IAB Global Vendor List](https://iabeurope.eu/vendor-list-tcf/) ID. If no GVL ID is found, and Purpose 7 (Measurement) is enforced, your analytics adapter will be blocked unless it is specifically listed under vendorExceptions. Your GVL ID can be added to the `registerAnalyticsAdapter()` call. Since Prebid.js 11.46, it can also be a list of IDs, if your adapter sends data to more than one vendor; all of them then need a legal basis. Since Prebid.js 11.41, if you are not on the GVL but are on Google's Additional Consent provider list, you can instead pass your provider ID as `acpId` (see [Additional Consent](/dev-docs/modules/tcfControl.html#additional-consent)).

6. Since Prebid.js 11.18, Prebid.js may disable and re-enable an analytics adapter while the page is open, as consent data changes (see the [`reportAnalytics` activity](/dev-docs/activity-controls.html#activities)). Adapters must support `disableAnalytics()`: inherit it from the base adapter, or, if you override it, call the base class function. If an adapter does not provide `disableAnalytics()`, Prebid.js logs a warning and the adapter stays enabled. After being disabled, an adapter's `enableAnalytics()` may be called again; the base adapter then replays past events it has not already tracked, including those emitted while it was disabled.

#### Basic prototype analytics adapter

The best way to get started is to look at some of the existing AnalyticsAdapter.js files in [the repository](https://github.com/prebid/Prebid.js/tree/master/modules).

Here's a skeleton outline. Replace the placeholder endpoint, ID, and event handling with the provider's implementation. Queue and batch reports off the critical path, and cancel the adapter's own timers and discard its queued data when disabled.

```typescript
import adapter from '../libraries/analyticsAdapter/AnalyticsAdapter.js';
import type { AnalyticsConfig } from '../libraries/analyticsAdapter/AnalyticsAdapter.js';
import adapterManager from '../src/adapterManager.js';
import { EVENTS } from '../src/constants.js';

const CODE = 'example';
const URL = 'https://analytics.example.com/events';

export type ExampleAnalyticsOptions = { accountId: string };

declare module '../libraries/analyticsAdapter/AnalyticsAdapter' {
  interface AnalyticsProviderConfig {
    example: { options: ExampleAnalyticsOptions };
  }
}

let accountId: string | undefined;
const base = adapter<typeof CODE>({ url: URL, analyticsType: 'endpoint' });
const baseEnable = base.enableAnalytics;
const baseDisable = base.disableAnalytics;

const exampleAnalytics = Object.assign(base, {
  enableAnalytics(config: AnalyticsConfig<typeof CODE>) {
    accountId = config.options?.accountId;
    baseEnable.call(this, config);
  },
  track({ eventType }) {
    if (eventType === EVENTS.AUCTION_END && accountId) {
      // Queue only the data needed for a later batched report.
    }
  },
  disableAnalytics() {
    // Cancel any timers and discard any data queued by this adapter.
    accountId = undefined;
    baseDisable.call(this);
  },
});

adapterManager.registerAnalyticsAdapter({
  adapter: exampleAnalytics,
  code: CODE,
  gvlid: 1234 // Use your own IAB Global Vendor List ID.
});

export default exampleAnalytics;
```

#### Reading TCF2 enforcement actions

Analytics adapters can learn what happened with regards to GDPR TCF2 enforcement by listening to the [tcf2Enforcement](/dev-docs/prebid-events.html#tcf2enforcement) event, which the TCF control module emits after every auction.

The callback will receive an object with the following attributes, each a list of the modules that were blocked since the previous event:

```javascript
{
  storageBlocked: ['moduleA', 'moduleB'],
  biddersBlocked: ['moduleB'],
  analyticsBlocked: ['moduleC'],
  ufpdBlocked: [],   // denied user first party data (purpose 4)
  eidsBlocked: [],   // denied user IDs
  geoBlocked: []     // denied precise geolocation (special feature 1)
}
```

Note that analytics adapters can read the TCF string directly from the auction object -- look for the gdprConsent object, which contains three attributes:
gdprApplies, consentString, and apiVersion

#### Listening for errors

There are two error events analytics modules may wish to listen for: auctionDebug and adRenderFailed. The former is any warning or error that Prebid.js logs (whether or not debug mode is on) and there can be a great many; the base adapter only delivers it to adapters that list it in `includeEvents`. The latter may happen for the following reasons: (PREVENT_WRITING_ON_MAIN_DOCUMENT, NO_AD, CANNOT_FIND_AD, EXCEPTION, MISSING_DOC_OR_ADID, INVALID_ELEMENT); the event's `reason` holds the value of the constant, such as `'preventWritingOnMainDocument'` or `'cannotFindAd'`. See the [event reference](/dev-docs/prebid-events.html#adrenderfailed) for each reason. Since Prebid.js 11.48, it is also emitted, with reason EXCEPTION, when a bid's renderer script fails to load or its `render` function throws. Since 11.47, auctionDebug events include `bidder`, the code of the bidder whose adapter logged the message (or `null`), so errors can be attributed to a bidder.

#### Analytics adapter best practices

* listen only to the events required
* batch up calls to the backend for post-auction logging rather than calling immediately after each event.
* send with the `keepalive` option of `ajax`, or with `sendBeacon`, so requests aren't cancelled when the page goes away. Since Prebid.js 11.15, keepalive is ignored (with a console warning) when the request body is larger than 64 KiB, the browser limit for keepalive requests.
* if a request should never carry credentials (cookies), use `noCredsAjax` or `noCredsFetch` from `src/ajax.js` instead of `ajax` or `fetch`. Credentials on `ajax` and `fetch` requests are subject to the [`accessRequestCredentials` activity]({{site.baseurl}}/dev-docs/activity-controls.html).
* opt in to sending queued events when the page is hidden (see below)

#### Sending events when the page is hidden

Prebid.js passes events to an adapter's `track` function after a short delay, so events that occur just before the page goes away (for example, a `bidClick` from a same-tab ad click) can be lost. Since Prebid.js 11.50, an adapter can opt in to receiving them when the page is hidden or unloaded (`pagehide`, or `visibilitychange` to hidden):

```javascript
let exAnalytics = Object.assign(adapter({url, analyticsType, flushOnPageHide: true}), {
  track({eventType, args}) {
    // called synchronously for every queued event while the page is going away
  },
  onPageHide() {
    // optional: called after the queued events have been passed to track;
    // send anything your adapter is still holding (for example, a batch)
  }
});
```

Only opt in if `track` is cheap and synchronous, and sends with `navigator.sendBeacon` or with the `keepalive` option of `ajax`. Adapters that don't opt in behave as before. The [generic analytics adapter](/dev-docs/modules/genericAnalyticsAdapter.html) and the 33Across, IM, Nexx360 and PGAM Direct analytics adapters opt in. New adapters should opt in.

See [Sending analytics events when the page is hidden](/dev-docs/analytics-page-hide.html) for the full rules, migration patterns for existing adapters, how to test, and the status of each adapter.

### Step 3: Add unit tests

1. Create a JS file under `test/spec/modules` with the name of the bidder suffixed with 'AnalyticsAdapter_spec', e.g., `exAnalyticsAdapter_spec.js`

2. Write great unit tests. See the other AnalyticsAdapter_spec.js files for examples. If the adapter opts in to sending events when the page is hidden, test that too; see [Testing](/dev-docs/analytics-page-hide.html#testing).

### Step 4: Submit the code

Once everything looks good, submit the code, tests, and markdown as a pull request to the [Prebid.js repo](https://github.com/prebid/Prebid.js).

### Step 5: Website pull request

Add a documentation file for your new analytics adapter.

1. Create a fork of the [website repo](https://github.com/prebid/prebid.github.io) and a branch for your new adapter. (e.g. feature/exampleAnalyticsAdapter)

2. Copy one of the '.md' files in `dev-docs/analytics` to a file for your adapter. e.g. example.md

3. Update the metadata fields at the top of the file to suit your needs:

```markdown
layout: analytics
title: Your Company Name
description: Your Company Analytics Adapter
modulecode: exampleAnalyticsAdapter
tcfeu_supported: true/false  (TCF EU protocol support)
usp_supported: true/false    (US Privacy support)
coppa_supported: true/false  (COPPA support)
prebid_member: true/false
gvl_id:                      (IAB Global Vendor List ID)
enable_download: false       (in case you don't want users of the website to download your adapter)
```

What does it mean to "support" the privacy protocols? At a high level, it means you have
specifically discussed privacy policy actions and rules with your lawyers and implemented the results of that discussion.
Some specific examples:

1. GDPR support means: the analytics endpoint respects GDPR consent, Special Feature 1, and deals with any other Purposes declared in the vendor's Global Vendor List
2. COPPA support means: analytics companies should not be building targeting profiles for users on sites flagged as COPPA
3. USP/CCPA support means: analytics adapters cannot share user information if that user has opted out of sale
4. Update the body of the file to describe the options publishers have when
configuring your adapter. See other adapters (e.g. rubicon.md) for a template.
5. Submit the pull request to the prebid.github.io repo.

### Step 6: Wait for Prebid volunteers to review

We sometimes get pretty busy, so it can take a couple of weeks for the review process to complete, so while you're waiting, consider [joining Prebid.org](https://prebid.org/membership/) to help us out with code reviews. (!)

## Further Reading

* [Analytics for Prebid](/overview/analytics.html) (Overview and list of analytics providers)
* [Module Rules](/dev-docs/module-rules.html)
* [Instream Video Ads Tracking](/dev-docs/modules/instreamTracking.html)
