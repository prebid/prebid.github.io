# Agent Guidelines

Guidance for anyone, human or coding agent, preparing a pull request for docs.prebid.org. Most docs PRs
describe a bidder adapter or a module; the sections below say what reviewers check on each kind of page,
so the PR can merge on the first pass.

- [Workflow](#workflow)
- [Style for vendor modules](#style-for-vendor-modules)
- [What reviewers check, by page type](#what-reviewers-check-by-page-type)
  - [Bidder pages](#bidder-pages)
  - [Alias pages](#alias-pages)
  - [Renames and removals](#renames-and-removals)
  - [Module pages: User ID, RTD, analytics and general modules](#module-pages-user-id-rtd-analytics-and-general-modules)
  - [Prebid Server](#prebid-server)
  - [Core and feature docs](#core-and-feature-docs)
- [Bidder front-matter reference](#bidder-front-matter-reference)
- [Worked example: a minimal bidder page](#worked-example-a-minimal-bidder-page)
- [Front matter for other page types](#front-matter-for-other-page-types)
- [Site markup](#site-markup)
- [Pre-PR checklist](#pre-pr-checklist)

## Workflow

- Lint every Markdown file you change with the linter CI runs (markdownlint-cli2) and the repository
  configuration: `npx --yes markdownlint-cli2 --config .markdownlint.json <files>`. The older
  `markdownlint --config .markdownlint.json <files>` (markdownlint-cli) misses rules CI enforces, such as
  heading levels after a front-matter title (MD001) and table pipe style (MD060).
- CI lints whole changed files, not only the changed lines, so fix existing errors in any file you touch.
  `npx --yes markdownlint-cli2 --fix --config .markdownlint.json <files>` fixes most of them.
- If lint errors occur, fix them before creating a pull request.
- Verify the site builds with `bundle exec jekyll build` when possible.
- Check for broken internal links with `npm run linkcheck` (requires [lychee](https://lychee.cli.rs/guides/getting-started/)).
- Please name your branch to include codex or agent in the branch name
- If you cannot run markdownlint please warn your user to setup their environment using the instructions in README.md and document your failure in your pr description
- To read a published page, fetch its Markdown: replace `.html` with `.md` (e.g. `https://docs.prebid.org/dev-docs/bidders/msft.md`). `https://docs.prebid.org/llms.txt` indexes every page.
- Link the Prebid.js or Prebid Server pull request that the docs describe. Docs for adapters and modules
  are merged after that code is merged and released.

## Style for vendor modules

- You are a technical writer, be succinct. Redundant prose is annoying to readers.
- don't repeat metadata in the prose for an adapter doc
- do not explain at length prebid implementation beyond the scope of the module, eg how to request a bid when you have an id module vendor
- give complete parameter types and definitions
- Write for publishers deciding whether and how to use the adapter. Useful: account or setup
  requirements, the currency you bid in, whether user sync is recommended, behaviour that differs from
  what Prebid does by default. Not useful: restating the front matter (media types, floors, deals, GDPR
  support), describing generic OpenRTB, Prebid or Floors Module behaviour, marketing copy, internal notes.
- Review AI-drafted pages before submitting. Reviewers remove bullet lists that summarise the adapter code
  and paragraphs that describe what every adapter does.
- Document only behaviour that is in merged code. Leave out features that depend on unmerged changes or
  on services that aren't live yet; add them in a follow-up PR.
- Use a role address (for example `prebid@example.com`) rather than a personal email for contact details.

## What reviewers check, by page type

### Bidder pages

Bidder pages live in `dev-docs/bidders/<biddercode>.md` and use `layout: bidder`. The layout renders the
title, a Features table built from the front matter, and the "Send All Bids" ad server keys, so the page
body only needs what the front matter can't say.

- **File name and bidder code.** The file name is the bidder code: `dev-docs/bidders/example.md` has
  `biddercode: example`, and the code matches the code in the Prebid.js or Prebid Server adapter exactly,
  including case. Check that no page for the bidder exists under another name before adding one.
- **Front matter is complete.** Set every field in the
  [front-matter reference](#bidder-front-matter-reference), including fields whose value is `false`. A field
  you leave out renders as "check with bidder", which reviewers send back as incomplete.
- **Claims match the code.** `pbjs: true` only with a Prebid.js adapter, `pbs: true` only with a merged
  Prebid Server adapter or alias (see [Prebid Server](#prebid-server)). `tcfeu_supported: true` only with a
  `gvl_id`. GPP support goes in `gpp_sids`. `media_types` lists only formats the adapter accepts.
- **Bid params table** in the standard format (see the [worked example](#worked-example-a-minimal-bidder-page)).
  Parameter names, types and required/optional scope match the adapter's validation (for Prebid.js,
  `isBidRequestValid`; for Prebid Server, the bidder's JSON schema). A parameter that becomes required is a
  breaking change and generally belongs in a major release. An exception for a module with no users needs
  independent reviewer validation; the module maintainer's assertion alone is not enough.
- **Headings start at `##`.** The layout renders the title as the page's `h1`, and markdownlint counts the
  front-matter `title` as the `h1`, so `###` as the first heading fails CI.
- **Short body.** Typical sections: a note on registration or setup, Bid Params, and only where relevant
  First Party Data, user sync, video or native specifics, and test parameters.
- **User sync and storage.** Say whether user sync is recommended and which type (iframe or image); don't
  list sync endpoints. If the adapter needs `storageAllowed`, add
  `{% include dev-docs/storageAllowed.md %}`. If the adapter sends data when it times out, add
  `dev-docs/reports-timeout-events.md` with the endpoint and the data sent (see existing pages for the
  parameters).
- **Examples** for `pbjs.setConfig` or ad units run as written and show only what the adapter needs.

### Alias pages

An alias of another adapter gets its own page, named after the alias's bidder code.

- Set `biddercode` to the alias code and `aliasCode` to the parent adapter, so the download page offers
  the parent module (it builds the module name as `<aliasCode>BidAdapter`). If the module file name
  doesn't follow that pattern, set `filename` to the full module name instead.
- If the alias has no GVL ID of its own but claims TCF support, set `gvl_id` to the parent's ID followed
  by the company name in parentheses, for example `gvl_id: 9999 (parentcompany)`.
- Fill in the rest of the front matter for the alias itself: params, media types and privacy support can
  differ from the parent.
- Don't describe which aliases an adapter has on the parent's page; each alias page is listed on its own.

### Renames and removals

- **Rename** (rebrand or bidder-code change): keep the old URL working with `redirect_from` in the
  surviving page's front matter, and add a one-line note under the title naming the old code:

  ```yaml
  redirect_from:
    - /dev-docs/bidders/oldcode.html
  ```

  When the adapter keeps accepting the old bidder code, set `prevBiddercode: oldcode`; the layout prints a
  note under the ad server keys. The renaming FAQ in `dev-docs/faq.md` covers `filename`, `aliasCode`
  and `prevBiddercode` in detail.
- **Removed from Prebid.js:** keep the page and set `enable_download: false` with
  `pbjs_version_notes: removed in 11.0` (the major version that removed it). The layout shows the reason,
  and the download page leaves the module out. Ask the maintainers before deleting a page; publishers on
  older versions still read them.

### Module pages: User ID, RTD, analytics and general modules

- **One page per module, named after the module.** User ID submodules live in
  `dev-docs/modules/userid-submodules/` (`layout: userid`), analytics adapters in `dev-docs/analytics/`
  (`layout: analytics`), RTD providers and other modules in `dev-docs/modules/` (`layout: page_v2` with
  `page_type: module`). See [front matter for other page types](#front-matter-for-other-page-types).
- **The module code matches the Prebid.js module file**: `module_code` is the full file name without the
  extension (`exampleRtdProvider`), `useridmodule` is the ID module file (`exampleIdSystem`), and
  `modulecode` on analytics pages is the name before `AnalyticsAdapter` (`example` for
  `exampleAnalyticsAdapter`). A wrong code gives the download page a checkbox for a module that doesn't
  exist.
- **Build instructions** name the real modules, for example
  `gulp build --modules=rtdModule,exampleRtdProvider` or `gulp build --modules=userId,exampleIdSystem`.
- **Configuration table** for every parameter, with name, scope, type, description and example, matching
  the module code.
- **No generic module documentation.** Link to the Real-Time Data guide
  (`/dev-docs/add-rtd-submodule.html`) or the User ID module page (`/dev-docs/modules/userId.html`) instead of explaining `auctionDelay`, `waitForIt`
  or `storage` in general; state your recommended values instead.
- **Privacy fields** (`gvl_id`, `tcfeu_supported`, `gpp_sids`, and so on) follow the same rules as on
  bidder pages.
- **Bidder-agnostic examples.** Use placeholder bidder codes such as `bidderA` and `bidderB` in examples,
  not a real bidder, unless the example depends on that bidder.

### Prebid Server

Prebid Server bidders share the bidder page with Prebid.js; there is no separate PBS bidder page.

- Set `pbs: true` only when the bidder (or alias) is merged into Prebid Server Go or Java, and link that
  PR. Prebid Server PRs often merge later than Prebid.js ones: submit the page with `pbs: false` (and
  `pbs_app_supported: false`) once the Prebid.js adapter is released, and send a second PR that sets
  `pbs: true` with the PBS PR linked.
- `pbs_app_supported` is shown only when `pbs: true`; set it to `true` only if the PBS adapter supports app
  requests.
- If Prebid Server params differ from Prebid.js params, add a separate "Prebid Server Bid Params" table.
- If the Prebid Server bidder code differs from the Prebid.js one only in case, set `pbs_biddercode` to the
  PBS code; the docs-vs-code sync report reads it.
- A bidder that needs the Prebid.js adapter to work through Prebid Server can add
  `{% include dev-docs/pbjs-adapter-required-for-pbs.md %}`.
- Prebid Server modules are documented in `prebid-server/pbs-modules/` with `layout: page_v2`,
  `page_type: pbs-module`, `title`, `display_name` and `sidebarType: 5`; link them from
  `prebid-server/pbs-modules/index.md`.

### Core and feature docs

- Behaviour, defaults and option names match the code; cite the Prebid.js or Prebid Server PR, and give the
  first version with the behaviour where readers need it (for example "Prebid.js 11.48 and later").
- Examples run as written: `pbjs.setConfig`, not `config.setConfig`; a second `setConfig` call with the same
  top-level key replaces the first, so don't split one object across calls.
- Use placeholder bidder codes (`bidderA`) in generic docs.
- Describe the product as it is. Where readers need a version, give the first one with the behaviour
  ("Prebid.js 11.48 and later") instead of relative time words.
- Add pages you create to `_data/sidebar.yml` (see README.md, "Sidebar").

## Bidder front-matter reference

The bidder layout reads these fields through `_includes/dev-docs/bidder-meta-data.html` and
`_layouts/bidder.html`; the download page (`download.md`), the bidder lists and the docs-vs-code sync
report (`.github/scripts/check-product-sync.js`) read some of them too. Write values as YAML, with a space
after the colon. "Shown as" is what the Features table displays.

| Field | Values | Shown as / used for | Must match |
| --- | --- | --- | --- |
| `layout` | `bidder` | page template | |
| `title` | display name | page title, bidder lists, llms.txt | |
| `description` | one line, e.g. `Prebid Example Bidder Adapter` | page description, llms.txt | |
| `biddercode` | bidder code | Features table, ad server keys, download checkbox | file name; adapter bidder code |
| `aliasCode` | parent adapter code | download page module `<aliasCode>BidAdapter` | Prebid.js module file stem |
| `filename` | full module name, e.g. `exampleBidAdapter` | download page module (overrides `aliasCode`) | Prebid.js module file |
| `prevBiddercode` | earlier bidder code | rename note below the ad server keys | code still accepted by the adapter |
| `pbs_biddercode` | PBS bidder code | sync report only | PBS bidder code, when case differs |
| `pbjs` | `true` / `false` | "Prebid.js Adapter"; Prebid.js bidder list and download page include only `true` | Prebid.js adapter exists |
| `pbs` | `true` / `false` | "Prebid Server Adapter"; Prebid Server bidder list | merged PBS Go or Java adapter |
| `pbs_app_supported` | `true` / `false` | shown only when `pbs: true` | PBS adapter app support |
| `media_types` | comma list of `video`, `native`; prefix `no-display` if banner isn't supported | display is shown unless `no-display` is listed; `video`, `native` shown when listed | formats the adapter accepts |
| `multiformat_supported` | `will-bid-on-any`, `will-bid-on-one`, `will-not-bid` | shown as written | adapter behaviour with multi-format ad units |
| `gvl_id` | IAB GVL ID, `none`, or parent ID with name in parentheses for aliases | shown as written | IAB Global Vendor List |
| `tcfeu_supported` | `true` / `false` | `true` → yes, anything else → no | needs `gvl_id` |
| `gpp_sids` | comma list of `tcfeu`, `tcfca`, `usnat`, `usstate_all`, `usp` | shown as written; any value lists the bidder as GPP-capable | sections the adapter reads |
| `gpp_supported` | `false` | `false` with no `gpp_sids` → None; superseded by `gpp_sids` for support claims | |
| `usp_supported` | `true` / `false` | yes / no | |
| `coppa_supported` | `true` / `false` | yes / no | |
| `dsa_supported` | `true` / `false` | yes / no | |
| `schain_supported` | `true` / `false` | yes / no; supply chain module's bidder list | |
| `dchain_supported` | `true` / `false` | yes / no | |
| `userIds` | `all`, or comma list of ID module names | shown as written; empty → none | ID modules the adapter reads |
| `safeframes_ok` | `true` / `false` | yes / no | creatives render in SafeFrames |
| `deals_supported` | `true` / `false` | yes / no | |
| `floors_supported` | `true` / `false` | yes / no | adapter reads the Floors Module |
| `fpd_supported` | `true` / `false` | yes / no; document which fields are read | |
| `ortb_blocking_supported` | `true`, `partial`, `false` | as written; `true` requires `bcat`, `badv`, `battr` and `bapp` | |
| `endpoint_compression` | `true` / `false` | yes / no | adapter gzips requests |
| `privacy_sandbox` | `no`, or comma list of `paapi`, `topics` | shown as written | PBS or older Prebid.js only |
| `prebid_member` | `true` / `false` | Prebid.org member | |
| `enable_download` | `false` to hide | layout note "not available in current versions"; download page skips it | |
| `pbjs_version_notes` | e.g. `removed in 11.0` | layout note and download page | |
| `redirect_from` | list of old paths | redirect from old URLs | |
| `sidebarType` | `1` | opens the Prebid.js sidebar section | |

Notes:

- `userIds` is the field the template reads. Pages that use `userId` render "none".
- `banner` and `audio` in `media_types` are not rendered; display appears unless `no-display` is listed, so
  `media_types: video` shows "display, video". A video-only adapter uses `no-display, video`.
- Don't set `gpp_sids: none`: the GPP bidder list counts any value as support. Use
  `gpp_supported: false` when no sections are supported.
- `gdpr_supported`, `bidder_supports_deals` and similar invented names are ignored by the template.

## Worked example: a minimal bidder page

```markdown
---
layout: bidder
title: Example
description: Prebid Example Bidder Adapter
biddercode: example
pbjs: true
pbs: false
media_types: video, native
multiformat_supported: will-bid-on-any
gvl_id: 9999
tcfeu_supported: true
gpp_sids: tcfeu, usnat
usp_supported: true
coppa_supported: false
dsa_supported: false
schain_supported: true
dchain_supported: false
userIds: all
safeframes_ok: true
deals_supported: true
floors_supported: true
fpd_supported: true
ortb_blocking_supported: partial
prebid_member: false
sidebarType: 1
---

## Registration

The Example adapter requires an account. Contact <prebid@example.com> for a `placementId`.

## Bid Params

{: .table .table-bordered .table-striped }
| Name          | Scope    | Description                   | Example   | Type     |
|---------------|----------|-------------------------------|-----------|----------|
| `placementId` | required | Placement ID from Example     | `'12345'` | `string` |
| `bidFloor`    | optional | Floor CPM in USD              | `0.5`     | `number` |

## First Party Data

The adapter reads `ortb2.site`, `ortb2.user.data` and `ortb2Imp.ext.data`.

## OpenRTB Blocking

The adapter sends `bcat` and `badv`; it ignores `battr` and `bapp`.

## User Sync

Iframe user sync is recommended.
```

- The table class line goes directly above the table, with no blank line between them.
- Keep the column order Name, Scope, Description, Example, Type. Scope is `required` or `optional`; Type is
  `string`, `number`, `integer`, `boolean`, `object`, or an array such as `string[]`. Quote string
  examples (`'12345'`).
- A table with columns padded to the same width (aligned) or with no padding (compact) both pass lint, as
  long as every row of the table uses the same style.
- `fpd_supported: true` and `ortb_blocking_supported: partial` come with a short section saying what is
  supported, as above. Add a section only when it says something the front matter doesn't.

## Front matter for other page types

User ID submodule (`dev-docs/modules/userid-submodules/`, `_layouts/userid.html`):

```yaml
---
layout: userid
title: Example ID
description: Example ID User ID sub-module
useridmodule: exampleIdSystem
bidRequestUserId: exampleId
eidsource: example.com
example: '"1111"'
---
```

Analytics adapter (`dev-docs/analytics/`, `_layouts/analytics.html`). The layout appends "Analytics Adapter"
to a `title` that doesn't contain "Analytics".

```yaml
---
layout: analytics
title: Example
description: Example Analytics Adapter
modulecode: example
prebid_member: false
gvl_id: 9999
tcfeu_supported: true
usp_supported: true
coppa_supported: false
gpp_sids: tcfeu, usnat
enable_download: true
---
```

RTD provider or other module (`dev-docs/modules/`, listed on the module index and download page):

```yaml
---
layout: page_v2
title: Example RTD Provider
display_name: Example
description: One line on what the module does
page_type: module
module_type: rtd
module_code: exampleRtdProvider
enable_download: true
vendor_specific: true
sidebarType: 1
---
```

- `module_type: rtd` marks RTD providers in the module index; leave it out for other modules.
- `vendor_specific: true` puts the module under "Vendor-Specific Modules"; `recommended` and
  `min_js_version` are for modules the Prebid maintainers recommend.
- `enable_download: false` with `pbjs_version_notes` marks removed modules, as on bidder pages.

## Site markup

- **Alerts:** put `{: .alert.alert-info :}` or `{: .alert.alert-warning :}` (also `alert-success`,
  `alert-danger`) on the line above a paragraph, instead of bold "Note" text or extra headings.
- **Links:** use relative links to other pages on the site (`/dev-docs/modules/userId.html`), not
  `https://docs.prebid.org/...`.
- **No manual anchors or tables of contents on bidder pages:** headings get anchors automatically, and the
  bidder layout doesn't render a TOC.
- **No `---` separators** in the body; the YAML front matter at the top is required (removing it drops the
  title and shifts every heading).
- **Placeholder bidder codes** (`bidderA`, `bidderB`) in generic examples.
- **Includes** (`{% include %}`) are not expanded in the `.md` copies that agents read, so content readers
  need goes in the page itself (see README.md, "Markdown for AI Agents").

## Pre-PR checklist

- [ ] markdownlint-cli2 passes on every changed `.md` file with `.markdownlint.json`, including errors that
      were already in the file.
- [ ] `bundle exec jekyll build` succeeds, if you can run it.
- [ ] `npm run linkcheck` passes, if lychee is installed.
- [ ] The PR description links the Prebid.js or Prebid Server PR, and that code is merged.
- [ ] File name, `biddercode` and module codes match the code exactly.
- [ ] Every front-matter field is set, and every claim (`pbs`, `tcfeu_supported`, `gpp_sids`,
      `media_types`, `userIds`) matches the code.
- [ ] The params table matches the adapter's validation, with types and scope.
- [ ] Headings start at `##`; no prose repeats the front matter or describes generic Prebid behaviour.
- [ ] Renames have `redirect_from`; removals have `enable_download: false` and `pbjs_version_notes`.
