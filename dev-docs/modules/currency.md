---
layout: page_v2
page_type: module
title: Module - Currency
description: Converts bid currency into ad server currency based on data in a supplied exchange rate file.
module_code : currency
display_name : Currency
enable_download : true
sidebarType : 1

---

# Currency Module
{:.no_toc}

* TOC
{:toc}

This module supports the conversion of multiple bidder currencies into a single currency
used by the publisher's ad server. In previous versions of Prebid, this was accomplished
by using [BidderSettings.bidCpmAdjustment]({{site.baseurl}}/dev-docs/publisher-api-reference/bidderSettings.html), but that's a static value not changed except when
the web development team makes a manual update.

Publishers may continue to use the bidCpmAdjustment approach, or may begin using this optional module, gaining automatic updates as currency exchange rates fluctuate. Here's how it works at a high level:

1. A Prebid.js package is built that contains the extra currency module code
1. Config in the page defines the currency used by the Publisher's ad server and other configuration parameters.
1. The existence of this configuration causes the Prebid platform to load a
currency conversion file while the bids are taking place. Alternately, the conversion rates can
be provided in the page.
1. At runtime, bids are converted to the ad server currency as needed.
1. Default rates can be provided in case the file cannot be loaded.
1. When `requestBids` is called, the Currency Module will delay the auction up to the supplied amount of time in `currency.auctionDelay` or as soon as the dynamic endpoint returns data, whichever is first.

## Currency Architecture

The numbered circles in this diagram are explained below.

![Currency Architecture]({{site.baseurl}}/assets/images/dev-docs/currency_architecture.png){:class="pb-lg-img"}

### 1. Line Item Creation

Ad server line items must be created so that the price bucket boundaries match
what will be provided at runtime. Before this feature, many publishers using
non-USD currencies didn't benefit from Prebid's
default granularities -- they had to set up custom price buckets. Now the 5 default
granularities can be scaled to other currencies with a `granularityMultiplier`.

For example, the default Prebid "low granularity" bucket is:

{: .table .table-bordered .table-striped }
| USD$0.50 increments, capped at USD$5 |

The following config translates the "low granularity" bucket with a conversion rate of
108 yen to 1 US dollar. It also defines the default conversion rate as being 110 yen to the dollar.

```javascript
pbjs.setConfig({
    "priceGranularity": "low",
    "currency": {
       "adServerCurrency": "JPY",
       "granularityMultiplier": 108,
       "defaultRates": { "USD": { "JPY": 110 }}
    }
});
```

This results in a granularity rule that's scaled up to make sense in Yen:

{: .table .table-bordered .table-striped }
| &yen;54 increments, capped at &yen;540 |

Notes:

* The multiplier may not make sense for markets where the currency value is close
to USD, e.g. GBP and EUR. In those scenarios, just leave the granularityMultiplier at 1.
* There's not yet an open source tool that creates line items in this way.
* The multiplier chosen (108 in this example) is a snapshot in time. The line item boundaries are static -- the number of bids in each bucket may shift as currency exchange rates fluctuate. This is normal -- changes to buckets can be done by updating the line items, though this shouldn't happen often.

{: .alert.alert-success :}
The multiplier doesn't have to be an exact exchange rate. Rather, it can be designed to
make sense for the publisher. e.g. maybe a multiplier of 100 gives nice rounded buckets with
good enough bucket distribution. If the ad server currency is close in value to USD, you may consider
leaving the granularityMultiplier at 1. Basically, the goal of the granularityMultiplier is to scale up the default Prebid
buckets where they would otherwise cap out too low for some currencies. e.g. Capping out at 5 yen makes the "low" granularity bucket pretty useless.

### 2. Prebid Configuration

The Prebid config in the page needs to match the assumptions made when defining the
ad server line items. The `setConfig` example above does two important things:

1. adServerCurrency - defining this turns on the currency feature:
    1. loads the currency conversion file
    1. converts bids as needed
    1. scales the price granularity buckets
1. granularityMultiplier - this scales Prebid's default granularity buckets by the same
factor used to create the ad server line items. It defaults to 1.

There are other options explained below, but these are the key ones needed
to understand how the currency feature works.

### 3. Bid Conversion

When the bids come back, the bidder adapter identifies which currency the bid is in. If an adapter doesn't define the bid currency, it's assumed to be USD.

<div class="alert alert-danger" role="alert">
  <p>
Note that before Prebid 1.0, adapters may not properly register the currency of their
bids. See the `bidderCurrencyDefault` config setting below for an interim solution.
  </p>
</div>

The platform will detect whether a conversion is needed from the bid currency to the ad server currency and is pretty smart about using the conversion file to do so: if a direct conversion isn't available, it will try to find a one-hop conversion. e.g. if the bid is in AUD and needs to be converted to BRL, it could convert to AUD-USD first, then USD-BRL.

