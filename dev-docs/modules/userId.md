---
layout: page_v2
page_type: module
title: Module - User ID
description: Vendor-specific user ID sub-modules are available to support a range of identification approaches.
module_code : userId
display_name : User ID
enable_download : false
sidebarType : 1
---

# User ID Module
{:.no_toc}

* TOC
{:toc}

## Overview

The User ID module supports multiple ways of establishing pseudonymous IDs for users, which is an important way of increasing the value of header bidding. Instead of having several exchanges sync IDs with dozens of demand sources, a publisher can choose to integrate with any of a number of ID schemes.

## How It Works

1. The publisher determines which user ID modules to add to their Prebid.js package and consults with their legal counsel to determine the appropriate user disclosures.
1. The publisher builds Prebid.js by specifying one or more ID sub-modules they would like to include. e.g. "gulp build --modules=____IdSystem". You also need to add the `userId` module to your Prebid.js distribution.
1. The page defines User ID configuration in `pbjs.setConfig()`
1. When `setConfig()` is called, and if the user has consented to storing IDs locally, the module is invoked to call the URL if needed
   1. If the relevant local storage is present or the value of the id is specified in the configuration, the module doesn't call the URL and instead parses the scheme-dependent format, injecting the resulting ID into `bidRequest.userId`.
   1. The page's consent data is hashed and stored next to the ID as `<name>_cst` (see [Storage Keys](#storage-keys)). Real-time consent is obtained from the CMP and compared to this value; if the user id is in storage and consent has not changed, the call to the id module may be suppressed to save network traffic. This functionality is provided so that ID sub-modules may be called to refresh their ID if the user's consent preferences have changed from the previous page, for example, the encryption of an id may need to change if the id provider learns it now has consent to share the id with a new DSP. If this value is suppressed by the strictStorageEnforcement, the id call will not be suppressed from refreshing for this reason but may be suppressed by other enforcement settings.
1. An object containing one or more IDs (`bidRequest.userId`) is made available to Prebid.js adapters and Prebid Server S2S adapters.
1. In addition to `bidRequest.userId`, `bidRequest.userIdAsEids` is made available to Prebid.js adapters and Prebid Server S2S adapters. `bidRequest.userIdAsEids` has userIds in ORTB EIDS format.
1. The page can call [pbjs.getUserIds()](/dev-docs/publisher-api-reference/getUserIds.html), [pbjs.getUserIdsAsEids()](/dev-docs/publisher-api-reference/getUserIdsAsEids.html), or [pbjs.getUserIdsAsync()](/dev-docs/publisher-api-reference/getUserIdsAsync.html).

{: .alert.alert-info :}
Note that User IDs aren't as popular in the mobile app world because device ID is available in those ad serving scenarios.

{: .alert.alert-info :}
Not all bidder adapters support all forms of user ID. See the tables below for a list of which bidders support which ID schemes.

## User ID, GDPR, Permissions, and Opt-Out

When paired with the [Consent Management](/dev-docs/modules/consentManagementTcf.html) module, privacy rules are enforced:

* The module checks the GDPR consent string
* If no consent string is available OR if the user has not consented to Purpose 1 (local storage):
  * Calls to an external user ID vendor are not made.
  * Nothing is stored to cookies or HTML5 local storage.

Since Prebid.js 11.14:

* If a TCF or GPP consent management module is configured and its CMP lookup fails (for example, because no CMP is found or the CMP returns an error), user ID submodules do not run: no IDs are retrieved and none are added to bid requests. A CMP timeout is not treated as a failure; in that case user ID submodules run with the consent data available at the time, as before.
* Once the User ID module has initialized, any change in consent data (TCF, GPP, USP or COPPA) triggers a refresh of all user ID submodules, as if [`pbjs.refreshUserIds()`](/dev-docs/publisher-api-reference/refreshUserIds.html) had been called.

In addition, individual users may opt-out of receiving cookies and HTML5 local storage by setting these values:

