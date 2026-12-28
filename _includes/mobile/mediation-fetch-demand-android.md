<!-- markdownlint-disable MD041 -->
`MediationBannerAdUnit`, `MediationInterstitialAdUnit`, `MediationRewardedVideoAdUnit`, and `MediationNativeAdUnit` provide `fetchDemandBidInfo(listener)` (requires SDK v3.5.0). It sets up the ad object like `fetchDemand()`, but passes a [`BidInfo`](/prebid-mobile/modules/rendering/android-sdk-integration-pb.html#bidinfo) to the listener instead of a result:

```kotlin
adUnit?.fetchDemandBidInfo { bidInfo ->
    if (bidInfo.resultCode == ResultCode.SUCCESS) {
        Log.d(TAG, "Prebid bid: ${bidInfo.price} ${bidInfo.currency}")
    }
    // Make the ad request to the mediation SDK
}
```

- The result code is a `ResultCode`, not the `FetchDemandResult` that `fetchDemand()` reports, for example `PREBID_SERVER_ERROR` instead of `SERVER_ERROR`.
- On a request or validation error, `BidInfo` carries only the result code. It never reports the bid of an earlier request.
- A `MediationBannerAdUnit` with auto-refresh calls the listener again on every refresh.