Since Prebid.js 11.43, the deal amounts in a bid's [deal metadata](/dev-docs/bidder-adaptor.html#bidder-adaptor-deal-metadata) (`meta.deal.cpm` and `meta.deal.priorityAdjustedCpm`) are converted at the same rate as the bid's `cpm`, so they stay in the bid's currency.

### 4. Mapping Bids to Price Bucket

All price granularities, including custom granularities, are scaled by the value of
the granularityMultiplier, which defaults to 1.

As noted above, this is done to make Prebid's granularity buckets useful
to all currencies.

For instance, if the current conversion rate is &yen;110 to the dollar, then a bid of USD$1.55 would be converted to &yen;170.50, which gets put into the
low granularity bucket hb_pb=162.

### 5. Ad Request and Decision

Finally, the scaled and quantized bids are sent to the ad server, where they will match
the line items set up initially.

{: .alert.alert-success :}
No other part of the Prebid process has changed due to currency support: creation of AdUnits, creative display, analytics, etc.

### Full Example

Running through a full set of numbers may help understand how components
of this feature come together.

Say the line items are set up to align with the Prebid low price granularity option with
a granularityMultiplier of 108: &yen;54 increments up to &yen;540. This is the table of
all values in the low granularity setting:

{: .table .table-bordered .table-striped }
| USD | JPY | Line Item Target |
| --- | --- | --- |
| 0.00 | 0 | hb_pb=0 |
| 0.50 | 54 | hb_pb=54 |
| 1.00 | 108 | hb_pb=108 |
| 1.50 | 162 | hb_pb=162 |
| 2.00 | 216 | hb_pb=216 |
| 2.50 | 270 | hb_pb=270 |
| 3.00 | 324 | hb_pb=324 |
| 3.50 | 378 | hb_pb=378 |
| 4.00 | 432 | hb_pb=432 |
| 4.50 | 486 | hb_pb=486 |
| 5.00 | 540 | hb_pb=540 |

The bids take place and a bunch of responses come back. Some of the bids require
conversion, and they're all run through the low price granularity. The current conversion rate
from USD to JPY is 110.

{: .table .table-bordered .table-striped }
| Bidder | Bid | Bid Currency | Bid Converted to JPY | Result of price granularity |
| --- | --- | --- | --- | --- |
| A | 1.55 | USD | 170.50 | hb_pb_a=162 |
| B | 151 | JPY | 151 | hb_pb_b=108 |
| C | 0.90 | ? (USD assumed) | 99.9 | hb_pb_b=54 |

## Page integration

Adding the currency module to a page is done with a call to the setConfig API with one or
more parameters. The simplest recommended implementation would be:

```javascript
pbjs.setConfig({
    "currency": {
       "adServerCurrency": "JPY",
       "granularityMultiplier": 108,
       "defaultRates": { "USD": { "JPY": 110 }}
    }
});
```

{: .alert.alert-warning :}
Note that the `defaultRates` attribute is optional, but recommended in case there's an issue loading the currency file.

This example uses a custom `conversionRateFile` and opts into urgent scheduling. When the rate file is still loading, `currency.auctionDelay` sets how long to wait in milliseconds. If rates arrive first, the auction continues immediately.

