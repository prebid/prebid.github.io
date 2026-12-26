---
layout: page_v2
title: Plugin Renderer - iOS
description: Guide to implement a Plugin Renderer
top_nav_section: prebid-mobile
nav_section: prebid-mobile
sidebarType: 2
---

# Prebid Plugin Renderer
{:.no_toc}

* TOC
{:toc}

## Overview
Plugin Renderer is a feature that enables the ability to delegate the ad rendering to a component of yours. Such feature turn possible, for instance, the rendering of non-standard ad responses that Prebid Mobile SDK can not render by itself. This integration require from you, in first place, to have a Bidder Adapter implemented in order to handle bid requests from the Prebid Mobile SDK that include your Plugin Renderer.

![Plugin Renderer big picture](/assets/images/prebid-mobile/prebid-plugin-renderer.png)

### Ad view transposing

Everytime that a bid response is received and it reaches the rendering stage, Prebid SDK will delegate the ad view rendering to an existing Plugin Renderer, such as a custom one if this is elected or the default one in any other case.

Take the example on the image below where a BannerView will have its ad view transposed accordingly to the Plugin Renderer status. The inner ad view is handled totally under the hood from the app owner point of view, what makes unnecessary any change on the BannerView loading or initialization.

{: .alert.alert-info :}
In case of Interstitial ad this is just inflated in the foreground regardless the view hierarchy.

![Plugin Renderer big picture](/assets/images/prebid-mobile/prebid-plugin-renderer-ad-view-injection.png)

### Setup

* Provide your Prebid Bidder Adapter
  * [Go integration](/prebid-server/developers/add-new-bidder-go.html)
  * [Java integration](/prebid-server/developers/add-new-bidder-java.html)
* Create your implementation from the interface `PrebidMobilePluginRenderer`
* Initialise your Plugin Renderer before starting to request ads
* Take advantage of the Plugin Renderer fields

{: .alert.alert-info :}
Please notice that all implementation on mobile related to the Plugin Renderer should be provided externally, not in the PBM SDK itself. For instance, an app owner or third party SDK would implement it and initialise it on their own context.

___

#### Create your implementation of the `PrebidMobilePluginRenderer`

The `PrebidMobilePluginRenderer` protocol is designed to provide a standardized way for developers to implement custom ad rendering solutions within the Prebid Mobile framework. It provides a unified interface for managing ad rendering, event handling, and metadata integration. 

Below is the sample implementation of the renderer:

```swift
public class SampleRenderer: NSObject, PrebidMobilePluginRenderer {
    
    public let name = "SampleRenderer"
    public let version = "1.0.0"
    public var data: [String: Any]?
    
    /// This method creates an instance of `SampleAdView`, which is a custom view used to display the ad. 
    public func createBannerView(
        with frame: CGRect,
        bid: Bid,
        adConfiguration: AdUnitConfig,
        loadingDelegate: DisplayViewLoadingDelegate,
        interactionDelegate: DisplayViewInteractionDelegate
    ) -> (UIView & PrebidMobileDisplayViewProtocol)? {
        let adView = SampleAdView(frame: frame)
        
        adView.interactionDelegate = interactionDelegate
        adView.loadingDelegate = loadingDelegate
        adView.bid = bid
        
        return adView
    }
    
    /// This method creates an instance of `SampleInterstitialController`,
    /// a custom controller used to display interstitial ads.
    public func createInterstitialController(
        bid: Bid,
        adConfiguration: AdUnitConfig,
        loadingDelegate: InterstitialControllerLoadingDelegate,
        interactionDelegate: InterstitialControllerInteractionDelegate
    ) -> PrebidMobileInterstitialControllerProtocol? {
        let interstitialController = SampleInterstitialController()
        
        interstitialController.loadingDelegate = loadingDelegate
        interstitialController.interactionDelegate = interactionDelegate
        interstitialController.bid = bid
        
        return interstitialController
    }
}

class SampleAdView: UIView, PrebidMobileDisplayViewProtocol {
    
    weak var interactionDelegate: DisplayViewInteractionDelegate?
    weak var loadingDelegate: DisplayViewLoadingDelegate?
    
    var bid: Bid?

    // ...
    // Setup view
    // ...
    
    func loadAd() {
        DispatchQueue.main.async {
            if let adm = self.bid?.adm {
                self.webView.loadHTMLString(adm, baseURL: nil)
                self.loadingDelegate?.displayViewDidLoadAd(self)
            } else {
                self.loadingDelegate?.displayView(self, didFailWithError: SampleError.noAdm)
            }
        }
    }
}

class SampleInterstitialController: NSObject, PrebidMobileInterstitialControllerProtocol {
    
    weak var loadingDelegate: InterstitialControllerLoadingDelegate?
    weak var interactionDelegate: InterstitialControllerInteractionDelegate?
    
    var bid: Bid?

    // ...
    // Setup view
    // ...

    func loadAd() {
        DispatchQueue.main.async {
            guard let adm = self.bid?.adm else {
                self.loadingDelegate?.interstitialController(self, didFailWithError: SampleError.noAdm)
                return
            }
            
            self.webView.loadHTMLString(adm, baseURL: nil)
            self.loadingDelegate?.interstitialControllerDidLoadAd(self)
        }
    }
    
    func show() {
        DispatchQueue.main.async {
            guard let presentingController = UIApplication.shared.topViewController else {
                self.loadingDelegate?.interstitialController(
                    self,
                    didFailWithError: SampleError.noAvailableController
                )
                return
            }
            
            presentingController.present(
                self.interstitialViewController,
                animated: true
            )
        }
    }
}
```

