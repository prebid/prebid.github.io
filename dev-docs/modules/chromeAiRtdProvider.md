---
layout: page_v2
title: Chrome AI RTD Provider
display_name: Chrome AI RTD Provider
description: Use Chrome's built-in AI APIs for page language, keywords, IAB categories and publisher-defined questions.
page_type: module
module_type: rtd
module_code : chromeAiRtdProvider
enable_download : true
sidebarType : 1
---

# Chrome AI RTD Provider

## Overview

The Chrome AI RTD Provider is a Prebid.js Real-Time Data (RTD) module that adds first party data about the page using Chrome's built-in, on-device AI APIs. Page text never leaves the browser. It can:

- detect the page language with the [Language Detector API](https://developer.chrome.com/docs/ai/language-detection), written to `site.content.language`;
- extract keywords with the [Prompt API](https://github.com/webmachinelearning/prompt-api) (`LanguageModel`), written to `site.content.keywords`;
- classify article pages into tier 1 categories of IAB Content Taxonomy 2.2 or Content Category Taxonomy 1.0 with the Decisions API or the Prompt API, written to `site.pagecat`. With Content Taxonomy 2.2, the categories also reach Google Ad Manager as Publisher Provided Signals (`IAB_CONTENT_2_2`) through the `gptPreAuction` module, with no extra setup beyond GPT targeting;
- answer publisher-defined questions about the page with the [Decisions API](https://github.com/explainers-by-googlers/decisions-api) (`DecisionModel`) or the Prompt API, written to `site.content.data`.

Prompt API keywords, categories and publisher questions are in Prebid.js 11.54.0 and later.

## API availability

| API | Used for | Status |
| --- | --- | --- |
| Language Detector | `languageDetector` | Chrome 138+ stable |
| Prompt API (`LanguageModel`) | `keywords`, `categories`, `decisions` | Chrome 148+ stable on the web |
| Decisions (`DecisionModel`) | `categories`, `decisions` | Experimental explainer; its dev trial prototype is behind a flag |

Every API is feature detected: when one is missing or `unavailable`, the module uses another one or skips that feature. See [Model selection](#model-selection) for how it picks between the Decisions API and the Prompt API. Other browsers get no data from this module.

Only language detection is on by default. Every other feature, and every fallback that can download a model, is opt-in.

## Integration

### Build Setup

```bash
gulp build --modules=rtdModule,chromeAiRtdProvider
```

### Basic Integration

```javascript
pbjs.setConfig({
  realTimeData: {
    dataProviders: [{
      name: 'chromeAi'
    }]
  }
});
```

### All features

```javascript
pbjs.setConfig({
  realTimeData: {
    dataProviders: [{
      name: 'chromeAi',
      params: {
        languageDetector: {
          enabled: true,
          confidence: 0.9
        },
        keywords: {
          enabled: true,
          maxKeywords: 10
        },
        categories: {
          enabled: true,
          maxCategories: 1,
          taxonomy: 6
        },
        decisions: {
          enabled: true,
          minConfidence: 0.7,
          questions: [
            { id: 'is_review', type: 'boolean', prompt: 'Is this page a product review?' },
            {
              id: 'audience',
              type: 'choice',
              prompt: 'Who is this page written for?',
              options: [
                { label: 'enthusiast', description: 'Hobbyists and experts' },
                { label: 'beginner', description: 'People new to the topic' },
                { label: 'general' }
              ]
            },
            { id: 'sentiment', type: 'score', prompt: 'Rate how positive the page is, from 1 (negative) to 5 (positive).' }
          ]
        }
      }
    }]
  }
});
```

## Configuration Options

| Parameter | Type | Description | Default |
| --- | --- | --- | --- |
| `allowModelDownload` | Boolean | Let the module make the browser download a model it needs. With `false`, every feature uses only models already on the device; see [Model downloads and user activation](#model-downloads-and-user-activation) | `true` |
| `languageDetector.enabled` | Boolean | Detect the page language | `true` |
| `languageDetector.confidence` | Number | Minimum confidence of the detected language (0 - 1) | `0.8` |
| `languageDetector.ortb2Path` | String | Where to write the language | `'site.content.language'` |
| `keywords.enabled` | Boolean | Extract keywords with the Prompt API | `false` |
| `keywords.maxKeywords` | Number | Maximum number of keywords | `10` |
| `keywords.prompt` | String | Replaces the default instruction, see [Custom prompts](#custom-prompts) | |
| `keywords.ortb2Path` | String | Where to write the keywords: a comma-separated string, or an array when the path ends in `kwarray` | `'site.content.keywords'` |
| `keywords.cacheInLocalStorage` | Boolean | Cache the keywords in localStorage | `true` |
| `categories.enabled` | Boolean | Classify the page into IAB tier 1 categories | `false` |
| `categories.taxonomy` | Number | AdCOM `cattax` of the categories: `6` (Content Taxonomy 2.2) or `1` (Content Category Taxonomy 1.0) | `6` |
| `categories.articlesOnly` | Boolean | Only classify pages marked up as a schema.org `Article` or a subtype, see [Categories](#categories-categories) | `true` |
| `categories.maxCategories` | Number | Maximum number of categories | `1` |
| `categories.prompt` | String | Replaces the default instruction, see [Custom prompts](#custom-prompts) | |
| `categories.gamPps` | Boolean | With taxonomy 6, also send the categories to Google Ad Manager as Publisher Provided Signals, see [Google Ad Manager](#google-ad-manager-publisher-provided-signals) | `true` |
| `categories.cacheInLocalStorage` | Boolean | Cache the categories in localStorage | `true` |
| `decisions.enabled` | Boolean | Answer `decisions.questions` about the page | `false` |
| `decisions.questions` | Array | Questions in the Decisions API schema shape, see below | `[]` |
| `decisions.minConfidence` | Number | Drop Decisions API answers with a lower confidence (0 - 1) | `0` |
| `decisions.promptFallback` | Boolean | Also allow the Prompt API, see [Model selection](#model-selection) | `true` |
| `decisions.cacheInLocalStorage` | Boolean | Cache the answers in localStorage | `true` |

## How It Works

On `init`, each enabled feature first looks for a result cached in localStorage for the current page URL. Otherwise it waits for `DOMContentLoaded` if the page is still loading, checks which API is available, reads the page text and runs the API. The auction never waits for this: `getBidRequestData` adds whatever results are ready, and results that arrive later are used by later auctions and page views.

Values the publisher already set in the auction's first party data are never overwritten.

### Page text

Keywords, categories and publisher questions get the same short text, read synchronously from the DOM, one labelled line each, skipping empty ones:

- `Title`: `document.title`, else `og:title`;
- `Description`: the `description` meta tag, else `og:description`;
- `Section and tags`: `article:section`, `parsely-section`, JSON-LD `articleSection` and `BreadcrumbList` names, `article:tag`, the `keywords` and `news_keywords` meta tags and JSON-LD `keywords`. Tag and keyword lists separated by commas or semicolons are split; repeats, names of more than 60 characters, the page title and breadcrumbs that link to the home page or to the page itself are left out;
- `URL path`: the URL path segments made only of words, such as `electric-cars`;
- `Content`: the first 500 characters of the main content.

HTML entities and tags in these values are decoded and removed.

The main content is the JSON-LD `articleBody` if it has at least 200 characters. Otherwise it is the text of the content blocks (paragraphs, list items, subheadings, quotes, preformatted text and definitions) of the first `article`, `main` or `[role=main]` element, or of the body, that has at least 200 characters of them, leaving out blocks whose text is more than half links. `article`, `main` and `[role=main]` elements inside a skipped element listed below, such as a teaser in a sidebar or a menu, aren't considered. Failing that, the main content is a shorter `articleBody`, else all the text of the first such element with at least 200 characters, else of the body.

Either way, these are left out: script, style, `noscript`, `template`, SVG and iframe contents; navigation, headers, footers, asides, figures and their captions; form controls (buttons, labels, selects and text areas); dialogs, tooltips and menus; elements marked `hidden` or `aria-hidden="true"`; and text that isn't rendered (`display: none` or `visibility: hidden`). Visibility is read with `checkVisibility()`, which needs up to date styles but no layout. Language detection gets the first 1000 characters of the main content, without the other lines.

### Model downloads and user activation

Chrome only downloads a model when the page has transient user activation. When the API a feature would use reports `downloadable` or `downloading` and the user hasn't interacted with the page, the feature waits for the next click, key press or tap and tries again. Language detection doesn't wait.

{: .alert.alert-warning :}
**Model downloads use your visitors' bandwidth and disk.** With the default `allowModelDownload: true`, enabling a feature can make a visitor's browser download its model in the background, after any click or key press on the page. The Decisions API and Prompt API models are large downloads, see [Model selection](#model-selection).

To use only models already on the visitor's device, set `allowModelDownload: false`. Every feature, language detection included, then uses an API only when it reports `available`. When it reports `downloadable` or `downloading`, the feature is skipped and logs why, without starting a download or waiting for user activation. `allowModelDownload` must be a boolean: any other value logs a warning and leaves downloads allowed. `allowModelDownload` is in Prebid.js 11.58.0 and later.

### Model selection

Categories and publisher questions can use either the Decisions API (`DecisionModel`, a model of about 163 MB) or the Prompt API (`LanguageModel`, Gemini Nano, about 3.5 GB). The models are shared across sites, so the module checks the availability of both and picks:

1. the one that is already `available`, preferring the Decisions API if both are;
2. otherwise the one that is already `downloading`;
3. otherwise the Decisions API if it is `downloadable`, so the smaller download is started;
4. otherwise the Prompt API, if it is `downloadable`.

For publisher questions, the Prompt API is only considered while `decisions.promptFallback` is on. Keywords only use the Prompt API. With `allowModelDownload: false`, only step 1 applies.

The Decisions API and the Prompt API classified categories about equally well in testing. Publisher questions haven't been compared on the two APIs.

### Language (`languageDetector`)

The top language detected with at least `confidence` is written to `languageDetector.ortb2Path`. It is always cached in localStorage.

### Keywords (`keywords`)

The Prompt API returns up to `maxKeywords` keywords through a JSON schema `responseConstraint`. The result is written to `keywords.ortb2Path` as a comma-separated string, which is the OpenRTB type of `keywords`, or as an array for a `kwarray` path.

The module no longer uses the Summarizer API: it runs on the same on-device model as the Prompt API, and its one-sentence summary made a poor keyword. `summarizer` params log a warning. `summarizer.enabled: true` turns on `keywords` instead (unless `keywords.enabled` is set), with `summarizer.ortb2Path` and `summarizer.cacheInLocalStorage` if `keywords` doesn't set them; the other `summarizer` options are ignored. The keywords are now written as a comma-separated string rather than an array of one summary, unless the path ends in `kwarray`.

### Categories (`categories`)

The model picks tier 1 category names of the configured taxonomy, and the module maps them to their IDs, drops any name that isn't in the list, keeps at most `maxCategories` and writes them to `site.pagecat`. It sets `site.cattax` to the taxonomy only when the auction has no `site.cattax`.

- With the Prompt API, a JSON schema `responseConstraint` limits the answer to the category names, most relevant first.
- With the Decisions API, the names are asked as one choice question. A question can have at most 26 options, so Content Taxonomy 2.2's 29 names are split into two questions, and the most probable answers across both are kept.

The model is given category names rather than IDs, which it mostly picked from the top of the list regardless of the page. It isn't asked for confidence scores either: they were high for wrong categories too, so `categories.minScore` is no longer supported and is ignored with a warning. Extra categories were often unrelated to the page, so `maxCategories` defaults to 1; set it to 2 or more for pages that often have more than one topic.

With `articlesOnly` (the default), categories are only detected on pages with a JSON-LD node of type `Article` or one of its subtypes (a type ending in `Article` or `BlogPosting`, or `Report`), at the top level, in an array or in `@graph`, or with exactly one microdata item of such a type (listings usually have several). Home, section, search and tag pages rarely have one, and their text describes many articles. `og:type` isn't used, because many themes set `og:type=article` on every page. Set `articlesOnly: false` to classify every page.

The bundled tier 1 lists come from the IAB Tech Lab taxonomy files:

- `taxonomy: 6`, Content Taxonomy 2.2: the 29 topical categories, with numeric IDs from 1 to 680. IDs above 680 are never used. The file's other parentless rows are left out: Sensitive Topics (`v9i3On`), Brand Suitability and Risk (`MRkz4Q`), and the Content Channel, Type, Source, Media Format, Language and Source Geo extension dimensions (1000 - 1219).
- `taxonomy: 1`, Content Category Taxonomy 1.0: `IAB1` - `IAB23`. `IAB24` Uncategorized, `IAB25` Non-Standard Content and `IAB26` Illegal Content are left out because they aren't page topics.

#### Google Ad Manager Publisher Provided Signals

With `taxonomy: 6`, the categories are also added to `site.content.data` as an entry with `ext.segtax: 6`:

```javascript
{ name: 'chromeAi', ext: { segtax: 6 }, segment: [{ id: '1' }, { id: '640' }] }
```

The `gptPreAuction` module, which is on by default when it is in the build, sends segtax 6 entries to GPT as the `IAB_CONTENT_2_2` Publisher Provided Signals when targeting is set with `setTargetingForGPTAsync`. This module never calls `googletag` itself. The entry is added even when the publisher's own `site.pagecat` is kept, but not when `site.content.data` already has a segtax 6 `chromeAi` entry.

```bash
gulp build --modules=rtdModule,chromeAiRtdProvider,gptPreAuction
```

```javascript
pbjs.setConfig({
  realTimeData: {
    dataProviders: [{
      name: 'chromeAi',
      params: {
        categories: { enabled: true } // taxonomy 6 and gamPps are the defaults
      }
    }]
  }
});
// later, after the auction:
pbjs.setTargetingForGPTAsync();
```

Set `categories.gamPps: false` to keep the categories out of `site.content.data` and GAM. Google Ad Manager has no Publisher Provided Signals taxonomy for Content Category Taxonomy 1.0, so `taxonomy: 1` never adds this entry: use 2.2 for GAM.

The module doesn't use the [Classifier API](https://github.com/explainers-by-googlers/classifier-api): its explainer says it is no longer pursued.

Categories are not written when the auction already has `site.pagecat`, or when the publisher's site categories are in another taxonomy than `categories.taxonomy`: a different `site.cattax`, or, for taxonomy 6, `site.cat` or `site.sectioncat` without `site.cattax` (which OpenRTB reads as taxonomy 1). When they match, `site.pagecat` is added next to the publisher's categories. `site.cattax` also describes `site.cat` and `site.sectioncat`, so it can't be changed.

### Custom prompts

`keywords.prompt` and `categories.prompt` replace the module's default instruction. For a prompt of your own, ask a [publisher question](#asking-your-own-question). The module still adds the rest:

- for categories, the tier 1 category names (one per line) and then the page text. With the Decisions API, the prompt is the choice question asked over the names;
- for keywords, the page text.

The Prompt API's `responseConstraint` still applies, so a custom prompt can't produce categories outside the taxonomy list, more than `maxCategories` or `maxKeywords` results, or another response shape. A prompt that isn't a non-empty string is ignored with a warning, and the default is used. Changing the prompt refreshes cached results.

```javascript
categories: {
  enabled: true,
  prompt: 'Pick the category that best describes the main subject of this recipe site page.'
}
```

### Publisher questions (`decisions`)

`decisions.questions` uses the question shape of the Decisions API schema:

| Field | Description |
| --- | --- |
| `id` | Question name, used as the segment `id` |
| `type` | `'boolean'`, `'choice'` or `'score'` |
| `prompt` | The question |
| `options` | `[{ label, description }]`. Required for `choice`; optional for `score`, where it defaults to `'1'` - `'5'`. `boolean` answers are `'true'` or `'false'` |

The Decisions API answers all questions in one pass. Answers with a confidence below `minConfidence` are dropped. When the Prompt API is picked instead (see [Model selection](#model-selection)), it answers constrained by a JSON schema built from the same questions so that each answer is one of the question's labels; it gives no confidence, so `minConfidence` doesn't apply.

The answers are added to `site.content.data` as one entry, without `ext.segtax`, separate from the categories entry:

```javascript
{
  name: 'chromeAi',
  segment: [
    { id: 'is_review', value: 'true' },
    { id: 'audience', value: 'enthusiast' },
    { id: 'sentiment', value: '4' }
  ]
}
```

No entry is added when `site.content.data` already has a `chromeAi` entry without `ext.segtax`.

#### Asking your own question

A publisher question is the module's way to run a custom prompt: `prompt` is free text, and the answer is constrained to the question's labels, so it can be used as a segment. The module doesn't run prompts with free-form output.

- Use `boolean` for yes/no questions, `choice` to pick one of up to 26 labels (give each a `description` when the label alone is ambiguous), and `score` for a scale.
- The prompt only sees the [page text](#page-text), not images, video, ads or comments loaded later, so ask about what that text shows.
- Keep each `prompt` to one question; ask several questions rather than combining them. All questions are answered together, in one model call over the same text.
- Changing the questions refreshes cached answers.

#### Example: brand safety

```javascript
decisions: {
  enabled: true,
  minConfidence: 0.8,
  questions: [
    { id: 'brand_safe', type: 'boolean', prompt: 'Is this page safe for mainstream brands to advertise on, free of adult content, violence, hate speech, illegal drugs, tragedy and graphic news?' },
    {
      id: 'sensitive_topic',
      type: 'choice',
      prompt: 'Which sensitive topic is this page mainly about, if any?',
      options: [
        { label: 'none' },
        { label: 'adult', description: 'Sexual or adult content' },
        { label: 'violence', description: 'Violence, crime, war or terrorism' },
        { label: 'tragedy', description: 'Death, disasters or accidents' },
        { label: 'hate', description: 'Hate speech or discrimination' },
        { label: 'drugs', description: 'Illegal drugs, alcohol or tobacco' },
        { label: 'gambling' }
      ]
    }
  ]
}
```

Bidders receive the answers in `site.content.data` (for example `{ id: 'brand_safe', value: 'false' }`). To also use them on the page, for example as an ad server key-value, read them from a bid request:

```javascript
pbjs.onEvent('bidRequested', (bidderRequest) => {
  const entry = (bidderRequest.ortb2?.site?.content?.data || [])
    .find(data => data.name === 'chromeAi' && data.ext?.segtax == null);
  const answer = entry?.segment.find(segment => segment.id === 'brand_safe')?.value;
  if (answer) googletag.cmd.push(() => googletag.pubads().setTargeting('brand_safe', answer));
});
```

Treat the answer as a signal, not a verification service:

- No answer means not yet known, not safe: the first page view, browsers without the APIs, and pages whose answer arrives after the auction (see [How It Works](#how-it-works)) have none.
- With the Decisions API, `minConfidence` drops uncertain answers; the Prompt API gives no confidence, so its answers are always kept.
- The on-device model can be wrong, and the page text leaves out much of what an ad can appear next to.

## Storage

All results are stored in localStorage under the `chromeAi_detected_data` key, as an object keyed by page URL, when storage is allowed for the module by the activity controls (the [`accessDevice` activity](/dev-docs/activity-controls.html) with `storageType: 'html5'`, which TCF consent can also deny).

Keywords, categories and answers are stored with a hash of the settings that shape them (`maxKeywords` and `prompt`; `taxonomy`, `maxCategories`, `articlesOnly` and `prompt`; the questions and `minConfidence`) and of a version of the module's model input, and detected again when those change.

## Requirements

- Chrome with the APIs above, on a device that meets their hardware requirements. In cross-origin iframes, the Prompt and Decisions APIs need `allow="language-model"`.
- At least 20 characters of page text.

## Limitations

- Results depend on the on-device models and on the page text described in [Page text](#page-text).
- Categories are tier 1 only.