Prebid.js 11.62.0 is the earliest possible release for `currency.auctionDelayScheduling`, pending [Prebid.js #16450](https://github.com/prebid/Prebid.js/pull/16450).

An ordinary timer can run late on a busy page, giving the file more time to load. Urgent scheduling asks the browser to prioritize the timeout, so the auction may proceed before fresh rates arrive. Browsers without `scheduler.postTask()` use an ordinary timer.

```javascript
pbjs.setConfig({
"currency": {
      // enables currency feature
      "adServerCurrency": "GBP",
      "granularityMultiplier": 1, // 0.50 increment up to 5 is fine for GBP
      // optionally override the default rate file
      "conversionRateFile": "URL_TO_RATE_FILE",
      // optionally provide a default rate in case the file can't be read
      "defaultRates": { "USD": { "GBP": 0.75 }},
      // optionally sets the auction defer time if the file has not been loaded yet
      "auctionDelay": 1000,
      "auctionDelayScheduling": "urgent"
   }
});
```

And finally, here's an example where the conversion rate is specified right in the config, so
the external file won't be loaded:

```javascript
pbjs.setConfig({
    "currency": {
       "adServerCurrency": "JPY",
       "granularityMultiplier": 108,
       "rates": { "USD": { "JPY": 110.21 }}
    }
});
```

## Building the Prebid package with Currency Support

### Step 1: Bundle the module code

Follow the basic build instructions on the Gihub repo's main README. To include the module, an additional option must be added to the the gulp build command:

```javascript
gulp build --modules=currency,exampleBidAdapter
```

This command will build the following files:

* build/dist/prebid-core.js - the base Prebid code
* build/dist/currency.js - additional code for the currency feature
* build/dist/exampleBidAdapter.js - a specified bidder adapter
* build/dist/prebid.js - a combined file with the base Prebid core code, bidder adapter code, and the currency module code.

### Step 2: Publish the package(s) to the CDN

After testing, get your javascript file(s) out to your Content Delivery Network (CDN) as normal.

Note that there are more dynamic ways of combining these components for publishers or integrators ready to build a more advanced infrastructure.

<a name="currency-config-options"></a>

## Functions

No additional functions are provided with this module. Rather, the setConfig() call takes
a currency object that may contain several parameters:

{: .table .table-bordered .table-striped }
| Param | Type | Description | Example |
| --- | --- | --- | --- |
| auctionDelay | `integer` | Optional. Maximum wait for exchange rates in milliseconds. Defaults to `0` (no wait). | `1000` |
| auctionDelayScheduling | `string` | Optional. With a positive `currency.auctionDelay`, schedule the timeout with a regular timer (`"timer"`, default in 11.x) or a timer and a high-priority task (`"urgent"`, default in 12.0). | `"timer"` |
| adServerCurrency | `string` | ISO 4217 3-letter currency code. If this value is present, the currency conversion feature is activated. | "EUR" |
| granularityMultiplier | `decimal` | How much to scale the price granularity calculations. Defaults to 1. | 108 |
| conversionRateFile | `URL` | Optional path to a file containing currency conversion data. See below for the format. Prebid.org hosts a file as described in the next section. | `https://example.com/rates.json` |
| rates | object | This optional argument allows you to specify the rates with a JSON object, subverting the need for the conversionRateFile parameter.  If this argument is specified, the conversion rate file will not be loaded. | { 'USD': { 'CNY': 6.8842, 'GBP': 0.7798, 'JPY': 110.49 } } |
| defaultRates | `object` | An optional **but highly recommended** parameter that defines a default rate that can be used if the currency file cannot be loaded. This option isn't used when the `rates` parameter is supplied. | { 'USD': { 'GPB': 0.75 }} |
| bidderCurrencyDefault | `object` | This is an optional argument to provide publishers a way to define which currency is used by a particular bidder. This option was provided as a transition until such a time that most bidder adapters define currency on bid response and is kept for legacy 0.x integrations. | { "bidderXYZ": "GBP" } |

## Currency Rate Conversion File

### Prebid.org's currency file

Prebid.org hosts a conversion file at [cdn.jsdelivr.net/gh/prebid/currency-file@1/latest.json](https://cdn.jsdelivr.net/gh/prebid/currency-file@1/latest.json). The currencies currently supported are: AUD, BGN, BRL, CAD, CHF, CNY, CZK, DKK, EUR, GBP, HKD, HRK, HUF, IDR, ILS, INR, ISK, JPY, KRW, MXN, MYR, NOK, NZD, PHP, PLN, RON, RUB, SEK, SGD, THB, TRY, USD, ZAR.

{: .alert.alert-warning :}
The currencies on this list could change if the underlying API source changes. If a desired currency isn't on this list, you will need to generate and host your own conversion file.

### Format

Publishers may host their own currency conversion file, whether because the community file doesn't support a particular currency, because more precision is needed, or because they want control over the freshness of the conversion data.

The file format expected by the Prebid platform is illustrated by the example below.

``` text
{
   "dataAsOf":"2018-03-13",
   "conversions":{
      "USD":{        // from USD to other currencies
         "AUD":1.321,
         "BRL":3.1253,
         "CAD":1.3431,
         "CHF":0.99613,
         "CNY":6.8852,
         ...
      },
      "GPB": {       // can optionally supply direct conversions
         ...       // from multiple currencies
      }
  }
}
```

## FAQ

**Does loading the currency conversion file slow down the auction?**

No, the auction is not delayed by the loading of the currency file. Since it's
a simple flat file on a global CDN and cachable for 24 hours, we expect that
the file will be loaded well before bids return.

**What happens if the file doesn't load on time or not at all or doesn't contain a necessary conversion?**

If the currency feature is turned on and the conversion file's not back by the time the system
needs to convert a bid, the `defaultRates` will be used. If there aren't any `defaultRates`, bids are queued
until the currency file has loaded.

If the Prebid timeout occurs while bids are still on the queue, they will be skipped rather than passed to the ad server.

A bid is also skipped if the file (or `defaultRates`) doesn't contain a conversion from the bid currency
to the ad server currency.

**Can I use the Google Ad Manager Secondary Currency Feature instead?**

Of course, use of Prebid currency feature is optional.

**Why isn't my currency supported in Prebid's file?**

The data in Prebid's hosted currency file comes from a free source. This source is reliable, but it doesn't contain currencies for all countries of the world.

If there's a currency conversion you need that's not included, there are several options:

1. Use the 'defaultRates` feature
1. Build and host a currency conversion file that includes the desired currencies
1. Find a reliable, free, no-strings source of conversation data that we can integrate into our hosted file, then post an issue on the github forum.
