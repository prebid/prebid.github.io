# docs.prebid.org source

This repository contains the source files for the Prebid.js documentation site at [Prebid.org](https://prebid.org).

Please see the sections below for more information:

* [Contributing](#contributing)
* [License](#license)
* [Prerequisites](#prerequisites)
* [Running Jekyll Locally](#running-jekyll-locally)
* [Building Assets](#building-assets)
* [The Downloads Page](#the-downloads-page)
* [Thanks](#thanks)

<a name="contributing"></a>

## Contributing

Thanks in advance for your contribution!

For smaller changes, such as fixing a typo or adding a new section to an existing page, submit a pull request.

For larger changes such as reorganizing the site and moving/removing content, you may want to open an issue so we can discuss the work beforehand.  This is a good idea because:

* We want to value your time, so you don't do unnecessary work
* We want to value our users' time; we don't want to break links and bookmarks for users

<a name="license"></a>

## License

All docs are under the license shown in the `LICENSE` file in this directory.

<a name="prerequisites"></a>

## Prerequisites

The site is hosted on GitHub pages, and uses [Jekyll](https://jekyllrb.com/) to generate the HTML. Jekyll is written in the [Ruby](https://www.ruby-lang.org/en/) language.

1. follow the instructions at [jekyllrb.com/docs/installation/](https://jekyllrb.com/docs/installation/) for your OS
1. gem install github-pages
1. start Jekyll as described below

For CSS, the site uses Jekyll board tools to compile SCSS down to CSS.

1. Install `boostrap` via `npm install` to make the build work
1. [Jekyll assets management](https://jekyllrb.com/docs/assets/)
1. [Jekyll SASS plugin](https://jekyllrb.com/docs/configuration/sass/)

The markdown files are linted via [markdownlint-cli](https://github.com/igorshubovych/markdownlint-cli). VSCode supports the [.markdownlintignore](.markdownlintignore) file.
You may need to configure the disabled rules specified in [.markdownlint.json](.markdownlint.json) directly in your project settings. You can invoke linting in CLI via

```bash
markdownlint --config .markdownlint.json "**/*.md"
```

<a name="running-jekyll-locally"></a>

## Running Jekyll Locally

Before submitting a pull request, you should run the site locally to make sure your edits actually work.

To get started editing the site and seeing your changes, clone this repo and enter the following commands in your terminal:

```bash
JEKYLL_ENV=production bundle exec jekyll serve --watch --incremental
```

Site search uses [Pagefind](https://pagefind.app/), which indexes the built site. To try search locally, build the index once (with Node.js installed) while `jekyll serve` is running; Jekyll keeps the `_site/pagefind` folder between rebuilds:

```bash
npx -y pagefind --site _site
```

You should see output that looks something like this:

```bash
Configuration file: /Users/me/git/prebid.github.io/_config.yml  
            Source: /Users/me/git/prebid.github.io  
       Destination: /Users/me/git/prebid.github.io/_site  
 Incremental build: disabled. Enable with --incremental  
      Generating...   
                    done in 13.596 seconds.  
 Auto-regeneration: enabled for '/Users/me/git/prebid.github.io'  
Configuration file: /Users/me/git/prebid.github.io/_config.yml  
    Server address: http://127.0.0.1:8080/  
  Server running... press ctrl-c to stop.  
...  
...  
```

Open the `Server address` URL in your browser, and you should see a locally running copy of the site.

The Sales Agent testing scoreboard uses a checked-in summary for local builds. Refresh it with `node .github/scripts/refresh-salesagent-scoreboard.js`. The Pages workflow refreshes the summary before each deployment and runs daily; it deploys the downloaded data without committing it to the repository.

The Sales Agent guides under `/agents/salesagent/` are published from the latest [salesagent](https://github.com/prebid/salesagent) release and are not committed. Before `jekyll serve`, generate them with `node .github/scripts/refresh-salesagent-docs.js`; without them, the Sales Agent sidebar links return 404 locally. Netlify builds run the script from `_plugins/salesagent_docs.rb`. To publish another salesagent page, add it to `_data/salesagent_docs.yml` and to the Prebid Agents section of `_data/sidebar.yml`.

### Examples from the Prebid.js repository

Some pages under `dev-docs/examples/` show code taken from an example page in the Prebid.js repository's `integrationExamples/` directory, so the docs and the repository share one copy. Every build (GitHub Actions, Netlify and local `bundle exec jekyll build`) runs `.github/scripts/fetch-prebidjs-examples.js` from `_plugins/prebidjs_examples.rb`. The script downloads each referenced example at `prebidjs_examples_ref` in `_config.yml` and writes the marked sections to `_data/prebidjs_examples.json`, which is not committed:

* `<!-- docs:html:start -->` … `<!-- docs:html:end -->` around the markup shown in the html tab
* `// docs:js:start` … `// docs:js:end` inside the page's inline script, around the code shown in the js tab

Leave the example's `<script src>` tags for Prebid.js and GPT outside the markers: the example widget loads the hosted non-prod Prebid.js and GPT itself. The page includes `intercept-banner-not-for-prod.js`, which answers every bid request with a test creative, so the example keeps its own bidder and params. A page reads an example like this:

```liquid
{% assign example = site.data.prebidjs_examples["integrationExamples/gpt/hello_world_request_hook.html"] %}
{% capture htmlCode %}
<script src="intercept-banner-not-for-prod.js"></script>
{{ example.html }}
{% endcapture %}
{% include code/web-example.html id="my-example" html=htmlCode js=example.js scripts="pbjs,gpt" %}
```

The Markdown copy of each page (`.md` and `llms.txt`) is published without running Liquid, so it has no example code; link the source file at the same Prebid.js release with a literal URL so those readers can find it. The build fails if a referenced file or one of its marker pairs is missing. Without network access, the build keeps an existing `_data/prebidjs_examples.json` for the same ref; to build from a local Prebid.js checkout instead, set `PREBIDJS_EXAMPLES_DIR` to its path. Set `prebidjs_examples_ref` to a Prebid.js release tag so the docs show code that works with the released Prebid.js.

<a name="checking-links"></a>

## Checking Links

CI checks internal links and anchors in the built site with [lychee](https://lychee.cli.rs/), configured in [lychee.toml](lychee.toml). To run the same check locally, [install lychee](https://lychee.cli.rs/guides/getting-started/) and run:

```bash
npm run linkcheck
```

<a name="building-assets"></a>

## Building Assets

* `npm run dev` to build unminified CSS for development
* `npm run prod` to build minified CSS for production
* `npm run watch` to use [Browsersync](https://browsersync.io) to rebuild CSS on demand and reload the browser

## The Downloads Page

Please don't submit PRs to the Prebid.org downloads page. That page gets updated in tandem with the Prebid.js release process.

The Downloads page is generated from [the Markdown bidder adapter docs](https://github.com/prebid/prebid.github.io/tree/master/dev-docs/bidders), so the process for updating is:

1. Your adapter code is merged into Prebid.js
2. Your bidder docs PR is submitted over here to the docs site
3. Your adapter code is included with a release
4. Once your adapter code is actually released, we merge the adapter docs PR, and the Downloads page is automagically updated with a checkbox to include your adapter.

This means an adaptor is not available to download from Prebid.org as soon as the code gets merged into Prebid.js - it will be available after the next release (usually in a couple of weeks).

### Pending release labels

A reviewer labels docs PRs that wait for code "Pending PBJS Release", "Pending PBS Release", "Pending Prebid Mobile Release", "Pending Prebid Module Release" or "Pending Next Major Release". Every day, the [pending release check](.github/workflows/pending-release-check.yml) looks at the code PRs each one links to (in its description or comments, or code PRs that mention it):

* When all of them are merged and in their repo's latest release, it adds the "Ready to merge: code released" label and comments with the releases. A docs maintainer then merges the PR; the pending label stays on it.
* When only some have shipped (for example, PBS-Java released but PBS-Go not), a code PR was closed without being merged, or there is no link, it comments once and edits that comment if the linked PRs change.

So please link the code PR(s) on the "Related code PR(s)" line of the PR description.

<a name="thanks"></a>

## Sidebar

The left navigation comes from `_data/sidebar.yml`. Each top-level section is an entry with `isSectionHeader: 1` and an `sbSecId`; its pages are the entries with the same `sbSecId`. A page's `sidebarType` front matter names the section that opens when you're on it.

`sbSecId` is an ID, not a position: to reorder sections, move their blocks in `sidebar.yml`. Pages don't need to change. A new section needs an unused `sbSecId`.

## Liquid Templating

* [jekyll - check for non empty](https://michaelcurrin.github.io/dev-cheatsheets/cheatsheets/jekyll/liquid/conditionals/non-empty.html)

## Markdown for AI Agents

Every page is also published as its raw Markdown source: replace `.html` in a page's URL with `.md`, for example
<https://docs.prebid.org/dev-docs/bidders/msft.md>. `_plugins/raw_markdown_generator.rb` copies the sources at build time.

* [/llms.txt](https://docs.prebid.org/llms.txt) indexes all of them by section, following [llmstxt.org](https://llmstxt.org). It's generated from each page's `title`, `description` and `biddercode` front matter, so keep those accurate.
* Each page's `<head>` links its Markdown with `<link rel="alternate" type="text/markdown">`, and documentation pages (not the homepage) show a "View as Markdown" link above the content.
* Liquid tags such as `{% include %}` are not expanded in the `.md` files, so put content that agents need in the page itself rather than in an include.

## Codex

To get started with Codex with Ruby 3.4.4 preinstalled on this repo, you can set up your environment like this

```bash
echo "3.4.4" > .ruby-version
export NOKOGIRI_USE_SYSTEM_LIBRARIES=1
gem install jekyll bundler
npm install boostrap
gem install github-pages --no-document --force
npm install -g markdownlint-cli
bundle install
```

Codex can then check for linting success with

```bash
markdownlint --config .markdownlint.json "**/*.md"
```

## Thanks

Many thanks to the following people who have submitted content to Prebid.org.  We really appreciate the help!