#### Global Initialization of Plugin Renderer

It is recommended to register your Plugin Renderer globally during the app launch, right after the Prebid SDK initialization. This way, you avoid registering the plugin in each part of the app where it is needed.

For example, in your `AppDelegate`:

```swift
import PrebidMobile

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?
    let sampleCustomRenderer = SampleRenderer()

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Initialize the Prebid SDK
        Prebid.shared.initializeSDK()

        // Register the Plugin Renderer globally
        Prebid.register(sampleCustomRenderer, as: .renderer)
        
        return true
    }
}
```

Don't forget to unregister the plugin when it's no longer needed:

```swift
func applicationWillTerminate(_ application: UIApplication) {
    Prebid.unregister(sampleCustomRenderer, as: .renderer)
}
```

#### Registration functions

(requires SDK v3.5.0)

Prebid SDK registers plugins of every kind with the same three functions. The second argument is the plugin's capability, which is `.renderer` for a Plugin Renderer (`PluginCapability.renderer` in Objective-C):

{: .table .table-bordered .table-striped }
| Swift | Objective-C | Description |
| --- | --- | --- |
| `Prebid.register(_:as:)` | `[Prebid registerPlugin:as:]` | Registers the renderer. A renderer whose name is already registered is ignored, whatever its version. To replace a renderer, unregister it first. |
| `Prebid.unregister(_:as:)` | `[Prebid unregisterPlugin:as:]` | Unregisters the renderer with the same name. |
| `Prebid.contains(_:as:)` | `[Prebid containsPlugin:as:]` | Returns whether a renderer with the same name is registered. |

```objc
[Prebid registerPlugin:sampleCustomRenderer as:PluginCapability.renderer];
```

Register plugins during the SDK setup. Registering or unregistering the same plugin from several threads at once, or from inside the plugin's own callbacks, is not supported.

{: .alert.alert-warning :}
`Prebid.registerPluginRenderer(_:)`, `Prebid.unregisterPluginRenderer(_:)` and `Prebid.containsPluginRenderer(_:)` are deprecated and will be removed in PrebidMobile 4.0. Use the functions above instead. Note that `containsPluginRenderer(_:)` matches the renderer instance, while `contains(_:as:)` matches a renderer by name.

#### Controller-Level Registration (for specific use cases)

If you need to handle plugin registration in a specific view or controller for more granular control, you can still register the Plugin Renderer at that level:

```swift
class CustomRendererBannerController: UIViewController {
    
    override init() {
        super.init()
        Prebid.register(sampleCustomRenderer, as: .renderer)
    }
    
    deinit {
        Prebid.unregister(sampleCustomRenderer, as: .renderer)
    }
}
```

## Win Notice

Prebid SDK sends the win notice for banner, interstitial and rewarded ads that your Plugin Renderer creates, so your renderer does not need to send it. The win notice is the bid's `nurl`, the Prebid Cache URLs built from the `hb_cache_host`, `hb_cache_path`, `hb_cache_id` and `hb_uuid` targeting keys, and `ext.prebid.events.win`. Prebid SDK sends it once, right after `createBannerView` or `createInterstitialController` returns your ad view or controller.

