---
layout: page_v2
title: Global Parameters - iOS
description: Prebid Mobile API global parameters for iOS
top_nav_section: prebid-mobile
nav_section: prebid-mobile
sidebarType: 2
---

# Prebid SDK Global Parameters - iOS
{:.no_toc}

- TOC
{:toc}

## How to Read this Guide

This page documents various global parameters you can set on the Prebid SDK for iOS. It describes the properties and methods of the Prebid SDK that allow you to supply important parameters to the header bidding auction.

Specifically, app developers should consider each of these general sections:

- Prebid SDK class parameters: these cover behavior of the SDK. Some values are required like a Prebid Server.
- Privacy / Consent Management parameters: we recommend developing a clear plan for user privacy with your legal counsel.
- First Party Data: data about the app or user that helps bidders choose an appropriate ad.

{: .alert.alert-info :}
Note that the SDK's Targeting class uses the term "Targeting" loosely. It's mostly about
passing data to bidders that would help improve auction results. But there are also fields and methods
in the Targeting class that convey privacy data, Open Measurement info, and other data used beyond actual
bid targeting.

## Prebid Class Global Properties and Methods

The `Prebid` class is a singleton that enables you to apply certain global settings.

### Prebid Class Global Properties

All of these properties of the Prebid class can be set on the `shared` object like this:

```swift
Prebid.shared.prebidServerAccountId="12345"
Prebid.shared.customStatusEndpoint="https://pbs.example.com/v2/status"
```

