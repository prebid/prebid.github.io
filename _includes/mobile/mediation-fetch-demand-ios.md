<!-- markdownlint-disable MD041 -->
`MediationBannerAdUnit`, `MediationInterstitialAdUnit`, `MediationRewardedAdUnit`, and `MediationNativeAdUnit` provide `fetchDemandBidInfo(completion:)` (requires SDK v3.5.0). It sets up the ad object like `fetchDemand(completion:)`, but passes a [`BidInfo`](/prebid-mobile/modules/rendering/ios-sdk-integration-pb.html#bidinfo) to the completion instead of a `ResultCode`:

``` swift
mediationAdUnit.fetchDemandBidInfo { [weak self] bidInfo in
    if bidInfo.resultCode == .prebidDemandFetchSuccess, let price = bidInfo.price {
        print("Prebid bid: \(price) \(bidInfo.currency ?? "")")
    }
    // Make the ad request to the mediation SDK
}
```

For any result other than `.prebidDemandFetchSuccess`, `BidInfo` carries only `resultCode` and `requestId`, without targeting keywords, price, or events.

Starting from SDK v3.5.0, every `fetchDemand(completion:)` and `fetchDemandBidInfo(completion:)` call gets one result:

- If a fetch for the same ad unit is still in progress, the new call completes at once with `.prebidSDKMisusePreviousFetchNotCompletedYet`, and the running fetch continues.
- A `MediationBannerAdUnit` with auto-refresh calls the completion again on every refresh.
- `MediationNativeAdUnit` fetches don't auto-refresh.

`MediationBannerAdUnit.stopRefresh()` cancels the pending refresh. A fetch in progress still calls its completion but doesn't schedule another refresh. The next `fetchDemand(completion:)` or `fetchDemandBidInfo(completion:)` turns auto-refresh back on. To turn it back on without fetching, call `resumeRefresh()` (requires SDK v3.5.0).