* `_pbjs_id_optout` cookie or HTML5 local storage. The value can be anything -- if it exists, the user is considered opted out and no userId modules will fire.
* `_pubcid_optout` cookie or HTML5 local storage. This is for backwards compatibility with the original PubCommonID module, as of 5.0 known as the SharedId module. Likewise, the value can be anything.

### Publisher First Party Opt-Out

Without third-party cookies, mechanisms like the [NAI](https://optout.networkadvertising.org) don't work, so some publishers may want to implement a first party opt-out so their users aren't tagged with first party cookies containing IDs.

Publishers that want to do this should design their workflow and then set `_pbjs_id_optout` cookie or HTML5 local storage. For instance:

* read from an in-page javascript variable and set `_pbjs_id_optout` to any value.
* call an in-page function and use the results to create a `_pbjs_id_optout` cookie with any value.

## Basic Configuration

By including this module and one or more of the sub-modules, a number of new options become available in `setConfig()`,
under the `userSync` object as attributes of the `userIds` array of sub-objects.

The `value` parameter can be used to indicate an identifier the publisher has obtained via a direct integration with that identity provider that the publisher wishes to make available to Prebid.js bidders.

Publishers using Google AdManager may want to sync one of the identifiers as their Google PPID for frequency capping or reporting.
The PPID in GAM (which is unrelated to the PPID UserId Submodule) has strict rules; refer to [Google AdManager documentation](https://support.google.com/admanager/answer/2880055?hl=en) for them. Please note, Prebid uses a [GPT command](https://developers.google.com/publisher-tag/reference#googletag.PubAdsService) to sync identifiers for publisher convenience. It doesn't currently work for instream video requests, as Prebid typically interacts with the player, which in turn may interact with IMA. IMA does has a [similar method](https://developers.google.com/interactive-media-ads/docs/sdks/html5/client-side/reference/js/google.ima.ImaSdkSettings#setPpid) as GPT, but IMA does not gather this ID from GPT.

{: .table .table-bordered .table-striped }

| Param under userSync | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| auctionDelayScheduling | Optional | String | [How to schedule the auction delay](#scheduling-the-auction-delay). Available since Prebid.js 11.58. Defaults to `"timer"` in 11.x and `"urgent"` starting in 12.0. | `"urgent"` |
| ppid | Optional | String | Must be a source from the [pbjs.getUserIdsAsEids()](#getUserIdsAsEids) array | `"pubcid.org"` |
| autoRefresh | Optional | Boolean | Refresh IDs automatically when their configuration changes. Defaults to `false`. | `true` |
| retainConfig | Optional | Boolean | When set to `false`, previously configured IDs are removed if they are not present in updated configuration. Defaults to `true`. | `false` |
| enforceStorageType | Optional | Boolean | Restrict submodules to storing IDs only in the location defined by `storage.type`. | `true` |

The table below has the options that are common across ID systems. See the sections below for specific configuration needed by each system and examples.

{% assign userid_pages = site.pages | where: "layout", "userid" | sort_natural: "title" %}

{% assign name_string = "" %}
{% assign count = 0 %}

{: .table .table-bordered .table-striped }

| Param under userSync.userIds[] | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| name | Required | String | May be any of the following values: {% for page in userid_pages -%}`"{{ page.useridmodule -}}"`{% if forloop.last == false -%}, {% endif -%}{% endfor -%} | `"unifiedId"` |
| params | Based on User ID sub-module | Object | | |
| bidders | Optional | Array of Strings | An array of bidder codes to which this user ID may be sent. | `['bidderA', 'bidderB']` |
| storage | Optional | Object | The publisher can specify some kind of local storage in which to store the results of the call to get the user ID. This can be a cookie, HTML5 storage or both. | |
| storage.type | Required | String | Must be `"cookie"`, `"html5"` or `"cookie&html5"`. This is where the results of the user ID will be stored. | `"cookie"` |
| storage.name | Required | String | The name of the cookie or html5 local storage where the user ID will be stored. | `"_unifiedId"` |
| storage.expires | Strongly Recommended | Integer | How long (in days) the user ID information will be stored. If this parameter isn't specified, session cookies are used in cookie-mode, and local storage mode will create new IDs on every page. | `365` |
| storage.refreshInSeconds | Optional | Integer | The amount of time (in seconds) the user ID should be cached in storage before calling the provider again to retrieve a potentially updated value for their user ID. If set, this value should equate to a time period less than the number of days defined in `storage.expires`. By default the ID will not be refreshed until it expires. | `30` |
| storage.serverSet | Optional | Boolean | Since Prebid.js 11.58. Set to `true` when a first-party server also sets or renews this ID's cookie, for example to give it a longer expiry than browsers allow cookies written from script. When the ID module's `getId` returns the ID the cookie already holds, the User ID module then doesn't write the cookie again, so the server's expiry stands; it still writes the `_cst` and `_last` cookies. A new or changed ID, and an ID returned by `extendId`, are written as usual. Cookie storage only. Defaults to `false`. | `true` |
| value | Optional | Object | Used only if the page has a separate mechanism for storing a User ID. The value is an object containing the values to be sent to the adapters. | `{"tdid": "1111", "IDP": "IDP-2233", "id5id": {"uid": "ID5-12345"}}` |

### Scheduling the auction delay

When `userSync.auctionDelay` is positive, the auction starts as soon as the ID providers finish or the timeout fires, whichever comes first. On a busy page, the browser may run the timeout late. Set `userSync.auctionDelayScheduling` to choose how the browser schedules it.

* `"timer"` (default in 11.x) uses an ordinary timer. Queued work can delay the auction, giving slower providers more time to supply IDs.
* `"urgent"` (default in 12.0) also schedules a high-priority task with `scheduler.postTask()`. The first of the task and the timer to run ends the wait. The auction can start closer to the configured delay, so fewer IDs may be available for the first auction.

Browsers without `scheduler.postTask()` use the ordinary timer in both modes. Neither mode can interrupt a running task. This setting leaves the post-auction `syncDelay` unchanged.

In Prebid.js 11.58 and later, you can enable urgent scheduling in your existing `userSync` configuration. To keep the 11.x behavior on 12.0, use `"timer"`.

```js
pbjs.mergeConfig({
  userSync: {
    auctionDelay: 200,
    auctionDelayScheduling: 'urgent'
  }
});
```

### Storage Keys

Next to the ID itself, the User ID module stores companion keys named after `storage.name`. With `storage.name: "_sharedid"`, for example, the keys are `_sharedid`, `_sharedid_cst`, `_sharedid_last` and `_sharedid_exp`. Sites that list their cookies and local storage should include them.

{: .table .table-bordered .table-striped }

| Key | Cookie | HTML5 local storage | Holds |
| --- | --- | --- | --- |
| `<name>` | Yes | Yes | The user ID. |
| `<name>_cst` | Yes | Yes | A hash of the page's consent data, used to detect consent changes and refresh the ID. |
| `<name>_last` | Only when `storage.refreshInSeconds` is set | Only when `storage.refreshInSeconds` is set | The time of the last refresh, used to decide when `refreshInSeconds` has passed. |
| `<name>_exp` | No | Yes | The expiry time of the ID in local storage. Cookies carry their own expiry. |

With `storage.type: "cookie&html5"`, both sets are written. Companion cookies expire with the ID cookie.

{: .alert.alert-info :}
These names depend on the page's configuration, so the build's `*_disclosures.json` file, which is generated from module metadata, does not list them. With the [Storage Control](/dev-docs/modules/storageControl.html) module in the build, [`pbjs.getStorageUseDisclosures()`](/dev-docs/modules/storageControl.html#storage-disclosure-summary) returns them once User ID storage is configured. It lists `<name>_last` even when `storage.refreshInSeconds` is not set.

## Permissions

Publishers can control which user ids are shared with the bid adapters they choose to work with by using the bidders array.  The bidders array is part of the User id module config, publisher may choose to send an id to some bidders but not all, the default behavior is that each user id goes to all bid adapters the publisher is working with.

Use the optional `bidders` parameter to define an array of bidder codes to which this user ID may be sent.

In this example the SharedID sub adapter is only allowed to be sent to the Rubicon adapter.

```javascript
userIds: [
  {
    name: "sharedId",
    bidders: [
      'rubicon'
    ],
    params: {
      syncTime: 60,      // in seconds
      defaultis24hours
    },
    storage: {
      type: "cookie",
      name: "sharedid",
      expires: 28        // in days
    }
  }
]
```

The Rubicon bid adapter would then receive

```javascript
{
  "bidder": "rubicon",
  // ...
  "userId": {
    "sharedid": {
      "id": "01*******",
      "third": "01E*******"
    }
  },
  "userIdAsEids": [
    {
      "source": "sharedid.org",
      "uids": [
        {
          "id": "01**********",
          "atype": 1,
          "ext": {
            "third": "01***********"
          }
        }
      ]
    }
  ],
  // ...
}
```

## Prebid multiple identifiers populated by user id submodule

It is possible for a user id submodule to populate several identifiers including identifiers that could also be populated by other user id submodules leading to collisions. In such cases of id collisions, it is possible to add a configurable prioritization to the core user id module. This will allow publishers to specify which user id submodule has priority for populating the identifier over other user id submodules.

This can be configured inside the `userSync` object in the following manner:

Let's say that the UID2 token populated by the UID2 user ID submodule has the value 'uid2_value' and the UID2 token populated by Liveintent user id module has the value 'liveIntentUid2_value' (The actual identifiers populated in this case should be one and the same however the values are written differently in order to help the reader understand the source from which the identifiers get picked up from)

```javascript
"userSync": {
    "idPriority": {
      "uid2": ['liveIntentId', 'uid2']
    }
  }

```

The corresponding user id object and the eids array will look like this:

```javascript
{
  // ...
  "userId": {
    "uid2": {
      "id": "liveIntentUid2_value_98*******"
    }
  },
  "userIdAsEids": [
    {
      "source": "uidapi.com",
      "uids": [
        {
          "id": "liveIntentUid2_value_98*******",
          "atype": 3,
          "ext": {
            "provider": "liveintent.com"
          }
        }
      ]
    }
  ],
  // ...
}
```

## User ID Sub-Modules

{% assign userid_pages = site.pages | where: "layout", "userid" | sort_natural: "title" %}

<table class="table table-bordered table-striped">
  <tr>
    <th>ID System Name</th>
    <th>Prebid.js Attr: bidRequest.userId</th>
    <th>EID Source</th>
    <th>Example</th>
  </tr>
{% for page in userid_pages %}
  <tr>
    <td><a href="/{{ page.path | replace: '.md', '.html'}}">{{page.title}}</a></td>
    <td>{{page.bidRequestUserId}}</td>
    <td>{{page.eidsource}}</td>
    <td>{{page.example}}</td>
  </tr>
{% endfor %}
</table>

## Bidder Adapter Implementation

If your ID structure is complicated, it is helpful to add tests for `pbjs.getUserIds()`, `pbjs.getUserIdsAsEids()` and `pbjs.getUserIdsAsync()`.

To add a custom data type for the response of `pbjs.getUserIdsAsEids()`, see other examples within the `createEidsArray` method in [/modules/userId/eid.js](https://github.com/prebid/Prebid.js/blob/master/modules/userId/eids.js).

### Prebid.js Adapters

Bidders that want to support the User ID module in Prebid.js need to update their bidder adapter to read the indicated bidRequest attributes and pass them to their endpoint.

For example, the adapter code might do something like:

```javascript
   if (bidRequest.userId && bidRequest.userId.sharedid) {
    url+="&pubcid="+bidRequest.userId.sharedid;
   }
```

### Prebid Server Adapters

Bidders that want to support the User ID module in Prebid Server need to update their server-side bid adapter to read the desired OpenRTB 'user.ext.eids.source' object and forward the relevant values to their endpoint.

See the [Prebid.js EIDs javascript source](https://github.com/prebid/Prebid.js/blob/master/modules/userId/eids.js) for the definitive list of user EID sources.

<a name="getUserIds"/>
### Exporting User IDs

If you need to export the user IDs stored by Prebid User ID module, the `getUserIds()` function will return an object formatted the same as bidRequest.userId.

```javascript
pbjs.getUserIds() // returns object like bidRequest.userId. e.g. {"pubcid":"1111", "tdid":"2222"}
```

<a name="getUserIdsAsEids"/>

You can use `getUserIdsAsEids()` to get the user IDs stored by Prebid User ID module in ORTB Eids format. Refer [eids.md](https://github.com/prebid/Prebid.js/blob/master/modules/userId/eids.md) for output format.

```javascript
pbjs.getUserIdsAsEids() // returns userIds in ORTB Eids format. e.g.
[
  {
      source: 'pubcid.org',
      uids: [{
          id: 'some-random-id-value',
          atype: 1
      }]
  },

  {
      source: 'adserver.org',
      uids: [{
          id: 'some-random-id-value',
          atype: 1,
          ext: {
              rtiPartner: 'TDID'
          }
      }]
  },

  {
      source: 'id5-sync.com',
      uids: [{
          id: 'ID5-12345',
          atype: 1,
          ext: {
              linkType: 2,
              abTestingControlGroup: false
          }
      }]
  }
]
```

<a name="getUserIdsAsync"></a>

`pbjs.getUserIds()` and `pbjs.getUserIdsAsEids()` may return only some IDs, or none at all, if they are called before all ID providers have had a chance to initialize - depending on [`auctionDelay` and/or `syncDelay`](/dev-docs/publisher-api-reference/setConfig.html#setConfig-ConfigureUserSyncing-UserSyncProperties), that may need to wait until an auction has completed.
To access the complete set of IDs, you may use `getUserIdsAsync`, which returns a promise that is guaranteed to resolve only once all IDs are available:

```javascript
pbjs.getUserIdsAsync().then(function (userIds) {
   // all IDs are available here:
   pbjs.getUserIds()       // same as the `userIds` argument
   pbjs.getUserIdsAsEids()
});
```

## ID Providers

If you're an ID provider that wants to get on this page:

* Fork Prebid.js and write a sub-module similar to one of the *IdSystem modules already in the [modules](https://github.com/prebid/Prebid.js/tree/master/modules) folder.
* Add your *IdSystem name into the modules/.submodules.json file
* Follow all the guidelines in the [contribution page](https://github.com/prebid/Prebid.js/blob/master/CONTRIBUTING.md).
* Submit a Pull Request against the [Prebid.js repository](https://github.com/prebid/Prebid.js).
* Update the Prebid docs
  * Fork the prebid.org [documentation repository](https://github.com/prebid/prebid.github.io)
  * Add `/dev-docs/modules/userid-submodules/<userIdModuleName>.md`
  * Add a new row to `/dev-docs/modules/userId.md#prebidjs-adapters`
  * Submit a documentation Pull Request

## ESP Configurations

Google Ad Manager supports Encrypted Signals for Publishers (ESP), also called secure signals. It lets publishers share signals, such as user IDs, with bidders in Open Bidding and other programmatic demand through GAM. The User ID module can act as a signal collector. Prebid.js registers one secure signal provider with GPT (`googletag.secureSignalProviders`) for each configured source, and GPT collects the signals and sends them with the ad request (in the `a3p` parameter).

For more details, see [Share secure signals with bidders](https://support.google.com/admanager/answer/10488752?hl=en).

Alternatively, GAM can pull IDs from Prebid for User ID submodules that [register with GAM](https://services.google.com/fb/forms/encryptedsignalsforpublishers-signalcollectorform/). For those registered submodules, publishers can [select Prebid UserID module (Beta) under "Signal collection deployment."](https://support.google.com/admanager/answer/10488752?hl=en). Publishers selecting this option should not also list those identifiers in `encryptedSignalSources.sources[].source`.

{: .table .table-bordered .table-striped }

| Param under userSync | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| encryptedSignalSources | Optional | Object | ESP configuration. Has no effect until [`pbjs.registerSignalSources()`](/dev-docs/publisher-api-reference/registerSignalSources.html) is called. | |
| encryptedSignalSources.sources | Required | Array of objects | Groups of signal sources that share the same settings. | See the example below |
| encryptedSignalSources.sources[].source | Required | Array of strings | Signal source names. Each name is registered with GPT as a secure signal provider ID. Without a `customFunc`, each name must match the `source` of an EID produced by a configured User ID submodule (see [`pbjs.getUserIdsAsEids()`](/dev-docs/publisher-api-reference/getUserIdsAsEids.html)). | `['pubcid.org', 'criteo.com']` |
| encryptedSignalSources.sources[].encrypt | Optional | Boolean | Only applies to sources without a `customFunc`. If `false` (the default), the signal is the first ID of the matching EID (`uids[0].id`). If `true`, the signal is the whole EID object, JSON-serialized, base64-encoded and prefixed with the format version, as in `1\|\|eyJzb3VyY2UiOi...`. See the note below. | `false` |
| encryptedSignalSources.sources[].customFunc | Optional | Function | Use this for signals that don't come from a User ID submodule. It's called with the source name and should return the signal (a string, or an object that will be JSON-serialized). The return value is always base64-encoded with the `1\|\|` prefix, whatever `encrypt` is set to. If it returns a falsy value, no signal is sent for that source. When `customFunc` is set, EIDs are not used for the source. | See the example below |
| encryptedSignalSources.registerDelay | Optional | Integer | Delay, in milliseconds, between the `registerSignalSources()` call and the registration with GPT. Defaults to 0. | `3000` |

{: .alert.alert-info :}
**NOTE:**
Despite the parameter names, Prebid.js does not encrypt the signal. `encrypt: true` and `customFunc` signals are only base64-encoded, with a version prefix (`1||`), so that structured data can be passed safely. How the signals are protected and which bidders receive them is controlled by the secure signals settings in Google Ad Manager. Only set `encrypt: true` for EIDs if the bidders reading the signal expect this format.

{: .alert.alert-info :}
**NOTE:**
Publishers that pass EIDs or other signals through ESP should contact the SSPs they work with through Open Bidding to check whether any additional steps are needed, so that the impact on third-party cookie based transactions is minimal.

ESP Configuration Example:

```javascript
pbjs.setConfig({
    userSync: {
        ...,
        encryptedSignalSources: {
            "sources": [{
                // EID sources: the signal is the raw ID (uids[0].id) of the matching EID
                source: ['pubcid.org', 'criteo.com', 'id5-sync.com', 'audigent.com'],
                encrypt: false
            }, {
                // custom source: the signal is "1||" + base64 of the returned value
                source: ['pubmatic.com'],
                customFunc: (source) => {
                    return '{"keywords":["tech","auto"]}';
                }
            }, {
                source: ['segment.com'],
                customFunc: (source) => {
                    return [{ id: "1", value: "seg1" }, { id: "2", value: "seg2" }];
                }
            }],
            "registerDelay": 3000
        },
        ....
    }
})

```

This will have no effect until you call the `registerSignalSources` API. This method must be called
**after** the `pbjs.setConfig` and `gpt.js` has loaded. See [API reference for `registerSignalSources`](/dev-docs/publisher-api-reference/registerSignalSources.html).

To check the signal Prebid.js will produce for a source, for example while debugging, use [`pbjs.getEncryptedEidsForSource()`](/dev-docs/publisher-api-reference/getEncryptedEidsForSource.html).

## Further Reading

* [Prebid.js Usersync](/dev-docs/publisher-api-reference/setConfig.html#setConfig-Configure-User-Syncing)
* [TCF ConsentManagement Module](/dev-docs/modules/consentManagementTcf.html)