{: .table .table-bordered .table-striped }
| Parameter | Scope | Type | Purpose | Description | Example |
| --- | --- | --- | --- | --- | --- |
| prebidServerAccountId | either | string | init | Your Prebid Server team will tell you whether this is required or not and if so, the value. | "abc123" |
| prebidServerHost | optional | enum | init | Starting from PrebidMobile `3.0.0` the property is removed<wbr>This can take the values "Appnexus", "Rubicon", or "Custom". If "Custom", you need to use the setCustomPrebidServerUrl() method to set a URL. This is where the Prebid SDK will send the auction information. Your Prebid Server team will tell you which value to use. The default is "Custom". | "Custom" |
| customStatusEndpoint | optional | string | init | Use this URL to check the status of Prebid Server. The default status endpoint is the PBS URL appended with '/status'. | `https://prebidserver`<wbr>`.example`<wbr>`.com/custom`<wbr>`/status` |
| auctionSettingsId | optional | string | init | For the SDK to separate account from "auction settings", allowing each app to have different global parameters defined on the server side. If specified, the auctionSettingsId is used to set `ext.prebid.storedrequest.id`, otherwise prebidServerAccountId is populated by default. | "abc321" |
| shareGeoLocation | optional | boolean | ORTB | If this flag is true AND the app collects the user’s geographical location data, Prebid Mobile will send the user’s lat/long geographical location data to the Prebid Server. The default is false. | `true` |
| locationUpdatesEnabled | optional | boolean | ORTB | If true, the SDK will periodically try to listen for location updates. Starting from PrebidMobile `3.5.0`, `false` also stops the SDK from reading the cached system location at startup. Default is `true`. | `false` |
| readsCachedLocationOnStart | optional | boolean | SDK control | (requires SDK v3.5.0) If true, the SDK reads the location the system has already cached once when it starts location updates, so a bid request made before the first location update can carry `device.geo`. When the system holds no location, this read can block the main thread for seconds. Set it to `false` before `Prebid.initializeSDK` and before setting `locationUpdatesEnabled`, which also starts location updates, to skip the read. Default is `true`. | `false` |
| logLevel | optional | enum | SDK control | This property controls the level of logging output to the console. The value can be .error, .info, .debug, .verbose, .warn, .severe, and .info. The default is `.debug`. | `.error` |
| debugLogFileEnabled | optional | boolean | SDK control | If set to true, the output of PrebidMobile's internal logger is written to a text file. Starting from PrebidMobile `3.4.0`, the file is also written in Release builds and when the SDK is integrated as a prebuilt XCFramework. Default is `false`. | `true` |
| timeoutMillis | optional | integer | init | (SDK v1.2+) The Prebid SDK timeout. When this number of milliseconds passes, the Prebid SDK returns control to the ad server SDK to fetch an ad without Prebid bids. The network timeout restarts whenever data arrives, so starting from PrebidMobile `3.5.0` the SDK also reports a bid request as timed out if it hasn't finished after twice this timeout plus one second (5 seconds with the default 2000 ms). This applies to the Original, Rendering, and Mediation APIs. Default is `2000`. | 1000 |
| creativeFactoryTimeout | optional | integer | SDK control | Controls how long a banner creative has to load before it is considered a failure. This value is in seconds. The default is 6 seconds. | 10 |
| creativeFactory<wbr>TimeoutPreRenderContent | optional | integer | SDK control | Controls how much time video and interstitial creatives have to load before it is considered a failure. This value is in seconds. The default is 30 seconds. | 60 |
| storedAuctionResponse | optional | string | ORTB | For testing and debugging. Get this value from your Prebid Server team. It signals Prebid Server to respond with a static response from the Prebid Server Database. See [more information on stored auction responses](/prebid-server/endpoints/openrtb2/pbs-endpoint-auction.html#stored-responses). | "abc123-sar-test-320x50" |
| pbsDebug | optional | boolean | ORTB | Adds the debug flag (`test`:1) on the outbound http call to the Prebid Server. The `test` flag signals to the Prebid Server to emit the full resolved request and the full Bid Request and Bid Response to and from each bidder. | true |
| shouldAssign<wbr>NativeAssetID | optional | boolean | ORTB | Whether to automatically assign an assetID for a Native ad. Default is `false`. | true |
| useCacheForReporting<wbr>WithRenderingAPI | optional | boolean | ORTB | Indicates whether PBS should cache the bid on the server side. If the value is `true` the Prebid SDK will make the cache request to retrieve the cached asset. Default is `false`. | true |
| filterOutUncachedBids | optional | boolean | SDK control | (requires SDK v3.4.0) Applies to the Original API only. If `true`, the SDK drops bids that have no successful Prebid Cache entry (`bid.ext.prebid.cache`) before passing targeting to the ad server. See [Filtering uncached bids](#filtering-uncached-bids). Replaces `requireServerSideBidCache`, which shipped in SDK 3.3.2 to 3.3.4. Default is `false`. | `true` |
| useExternal<wbr>ClickthroughBrowser | optional | boolean | SDK control | Starting from PrebidMobile `3.0.0` the property is removed<wbr>Controls whether to use PrebidMobile's in-app browser or the Safari App for displaying ad clickthrough content. Default is false. | true |
| impClickbrowserType | optional | enum | ORTB | Starting from PrebidMobile `3.0.0` the property is removed<wbr>Indicates the type of browser opened upon clicking the creative in an app. This corresponds to the OpenRTB imp.clickbrowser field. Values are "embedded" and "native". Default is "native". | "native". |
| includeWinners | optional | boolean | ORTB | If `true`, Prebid sdk will add `includewinners` flag inside the targeting object described in [PBS Documentation](/prebid-server/endpoints/openrtb2/pbs-endpoint-auction.html#targeting) . Default is `false`. | `true` |
| includeBidderKeys | optional | boolean | ORTB | If `true`, Prebid sdk will add `includebidderkeys` flag inside the targeting object described in [PBS Documentation](/prebid-server/endpoints/openrtb2/pbs-endpoint-auction.html#targeting) . Default is `false`. | `true` |
| eidsPlacement | optional | enum | ORTB | (requires SDK v3.4.0) Where the SDK places Extended IDs in the bid request: `.openRTB26` (`user.eids`), `.openRTB25` (`user.ext.eids`), or `.compatible` (both). See [EID placement](#eid-placement). Default is `.compatible`. | `.openRTB26` |
| eventDelegate | optional | PrebidEventDelegate | init | Sets an event delegate to handle all auction requests and responses. It allows to collect some statistical data. Note that the SDK stores this callback as a weak reference so you need to store a reference to it. | `class PrebidEventDelegateTestsMockDelegate: PrebidEventDelegate { func prebidBidRequestDidFinish(requestData: Data?, responseData: Data?) { ... } }` |
| shouldDisableStatusCheck | optional | boolean | init | If `true`, the SDK will not check the PBS status during initialization. This will save initialization time if the PBS endpoint is always live and handled client side. Default is `false`. | `true` |

### Prebid Class Global Methods

#### setCustomPrebidServerUrl()

{: .alert.alert-warning :}
Starting from PrebidMobile `3.0.0` the method is removed. Use `Prebid.initializeSDK` instead.

Defines which Prebid Server to connect to. See the initialization page for [iOS](/prebid-mobile/pbm-api/ios/code-integration-ios.html).

#### addStoredBidResponse()

Stored Bid Responses are for testing and debugging similar to Stored Auction Responses (see the Global Properties above). They signal Prebid Server to respond with a static pre-defined response, except Stored Bid Responses actually exercise the bidder adapter. For more information on how stored bid responses work, refer to the [Prebid Server endpoint doc](/prebid-server/endpoints/openrtb2/pbs-endpoint-auction.html#stored-responses). Your Prebid Server team will help you determine how best to setup test and debug.

Signature:

```swift
func addStoredBidResponse(bidder: String, responseId: String)
```

Parameters:

{: .table .table-bordered .table-striped }
| Parameter | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| bidder | required | string | Bidder name as defined by Prebid Server | "bidderA" |
| responseId | required | string | ID used in the Prebid Server Database. Get this value from your Prebid Server team. | "abc123-sbr-test-300x250" |

#### clearStoredBidResponses()

This method clears any stored bid responses. It doesn’t take any parameters.

Signature:

```swift
func clearStoredBidResponses()
```

Parameters: none.

#### addCustomHeader()

This method enables you to customize the HTTP call to Prebid Server.

Signature:

```swift
func addCustomHeader(name: String, value: String)
```

Parameters:

{: .table .table-bordered .table-striped }
| Parameter | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| name | required | string | Name of the custom header | "X-mycustomheader" |
| value | required | string | Value for the custom header | "customvalue" |

#### clearCustomHeaders()

Allows you to clear any custom headers you have previously set.

Signature:

```swift
func clearCustomHeaders()
```

Parameters: none

### Filtering uncached bids

(requires SDK v3.4.0)

With the Original API, the ad server renders a Prebid bid through the Prebid Universal Creative, which loads the creative from Prebid Cache. A bid without a successful cache entry wins in the ad server but can't render. Set `filterOutUncachedBids` to drop these bids before their targeting reaches the ad server:

```swift
Prebid.shared.filterOutUncachedBids = true

prebidAdUnit.fetchDemand(adObject: gamRequest, request: prebidRequest) { bidInfo in
    switch bidInfo.resultCode {
    case .prebidDemandFetchSuccess:
        if bidInfo.topBidFiltered {
            // The top bid had no cache entry, and a lower-priced cached bid was used instead
        }
    case .prebidDemandNoCachedBids:
        // None of the returned bids had a cache entry, so no Prebid targeting was added
        break
    default:
        break
    }

    gamBanner.load(gamRequest)
}
```

- If the bid Prebid Server chose as the winner is dropped, the highest-priced cached bid takes its place, the result code stays `.prebidDemandFetchSuccess`, and `BidInfo.topBidFiltered` is `true`.
- The promoted bid carries only the targeting keys Prebid Server returned for it, usually bidder-specific keys such as `hb_pb_bidderA`. Line items that target only `hb_pb` don't match it.
- If every bid is dropped, the result code is `.prebidDemandNoCachedBids`.

The setting doesn't apply to the Rendering API, which renders the creative from the bid markup and never loads it from Prebid Cache.

---

## SDK Console Logging

The `Log` class is designed to handle logging functionality for the SDK. It allows for categorized logging based on severity levels (e.g., error, warning, debug) and offers options for both console and file-based logging. It also provides the ability to set third-party logger.

### `Log` Class Properties

| Property    | Type       | Description                                                                                                                                                                                |
|-------------|------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `logLevel`  | `LogLevel` | The current logging level. Only messages at this level or higher will be logged. Default: `.debug`                                                                                         |
| `logToFile` | `Bool`     | Indicates whether logs should also be saved to a file. Starting from PrebidMobile `3.4.0`, the file is also written in Release builds and with the prebuilt XCFrameworks. Default: `false` |

### `Log` Class Methods

#### `setCustomLogger(_:)`
Sets a custom logger to handle log messages.

- **Parameters**: 
  - `logger`: A custom object conforming to the `PrebidLogger` protocol.

#### `serialWriteToLog(_:)`
Writes a log message asynchronously to the log file.

- **Parameters**: 
  - `message`: The log message to be written to the file.

#### `getLogFileAsString()`
Reads the contents of the log file as a single string.

- **Returns**: The contents of the log file, or `nil` if an error occurs.

#### `clearLogFile()`
Clears the contents of the log file.

### `PrebidLogger` Protocol

The `PrebidLogger` protocol defines the required methods for logging messages at various levels, such as error, info, debug, etc. This protocol allows for custom logging implementations.

#### Methods

- **`error(_:)`**
  Logs an error message.
  - **Parameters**: 
    - `object`: The object or message to log.
    - `filename`: The name of the file where the log was generated.
    - `line`: The line number where the log was generated.
    - `function`: The function name where the log was generated.

- **`info(_:)`**
  Logs an informational message.
  - **Parameters**: Same as `error(_:)`.

- **`debug(_:)`**
  Logs a debug message.
  - **Parameters**: Same as `error(_:)`.

- **`verbose(_:)`**
  Logs a verbose message for detailed or low-level information.
  - **Parameters**: Same as `error(_:)`.

- **`warn(_:)`**
  Logs a warning message.
  - **Parameters**: Same as `error(_:)`.

- **`severe(_:)`**
  Logs a severe error message, indicating a critical issue.
  - **Parameters**: Same as `error(_:)`.

- **`whereAmI(_:)`**
  Logs the current location in the code, useful for debugging.
  - **Parameters**: Same as `error(_:)`.

## Consent Management Parameters

This section describes how app developers can provide info on user consent to the Prebid SDK and how SDK behaves under different kinds of restrictions.

### iOS App Tracking Transparency

You should follow Apple's Guidelines on implementing [App Tracking Transparency](https://developer.apple.com/documentation/apptrackingtransparency). The Prebid SDK automatically sends ATT signals, so no Prebid-specific work is required.

### GDPR / TCF-EU

Prebid Mobile supports [IAB TCF](https://iabeurope.eu/transparency-consent-framework/). For a general overview of Prebid Mobile support for GDPR, see the [Prebid Mobile Guide to Privacy Regulation](/prebid-mobile/prebid-mobile-privacy-regulation.html).

There are two ways to provide information on user consent to the Prebid SDK:

- Explicitly via Prebid SDK API: publishers can provide TCF data via Prebid SDK’s 'Targeting' class.
- Implicitly set through the Consent Management Platform (CMP): Prebid SDK reads the TCF data stored in `UserDefaults`. This is the preferred approach.

{: .alert.alert-warning :}
The Prebid SDK prioritizes values set explicitly through the API over those stored by the CMP.  If the publisher provides TCF data both ways, the values set through the API will be sent to the PBS, and values stored by the CMP will be ignored.

#### Setting TCF-EU Values with the API

Prebid SDK provides three properties to set TCF consent values explicitly, though this method is not preferred. Ideally, the Consent Management Platform will set these values – see the next section.

If you need to set the values directly, here's how to indicate that the user is subject to GDPR:

Swift:

```swift
Targeting.shared.subjectToGDPR = false
Targeting.shared.setSubjectToGDPR(false)
```

To provide the consent string:

Swift:

```swift
Targeting.shared.gdprConsentString = "BOMyQRvOMyQRvABABBAAABAAAAAAEA"
```

To set the purpose consent:

Swift:

```swift
Targeting.shared.purposeConsents = "100000000000000000000000"
```

Related functions: getSubjectToGDPR(), getDeviceAccessConsent(), getDeviceAccessConsentObjc, getPurposeConsent(), isAllowedAccessDeviceData().

#### Getting Consent Values from the CMP

Prebid SDK reads the values for the following keys from the `UserDefaults` object:

- **IABTCF_gdprApplies** - indicates whether the user is subject to GDPR. Starting from PrebidMobile `3.4.0`, only the TCF values `0` and `1` are accepted. Any other stored value is ignored with a warning, and the SDK behaves as if the key were not set.
- **IABTCF_TCString** - full encoded TC string
- **IABTCF_PurposeConsents** - indicates the consent status for the purpose.

For more detailed information, read the [In-App Details section](https://github.com/InteractiveAdvertisingBureau/GDPR-Transparency-and-Consent-Framework/blob/master/TCFv2/IAB%20Tech%20Lab%20-%20CMP%20API%20v2.md#in-app-details) of the TCF.

{: .alert.alert-warning :}
Publishers shouldn’t explicitly assign values for these keys unless they have a custom-developed Consent Management Platform (CMP). If the publisher wants to provide this data to the Prebid SDK, they should use the explicit APIs described above.

Here's how Prebid SDK processes CMP values:

- It reads CMP values during the initialization and on each bid request, so the latest value is always used.
- It doesn’t verify or validate CMP values in any way

#### Trusting the GDPR Applicability Signal

By default, the SDK does not read device data, such as the advertising identifier, when TCF Purpose 1 consent is refused, even if the GDPR applicability signal says that GDPR does not apply. Some CMPs write the `IABTCF_` keys in every region, with `IABTCF_gdprApplies = 0` and an all-zero `IABTCF_PurposeConsents` outside the EEA, so the SDK withholds device data for users who are not subject to GDPR.

To make the SDK apply TCF Purpose 1 only where GDPR applies, set `trustGDPRApplies`:

```swift
Targeting.shared.trustGDPRApplies = true
```

The GDPR applicability signal is the value set with `subjectToGDPR`, or otherwise `IABTCF_gdprApplies` written by the CMP.

- When the flag is `true` and the signal says GDPR does not apply, the SDK reads device data whatever the purpose consent values are.
- Nothing changes when GDPR applies or when its applicability is unknown.
- Consent strings are still sent to Prebid Server unchanged.

The default is `false`. See the [device information table](/prebid-mobile/prebid-mobile-privacy-regulation.html#sending-device-information) for the complete behavior.

### CCPA / US Privacy

The California Consumer Protection Act prompted the IAB to implement the "US Privacy" protocol.

Prebid SDK reads and sends USP/CCPA signals according to the [US Privacy User Signal Mechanism](https://github.com/InteractiveAdvertisingBureau/USPrivacy/blob/master/CCPA/USP%20API.md) and [OpenRTB extension](https://github.com/InteractiveAdvertisingBureau/USPrivacy/blob/7f4f1b2931cca03bd4d91373bbf440071823f257/CCPA/OpenRTB%20Extension%20for%20USPrivacy.md).

Prebid SDK reads the value for the `IABUSPrivacy_String` key from the `UserDefaults` and sends it in the `regs.ext.us_privacy` object of the OpenRTB request.

### COPPA

The Children's Online Privacy Protection Act of the United States is a way for content producers to declare that their content is aimed at children, which invokes additional privacy protections.

Prebid SDK follows the OpenRTB 2.6 spec and provides an API to indicate whether the current content falls under COPPA regulation. Publishers can set the respective flag using the targeting API:

Swift:

```swift
Targeting.shared.subjectToCOPPA = true
```

Prebid SDK passes this flag in the `regs.coppa` object of the bid requests.

If you're app developer setting this COPPA flag, we recommend you also:

- set the `shareGeoLocation` property to false
- avoid passing any sensitive first party data

### Global Privacy Platform (GPP)

A Consent Management Platform (CMP) utilizing [IAB's Global Privacy Protocol](https://iabtechlab.com/gpp/) is a comprehensive way for apps to manage user consent across multiple regulatory environments.

Since version 2.0.6, Prebid SDK reads and sends GPP signals:

- The GPP string is read from IABGPP_HDR_GppString in `UserDefaults`. It is sent to Prebid Server on `regs.gpp`.
- The GPP Section ID is likewise read from IABGPP_GppSID. It is sent to Prebid Server on `regs.gpp_sid`.

---

## Open Measurement SDK (OMSDK) API

{: .alert.alert-info :}
Defining OMSDK values is only relevant for the 'Bidding-Only' Prebid integration with GAM. In this case the creative is rendered by GMA SDK and publishers should provide OMID description in the bid request. If you use Prebid SDK as a rendering engine you shouldn’t use these properties -- it sends them automatically according to the current OMID setup.

OMSDK is designed to facilitate 3rd party viewability and verification measurement for ads served in mobile app environments. Prebid SDK will provide the signaling component to Bid Adapters by way of Prebid Server, indicating that the impression is eligible for OMSDK support. Prebid SDK does not currently integrate with OMSDK itself, instead it will rely on a publisher ad server to render viewability and verification measurement code.

There are three components to signaling support for OMSDK:

- Partner Name
- Partner Version
- Banner API code

### Partner Name
{:.no_toc}

The [IAB OMSDK compliant partner name](https://complianceomsdkapi.iabtechlab.com/compliance/latest) responsible for integrating with the OMSDK spec.

```swift
Targeting.shared.omidPartnerName = "Google"
```

### Partner Version
{:.no_toc}

The OMSDK version number for the integration partner.

```swift
Targeting.shared.omidPartnerVersion = "1.0"
```

### Banner API Code

The following code lets bidders know that Open Measurement is being used for this adunit:

```swift
let parameters = BannerParameters()
parameters.api = [Signals.Api.OMID_1]
```

This translates in OpenRTB to `imp[].banner.api=7`.

---

## First Party Data

First Party Data (FPD) is information about the app or user known by the developer that may be of interest to advertisers.

- User FPD includes details about a specific user like "frequent user" or "job title". This data if often subject to regulatory control, so needs to be specified as user-specific data. Note that some attributes like health status are limited in some regions. App developers are strongly advised to speak with their legal counsel before passing User FPD.
- Inventory or Contextual FPD includes details about the particular part of the app where the ad will displayed like "sports/basketball" or "editor 5-star rating".

### User FPD

Prebid SDK provides a number of properties in the [Targeting class](/prebid-mobile/pbm-api/ios/pbm-targeting-ios.html#targeting-class-properties-and-methods) for setting user-oriented First Party Data.

```swift
func setLatitude(latitude: Double, longitude: Double)

func addUserKeyword(_ newElement: String)

func addUserKeywords(_ newElements: Set<String>)

func removeUserKeyword(_ element: String)

func clearUserKeywords()

func getUserKeywords()
```

Example:

```swift
Targeting.shared.addUserKeyword(key: "globalUserKeyword")
```

{: .alert.alert-info :}
Note: The 'UserKeywords' functions put data into user.keywords.

### Inventory FPD

Prebid SDK provides a number of methods and properties in the [Targeting class](/prebid-mobile/pbm-api/ios/pbm-targeting-ios.html#targeting-class-properties-and-methods) for setting content-oriented First Party Data.

```swift
func addAppExtData(key: String, value: String)

func updateAppExtData(key: String, value: Set<String>)

func removeAppExtData(for key: String)

func clearAppExtData()

func getAppExtData()

func addAppKeyword(_ newElement: String)

func addAppKeywords(_ newElements: Set<String>)

func removeAppKeyword(_ element: String)

func clearAppKeywords()

func getAppKeywords()
```

Example:

```swift
Targeting.shared.addAppExtData((key: "globalContextDataKey1", value: "globalContextDataValue1")
```

### Controlling Bidder Access to FPD

Prebid Server will let you control which bidders are allowed access to First Party Data. Prebid SDK collects this an Access Control List with the following methods:

```swift
func addBidderToAccessControlList(_ bidderName: String)

func removeBidderFromAccessControlList(_ bidderName: String)

func clearAccessControlList()
```

Example:

```swift
Targeting.shared.addBidderToAccessControlList("bidderA")
```

---

## User Identity

Mobile apps traditionally rely on IDFA-type device IDs for advertising, but there are other User ID systems available to app developers and more will be made available in the future. Prebid SDK supports two ways to maintain User ID details:

- A global property - in this approach, the app developer sets the IDs while initializing the Prebid SDK. This data persists only for the user session.
- Local storage - the developer can choose to store the IDs persistently in local storage and Prebid SDK will utilize them on each bid request.

Any identity vendor's details in local storage will be sent to Prebid Server unadulterated. If user IDs are set both in the property and entered into local storage, the property data will prevail.

{: .alert.alert-info :}
Note that the phrase "EID" stands for "Extended IDs" in [OpenRTB 2.6](https://github.com/InteractiveAdvertisingBureau/openrtb2.x/blob/main/2.6.md), but for historic reasons, Prebid SDK methods use the word "external" rather than "extended". Please consider the phrase "external ID" a synonym for "extended ID".

{% capture warning_note %}  
Note that starting from `2.4.0`, the Prebid SDK no longer saves EIDs to permanent storage. As a result, all EIDs will be cleared after the application restarts.

{% endcapture %}
{% include /alerts/alert_warning.html content=warning_note %}

### Storing IDs 

Prebid SDK adds the EIDs set on `Targeting` to every bid request. Setting each ID once per user session is sufficient unless its value changes.

Starting from PrebidMobile `3.5.0`, the IDs are set one source at a time:

{: .table .table-bordered .table-striped }
| Method | Description |
| --- | --- |
| `addExternalUserId(_:)` | Adds the ID, or replaces the ID with the same source. IDs from other sources stay in place, so independent integrations can each manage their own ID. |
| `removeExternalUserId(_:)` | Removes the ID with the given source. IDs from [extended ID providers](#extended-id-providers) are not affected. |
| `clearExternalUserIds()` | Removes all the IDs set on `Targeting`. IDs from extended ID providers are not affected. |
| `getExtendedIds()` | Returns the IDs the SDK adds to bid requests, in the [order they are sent](#eid-order-and-checks). EIDs added through the [global OpenRTB config](#arbitrary-openrtb) are sent too, but aren't in this list. |

**Examples**

```swift
let uniqueId1 = UserUniqueID(uniqueId: "111111111111", aType: 20, ext: ["rtiPartner": "TDID"])
let uniqueId2 = UserUniqueID(uniqueId: "_fl7bV96WjZsbiUyQnJlQ3g4ckh5a1N", aType: 777)
let fullUserId = ExternalUserId(source: "adserver.org", uids: [uniqueId1, uniqueId2])

Targeting.shared.addExternalUserId(fullUserId)

// When the ID is no longer valid
Targeting.shared.removeExternalUserId("adserver.org")
```

`setExternalUserIds(_:)` and `getExternalUserIds()` are deprecated and will be removed in PrebidMobile 4.0:

- `setExternalUserIds(_:)` replaces the whole list, so it can overwrite IDs set by other integrations. Use `addExternalUserId(_:)`, `removeExternalUserId(_:)` or `clearExternalUserIds()` instead.
- `getExternalUserIds()` returns only the IDs set on `Targeting`. Use `getExtendedIds()` instead.

```swift
// Deprecated, will be removed in PrebidMobile 4.0
Targeting.shared.setExternalUserIds([fullUserId])
```

Starting from PrebidMobile `3.4.0`, `ExternalUserId` also supports the OpenRTB 2.6 provenance fields:

{: .table .table-bordered .table-striped }
| Property | Type | Description |
| --- | --- | --- |
| inserter | String | Canonical domain of the entity that added the ID to the request. Maps to `user.eids[].inserter`. |
| matcher | String | Technology that provided the match method in `mm`. Maps to `user.eids[].matcher`. |
| mm | NSNumber | Match method used by the matcher, from the AdCOM 1.0 "ID Match Methods" list. Maps to `user.eids[].mm`. |

```swift
let fullUserId = ExternalUserId(source: "adserver.org", uids: [uniqueId1, uniqueId2])
fullUserId.inserter = "example.com"
fullUserId.matcher = "example.com"
fullUserId.mm = 3
```

### Extended ID providers

(requires SDK v3.5.0)

An identity vendor's SDK, or your own code, can supply EIDs through an extended ID provider instead of setting them on `Targeting`. The SDK asks every registered provider for its IDs on each bid request, so the request carries the provider's current IDs, for example after it refreshes a token or the user's consent changes. Identity vendors may ship ready-made providers.

Implement the `ExtendedIdProvider` protocol:

```swift
final class SampleIdProvider: NSObject, ExtendedIdProvider {

    let providerInfo = ExtendedIdProviderInfo(name: "sample-id-provider.example", version: "1.0.0")

    func getExtendedIds() -> [ExtendedId] {
        // Return the IDs you already have, without network calls or other blocking work
        guard let id = currentId() else {
            return []
        }

        return [ExternalUserId(source: "sample-id-provider.example", uids: [UserUniqueID(uniqueId: id, aType: 1)])]
    }
}
```

Then register it once, after initializing the SDK:

```swift
Prebid.register(sampleIdProvider, as: .extendedIds)
```

In Objective-C:

```objc
[Prebid registerPlugin:sampleIdProvider as:PluginCapability.extendedIds];
```

`Prebid.unregister(_:as:)` stops sending the provider's IDs, and `Prebid.contains(_:as:)` returns whether the provider is registered. Renderers are registered with the same functions, see [Plugin Renderer](/prebid-mobile/pbm-api/ios/pbm-plugin-renderer.html).

{: .table .table-bordered .table-striped }
| Member | Description |
| --- | --- |
| `providerInfo` | The provider's name and version. A second provider with the same name and version is ignored. Must not change for the lifetime of the provider. |
| `getExtendedIds()` | Returns the provider's current EIDs. Called on every bid request, on any thread, possibly concurrently, so it must return immediately. |
| `onRegister()` | Optional. Called once inside `Prebid.register(_:as:)`. The provider's IDs are used only after it returns. |
| `onUnregister()` | Optional. Called inside `Prebid.unregister(_:as:)`. Bid requests that are already being built may still call `getExtendedIds()` during or after it, so keep it safe to call. |

To return an EID that you already have as an OpenRTB dictionary, wrap it with `RawExtendedId(json:)`. It returns `nil` if the dictionary has no non-empty `"source"` string, or can't be encoded as JSON.

### EID order and checks

(requires SDK v3.5.0)

The SDK adds the EIDs to the bid request in this order:

1. The IDs set on `Targeting`.
2. The Shared ID, if `sendSharedId` is `true`.
3. The IDs of each extended ID provider, in the order the providers were registered.

It skips an ID, and logs a warning that names its source and where it came from, if:

- its source is empty,
- its JSON is empty,
- the `"source"` in its JSON is missing or differs from its source,
- its JSON can't be encoded,
- it comes from a provider, and an ID with the same source is already in the list: from `Targeting`, the Shared ID, or a provider registered earlier.

The IDs set on `Targeting` and the Shared ID are never skipped as duplicates. Warnings about a provider's IDs are usually logged once per registration of the provider, not on every bid request.

### EID placement

(requires SDK v3.4.0)

OpenRTB 2.6 moved EIDs from `user.ext.eids` to `user.eids`. Prebid Server reads `user.eids` and ignores `user.ext.eids` whenever `user.eids` is present. The `Prebid.shared.eidsPlacement` property controls where the SDK sends them:

{: .table .table-bordered .table-striped }
| Value | EIDs are sent in |
| --- | --- |
| `.compatible` (default) | Both `user.eids` and `user.ext.eids` |
| `.openRTB26` | `user.eids` only |
| `.openRTB25` | `user.ext.eids` only |

```swift
Prebid.shared.eidsPlacement = .openRTB26
```

The placement applies to all EIDs in the request: those set on `Targeting`, the Shared ID, the IDs of [extended ID providers](#extended-id-providers), and any EIDs added to `user.eids` or `user.ext.eids` through the [global OpenRTB config](#arbitrary-openrtb). The SDK combines both locations into one list, where entries already in `user.eids` aren't added twice, and writes that list to each location the placement enables.

### Shared ID

The Shared ID is a randomly generated first-party identifier managed by Prebid. It remains the same throughout the current app session unless reset. If local storage access is permitted, the same ID may persist across multiple app sessions indefinitely. However, Shared ID values do not remain consistent across different apps on the same device.

The SDK will include it in the EIDs of the bid request (see [EID placement](#eid-placement)) if the publisher explicitly permits it:

```swift
Targeting.shared.sendSharedId = true
```

To remove the existing Shared ID value from local storage, the SDK offers the following method: 

```swift
Targeting.shared.resetSharedId()
```

Once cleared, the next time `Targeting.shared.sharedId` is accessed, a new, randomly generated Shared ID value will be created and returned.

### IDs that Require Additional SDKs

Certain identity vendors require an external dependency to generate user identity and then to pass it via Prebid SDK. Please note that these are references to a 3rd party code and Prebid has not inspected it. Links to the documentations of those references will be listed in this section.

#### Unified ID 2.0 (UID2)

UID2 provides a [native library](https://unifiedid.com/docs/guides/integration-mobile-client-side#optional-uid2-prebid-mobile-sdk-integration) for automatically updating latest UID2
token stored inside [UID2 SDK for iOS](https://unifiedid.com/docs/sdks/sdk-ref-ios) into Prebid's external user's ID list.

Note:

- [Github repo](https://github.com/IABTechLab/uid2-ios-sdk)
- [UID2 iOS Integration Documentation](https://unifiedid.com/docs/guides/integration-mobile-overview)
- [UID2+Prebid Integration Instruction](https://unifiedid.com/docs/guides/integration-mobile-client-side#optional-uid2-prebid-mobile-sdk-integration)

## Targeting Class Properties and Methods

There are several other fields app developers may want to set to give bidders additional information about the auction.

### Targeting Class Properties

Note that several of the properties noted here are also mentioned above for other use cases, e.g. `subjectToCOPPA`. All properties of the 'Targeting' class are listed here.

{: .table .table-bordered .table-striped }
| Parameter | Scope | Type | Platform | Description | Example |
| --- | --- | --- | --- | --- | --- |
| storeURL | recommended | string | both | App store URL for an installed app; for Inventory Quality Guidelines 2.1 compliance. Translates to OpenRTB app.storeurl | `https://apps.apple.com/app/id111111111` |
| contentUrl | deprecated | string | both | Deprecated, will be removed in PrebidMobile 4.0. The SDK does not send this value in the bid request. Set `app.content.url` with [`setGlobalORTBConfig()`](/prebid-mobile/pbm-api/ios/pbm-targeting-ios#arbitrary-openrtb) instead. | |
| publisherName | recommended | string | both | OpenRTB app.publisher.name | "Example, Co." |
| itunesID | recommended | string | both | Translates to OpenRTB app.bundle | "11111111" |
| coppa | optional | integer | objC | Defines whether this content is meant for children. 0=false, 1=true. Defaults to false. | 1 |
| subjectToCOPPA | optional | boolean | swift | Defines whether this content is meant for children. Defaults to false. | `true` |
| sourceapp | optional | string | both | Translates to OpenRTB app.name | "Example App" |
| domain | optional | string | both | Translates to OpenRTB app.domain | "example.com" |
| omidPartnerName | optional | string | both | The [IAB OMSDK compliant partner name](https://complianceomsdkapi.iabtechlab.com/compliance/latest) responsible for integrating with the OMSDK spec. | "Google" |
| omidPartnerVersion | optional | string | both | The OMSDK version number for the integration partner. | "1.0" |
| userGender | optional | enum | both | "M" = male, "F" = female, "O" = known to be other (i.e., omitted is unknown) | "F" |
| userExt | optional | array of key-value pairs | both | This is a dictionary of key-value pairs that forms the user.ext object. Prebid requires user-first party data in user.ext.data, so this should be a dictionary that contains a 'data' key whose value is another dictionary. | { data: { key1: val1, key2: val2 }} |
| subjectToGDPR | discouraged | boolean | ? | Defines whether this request is in-scope for European privacy regulations. See [above](/prebid-mobile/pbm-api/ios/pbm-targeting-ios#gdpr--tcf-eu) for more information. | `true` |
| gdprConsentString | discouraged | string | both | See the [GDPR settings](/prebid-mobile/pbm-api/ios/pbm-targeting-ios#gdpr--tcf-eu) section above. | |
| purposeConsents | discouraged | string | both | See the [GDPR settings](/prebid-mobile/pbm-api/ios/pbm-targeting-ios#gdpr--tcf-eu) section above. | |
| trustGDPRApplies | optional | boolean | both | Makes the SDK apply TCF Purpose 1 to device data access only where GDPR applies. Defaults to false. See the [GDPR settings](/prebid-mobile/pbm-api/ios/pbm-targeting-ios#trusting-the-gdpr-applicability-signal) section above. | `true` |
| locationPrecision | optional | NSNumber | both | Number of decimal places to use when rounding latitude/longitude for device geolocation. Default is nil. (full precision) | `NSNumber(value: 2)` |

### Targeting Class Methods

All of the targeting class methods have been mentioned above in the context of First Party Data section above.

---

## Arbitrary OpenRTB

(requires SDK v2.3.1)

Prebid SDK allows the customization of the OpenRTB request on the global level using `setGlobalORTBConfig()` function: 

``` swift
let globalORTB = """
{
    "ext": {
        "myext": {
            "test": 1
        }
    },
    "displaymanager": "Google",
    "displaymanagerver": "\(string(for: MobileAds.shared.versionNumber))"
}
"""

Targeting.shared.setGlobalORTBConfig(globalORTB)
```
 
The parameter passed to `Targeting.shared.setGlobalORTBConfig()` will be merged into all SDK's bid requests on the global level. For instance, the above example will add the `$.ext.myext.test` parameter and change the `displaymanager` and `displaymanagerver` parameters in each request. 

To invalidate the global config, just set the empty string: 

``` swift
Targeting.shared.setGlobalORTBConfig("")
```

The `Targeting.shared.setGlobalORTBConfig()` also allows to **add** impression objects to the request. All objects in the `$.imp[]` array will be added to the request. Note that Ad Unit's `imp` object won't be changed using Global Config. To change the `imp` config, use the `setImpORTBConfig()` method of a particular Ad Unit. See the Ad Unit documentation for the details. 

The global config is also the way to set OpenRTB fields that have no dedicated `Targeting` property. For instance, to pass the URL of the content displayed alongside the ad in `$.app.content.url`:

``` swift
Targeting.shared.setGlobalORTBConfig("{\"app\":{\"content\":{\"url\":\"https://example.com/articles/123\"}}}")
```

Each call replaces the previously set global config, so put all global-level fields in a single JSON object.

Pay attention that there are certain protected fields such as `regs`, `device`, `geo`, `ext.gdpr`, `ext.us_privacy`, and `ext.consent` which cannot be changed using the `setGlobalORTBConfig()` method.

- App and User first party data should use the [functions defined for those purposes](/prebid-mobile/pbm-api/ios/pbm-targeting-ios.html#first-party-data)
- See the [Prebid Server auction endpoint](/prebid-server/endpoints/openrtb2/pbs-endpoint-auction.html#prebid-server-ortb2-extension-summary) reference for more information about how it will process incoming fields.

## ORTB Response Customization

Prebid SDK allows customizing the parsing of the types used to represent the ORTB response. Use `CustomModelObjects.registerCustomType(_:)` to specify the custom types to use and override the `init(jsonDictionary:)` with custom parsing logic.

```swift
class MyCustomORTBBidResponse: ORTBBidResponse {
    
    var myCustomField: String?
    
    required init(jsonDictionary: [String : Any]) {
        myCustomField = jsonDictionary["customString"] as? String
        super.init(jsonDictionary: jsonDictionary)
    }
}

CustomModelObjects.registerCustomType(MyCustomORTBBidResponse.self)
```

You can use this to access custom or unsupported fields from the prebid response, or to modify the response at your own risk.

## Further Reading

- [Prebid Mobile Overview](/prebid-mobile/prebid-mobile.html)
- [Prebid SDK iOS integration](/prebid-mobile/pbm-api/ios/code-integration-ios.html)
