---

layout: page_v2
title: Prebid SDK iOS with a Custom Bidding Integration
description: Integration of iOS Prebid SDK in a special scenario
sidebarType: 2

---

# Prebid SDK iOS with a Custom Bidding Integration Method
{:.no_toc}

- TOC
{:toc}

{% include mobile/intro-custom.md platform='ios' %}

## Rendering Approaches

The code implementation details depend on which rendering approach you've chosen:

- [Bidding Only](#bidding-only)
- [Prebid Rendered](#prebid-rendered)

### Bidding Only

While the default ad server for Prebid's Mobile SDK is GAM, it can be expanded to include support for 3rd party ad servers through the fetchDemand function. This function returns the Prebid Server bidder key/values (targeting keys), which can then be passed to the ad server of choice.

In this mode, the developer is responsible for the following actions:

- Call the `fetchDemand()` method with specific callback
- Retrieve targeting keys from the `BidInfo` callback parameter
- Convert targeting keys into the format for your ad server
- Pass converted keys to your ad server
- Render ad with Prebid Universal Creative or custom renderer

This approach is available for the following ad formats:

- Display Banner via `BannerAdUnit`
- Video Banner and Instream Video via `VideoAdUnit` (The class has been removed in the PrebidMobile `3.0.0`. Use the `InStreamVideoAdUnit` instead)
- Display Interstitial via `InterstitialAdUnit`
- Video Interstitial via `VideoInterstitialAdUnit` (The class has been removed in the PrebidMobile `3.0.0`. Use the `InterstitialAdUnit` with video ad format instead)
- Rewarded Video via `RewardedVideoAdUnit`
- Native Styles via `NativeRequest`
- Multiformat ad unit via `PrebidAdUnit`

The basic steps for these ad units you can find at the page for [GAM Bidding Only integration](/prebid-mobile/pbm-api/ios/ios-sdk-integration-gam-original-api.html). The diference is that you should use  the `fetchDemand` function with following signature:

``` swift
public func fetchDemand(adObject: AnyObject, request: PrebidRequest,
                      completion: @escaping (BidInfo) -> Void)
```

Examples:

``` swift
adUnit.fetchDemand(adObject: gamRequest, request: prebidRequest) { [weak self] bidInfo in
    guard let self = self else { return }

        //Publisher should provide support for converting keys into format of 3rd party ad server and loading ads
    let keywords = convertDictToAdServerKeywords(dict: bidInfo.targetingKeywords)
    AdServerLoadAds.loadAd(withAdUnitID: "46d2ebb3ccd340b38580b5d3581c6434", keywords: keywords)
}
```

#### BidInfo

The `BidInfo` provides the following properties:

- `resultCode` - the object of type `ResultCode` describing the status of the bid request.
- `targetingKeywords` - the targeting keywords of the winning bid
- `exp` - the number of seconds that may elapse between the auction and the actual impression. In this case, it indicates the approximate TTL of the bid in the Prebid Cache. Note that the actual expiration time of the bid will be less than this number due to the network and operational overhead. The Prebid SDK doesn't make any adjustments to this value.
- `nativeAdCacheId` - the local cache ID of the winning bid. Applied only to the `native` ad format.
- `events` - the map of some publically available event URLs attached to the bid. These can be used to enable Prebid Server-based analytics when the Prebid Universal Creative (PUC) is not involved in the rendering process. If the PUC is used for rendering, it will take care of hitting these events. These are the available event URLs:
  - **EVENT_WIN** - this bid was chosen by the ad server as the one to display. This is the main metric for banner and native. This returns the OpenRTB `seatbid.bid.ext.prebid.events.win` field. (requires SDK v2.1.6)
  - **EVENT_IMP** - the ad creative for this bid was actually displayed. This is often the main metric for video ads. This returns the OpenRTB `seatbid.bid.ext.prebid.events.imp` field. (requires SDK v2.1.6; before SDK v3.4.0, this key returned the `win` URL by mistake)
- `topBidFiltered` - `true` when [`filterOutUncachedBids`](/prebid-mobile/pbm-api/ios/pbm-targeting-ios.html#filtering-uncached-bids) dropped the bid Prebid Server chose as the winner and a lower-priced cached bid took its place. The result code stays `.prebidDemandFetchSuccess`. (requires SDK v3.4.0)
- `price` - `NSNumber?`, the exact net price (`seatbid.bid.price`) of the winning bid, as Prebid Server sent it. `nil` when there is no winning bid, which doesn't mean a zero price. (requires SDK v3.5.0)
- `currency` - `String?`, the bid response's `cur`, as sent. `nil` when the response omits it or there is no winning bid. The SDK doesn't substitute the OpenRTB default `USD`. (requires SDK v3.5.0)
- `creativeId` - `String?`, the winning bid's `crid`. (requires SDK v3.5.0)
- `adId` - `String?`, the winning bid's `adid`. (requires SDK v3.5.0)
- `requestId` - `String?`, the bid response `id`, a UUID the SDK generates for each bid request. It's set whenever a parsed response reaches the ad unit, even without a winning bid. It's `nil` when the request failed or timed out, the response didn't parse, or `filterOutUncachedBids` removed every bid. (requires SDK v3.5.0)

The winning bid is the bid whose targeting keywords are returned. When `topBidFiltered` is `true`, `price`, `currency`, `creativeId`, and `adId` describe the cached bid that took its place.

Code sample to extract the events:

``` swift
let win = bidInfo.events[BidInfo.EVENT_WIN]
let imp = bidInfo.events[BidInfo.EVENT_IMP]
```

### Prebid Rendered

The Rendering API integration and usage are similar to any other ad SDK. In this case, Prebid SDK sends the bid requests to the Prebid Server and renders the winning bid.

![In-App Bidding with Prebid](/assets/images/prebid-mobile/modules/rendering/Prebid-In-App-Bidding-Overview-Pure-Prebid.png)

#### HTML Banner

Integration example:

``` swift
// 1. Create an Ad View
let banner = BannerView(frame: CGRect(origin: .zero, size: adSize),
                        configID: CONFIG_ID,
                        adSize: adSize)

banner.delegate = self

// 2. Load an Ad
banner.loadAd()
```

##### Step 1: Create Ad View
{:.no_toc}

Initialize the `BannerAdView` with properties:

- `frame` - the frame rectangle for the view
- `configID` - an ID of the Stored Impression on the Prebid Server
- `size` - the size of the ad unit which will be used in the bid request.

##### Step 2: Load the Ad
{:.no_toc}

Call the method `loadAd()` which will:

- make a bid request to the Prebid Server.
- render the winning bid on display.

#### Banner Video (non-instream)

**Banner Video** is the same as HTML banner, but you also need to specify the ad formats (requires SDK v3.4.0):

``` swift
banner.adFormats = [.video]
```

To let display and video demand compete for the same banner, request both formats:

``` swift
banner.adFormats = [.banner, .video]
```

`BannerView` renders `.banner` and `.video` only. An empty set, or a set with any other format such as `.native`, is ignored with a warning, and the current value is kept. Auto-refresh waits while a video creative is playing.

Video creatives start with sound unless you set `isMuted = true`, and show no sound button unless you set `isSoundButtonVisible = true` (requires SDK v3.5.0). A server-side `ismuted` overrides `isMuted` for that ad. See [Ad Experience Controls](/prebid-mobile/modules/rendering/combined-ad-experience-controls.html#application-muted).

{: .alert.alert-warning :}
Starting from PrebidMobile `3.4.0`, the `adFormat` property is deprecated and will be removed in a future major release. Use `adFormats` instead.

#### Interstitials

Integration example:

``` swift
// 1. Create an Interstitial Ad Unit
interstitial = InterstitialRenderingAdUnit(configID: CONFIG_ID,
                                  minSizePercentage: CGSize(width: 30, height: 30))

interstitial.delegate = self

// 2. Load an Ad
interstitial.loadAd()

// .....

// 3. Show An Ad
if interstitial.isReady {
    interstitial.show(from: self)
}

```

The **default** ad formats for interstitial are **.banner** and **video**. In order to make a banner-only or video-only request, set the respective values into the `adFormats` property.

``` swift
// Make bid request for video ad
adUnit?.adFormats = [.video]

// Make bid request for both video and banner ads (default behaviour)
adUnit?.adFormats = [.video, .banner]

// Make bid request for banner ad 
adUnit?.adFormats = [.banner]

```

##### Step 1: Create an Ad Unit
{:.no_toc}

Initialize the Interstitial Ad Unit with properties:

- `configID` - an ID of Stored Impression on the Prebid Server
- `minSizePercentage` - specifies the minimum width and height percent an ad may occupy of a device’s real estate.

> **NOTE:** minSizePercentage - plays an important role in a bidding process for banner ads. If provided space is not enough demand partners won't respond with the bids.

##### Step 2: Load the Ad
{:.no_toc}

Call the method `loadAd()` which will make a bid request to Prebid server.

##### Step 3: Show the Ad when it is ready
{:.no_toc}

Wait until the ad will be loaded and present it to the user in any suitable time.

``` swift
// MARK: InterstitialRenderingAdUnitDelegate

func interstitialDidReceiveAd(_ interstitial: InterstitialRenderingAdUnit) {
    // Now the ad is ready for display
}

func interstitialDidDisplayAd(_ interstitial: InterstitialRenderingAdUnit) {
    // The ad is on screen
}
```

To know when the ad is on screen, implement `interstitialDidDisplayAd(_:)` (requires SDK v3.5.0). It's called once per `show(from:)`, after the ad is presented. `interstitialWillPresentAd(_:)` is called before the presentation, so it's also called when the presentation fails.

#### Rewarded

{% include mobile/rewarded-server-side-configuration.md %}

##### Integration example

``` swift
// 1. Create an Ad Unit
rewardedAd = RewardedAdUnit(configID: CONFIG_ID)
rewardedAd.delegate = self

// 2. Load an Ad
rewardedAd.loadAd()

/// .......

// 3. Display the Ad
if rewardedAd.isReady {
    rewardedAd.show(from: self)
}
```

###### Step 1: Create Rewarded Ad Unit
{:.no_toc}

Create the `RewardedAdUnit` object with the parameter:

- `configID` - an ID of Stored Impression on the Prebid Server

You can also customize ad unit by setting additional properties: 

- `adFormats` - the set of ad formats supported by the ad unit(the default value is `[.banner, .video]` formats);
- `bannerParameters` - the banner parameters used for configuring ad unit;
- `videoParameters` - the video parameters used for configuring ad unit.

###### Step 2: Load the Ad
{:.no_toc}

Call the `loadAd()` method which will make a bid request to Prebid server.

###### Step 3: Show the Ad when it is ready
{:.no_toc}

Wait until the ad is loaded and present it to the user at any suitable time.

``` swift
// MARK: RewardedAdUnitDelegate

func rewardedAdDidReceiveAd(_ rewardedAd: RewardedAdUnit) {
    // Now the ad is ready for display - call `show` method.
    if rewardedAd.isReady {
        rewardedAd.show(from: self)
    }
}

func rewardedAdDidDisplayAd(_ rewardedAd: RewardedAdUnit) {
    // The ad is on screen
}
```

To know when the ad is on screen, implement `rewardedAdDidDisplayAd(_:)` (requires SDK v3.5.0). It's called once per `show(from:)`, after the ad is presented. `rewardedAdWillPresentAd(_:)` is called before the presentation, so it's also called when the presentation fails.

###### Step 4: Handle the reward
{:.no_toc}

Handle the reward in the appropriate method. 

``` swift
// MARK: RewardedAdUnitDelegate

func rewardedAdUserDidEarnReward(_ rewardedAd: RewardedAdUnit, reward: PrebidReward) {
    let type = reward.type
    let count = reward.count
    let ext = reward.ext
        
    // Process the reward
}
```

## Ad Expiration

{% include mobile/rendering-ad-expiration-ios.md %}

## Additional Ad Unit Configuration

{% include mobile/rendering-adunit-config-ios.md %}

## Further Reading

- [Prebid Mobile Overview](/prebid-mobile/prebid-mobile)
- [Prebid SDK iOS Integration](/prebid-mobile/pbm-api/ios/code-integration-ios)
- [Prebid SDK iOS Global Parameters](/prebid-mobile/pbm-api/ios/pbm-targeting-ios)