If your Plugin Renderer, or the ad SDK it wraps, already sends the win notice itself, implement the optional `sendsWinNotice` property and return `true`. Prebid SDK then skips its own win notice for ads that your renderer creates, so the notice is not sent twice.

```swift
public class SampleRenderer: NSObject, PrebidMobilePluginRenderer {

    public let name = "SampleRenderer"
    public let version = "1.0.0"
    public var data: [String: Any]?

    // The renderer sends the win notice itself.
    public let sendsWinNotice = true

    // ...
}
```

{: .alert.alert-info :}
If your renderer returns `nil` and Prebid SDK falls back to its own renderer, Prebid SDK sends the win notice for that ad, whatever `sendsWinNotice` returns.

## Limitations

### Supported Ad Formats

Currently the interface `PrebidMobilePluginRenderer` provides the ability to render `BANNER` and `INTERSTITIAL` only. The compability with more ad formats can be supported in future releases.

### Original API

The Plugin Renderer feature does not work with [GAM Original API](/prebid-mobile/pbm-api/ios/ios-sdk-integration-gam-original-api.html) since the ad rendering does not happen in the Prebid SDK but externally. Despite that if you are using the regular GAM integration it will work fine.

## Ad Event Listeners

An optional dedicated generic ad event listener is offered in case of the existing event listeners are insufficient to keep your ad consumer fully aware of your ad lifecycle.

![Plugin Event Listener big picture](/assets/images/prebid-mobile/prebid-plugin-renderer-event-listeners.png)

### Setup

* Create your implementation from the interface `PluginEventDelegate`
* Handle your plugin event listener on your Plugin Renderer
* Implement the interface on the class you want to listen the events
* Set your listener on your `BannerView` instance or `InterstitialAdUnit` instance

___

#### Create your implementation from the interface PluginEventDelegate

```swift
@objc class SampleCustomRendererEventDelegate: NSObject, PluginEventDelegate {
    func getPluginName() -> String {
        return "SamplePluginRenderer"
    }
    
    func onImpression() {
        // TODO on impressions
    }
}
```

#### Handle your plugin event delegate on your Plugin Renderer

```swift
public class SampleRenderer: NSObject, PrebidMobilePluginRenderer {
    
    // Store your listeners
    private var pluginEventDelegateMap = [String: SampleCustomRendererEventDelegate]()

    public let name = "SampleRenderer"
    public let version = "1.0.0"
    public var data: [AnyHashable: Any]? = nil
   
    public func registerEventDelegate(pluginEventDelegate: any PluginEventDelegate, adUnitConfigFingerprint: String) {
        pluginEventDelegateMap[adUnitConfigFingerprint] = pluginEventDelegate as? SampleCustomRendererEventDelegate
    }
    
    public func unregisterEventDelegate(pluginEventDelegate: any PluginEventDelegate, adUnitConfigFingerprint: String) {
        pluginEventDelegateMap.removeValue(forKey: adUnitConfigFingerprint)
    }
    
    public func createAdView(
        with frame: CGRect,
        bid: Bid,
        adConfiguration: AdUnitConfig,
        loadingDelegate: DisplayViewLoadingDelegate,
        interactionDelegate: DisplayViewInteractionDelegate
    ) -> (UIView & PrebidMobileDisplayViewProtocol)? {
        // .......
    }

    public func createInterstitialController(
        bid: Bid,
        adConfiguration: AdUnitConfig,
        loadingDelegate: InterstitialControllerLoadingDelegate,
        interactionDelegate: InterstitialControllerInteractionDelegate
    ) -> PrebidMobileInterstitialControllerProtocol? {
        // .......
    }
}
```

## Resources

In addition to this documentation you have samples on hand which can be get from the Prebid Mobile SDK repository:

* [PrebidMobilePluginRenderer](https://github.com/prebid/prebid-mobile-ios/blob/master/PrebidMobile/Swift/PrebidMobileRendering/PluginRenderer/PrebidMobilePluginRenderer.swift)
* [PluginEventDelegate](https://github.com/prebid/prebid-mobile-ios/blob/master/PrebidMobile/Swift/PrebidMobileRendering/PluginRenderer/PluginEventDelegate.swift)
