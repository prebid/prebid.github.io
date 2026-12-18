---
layout: userid
title: Yahoo ConnectID
description: Yahoo ConnectID User ID sub-module
useridmodule: connectIdSystem
bidRequestUserId: connectId
eidsource: yahoo.com
example: {"connectId": "72d04af6..."}
---

Yahoo ConnectID is a person based ID and does not depend on 3rd party cookies. It enables ad tech platforms to recognize and match users consistently across the open web. Built on top of Yahoo's robust and proprietary ID Graph it delivers higher monetization while respecting user privacy via multiple controls.

Add support for Yahoo ConnectID to your Prebid.js package using:

```bash
gulp build --modules=userId,connectIdSystem
```

## Yahoo ConnectID Registration

A Yahoo-supplied publisher-specific pixel ID is required. Reach out to [connectid.support@yahooinc.com](mailto:connectid.support@yahooinc.com) for assistance with setup.

## Yahoo ConnectID Configuration

Note: Parameters are case-sensitive. ConnectID is the proper name of our product, however, when used in code it is spelled as connect**I**d. Follow the example in the table below.

{: .table .table-bordered .table-striped }

| Param under userSync.userIds[] | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| name | Required | String | The name of this module. | `"connectId"` |
| params | Required | Object | Container of all module params. | |
| params.pixelId | Required unless `endpoint` is set | Number or String | The Yahoo-supplied publisher-specific pixel ID. Used in the default endpoint URL (`https://ups.analytics.yahoo.com/ups/<pixelId>/fed`) and sent as the `pixelId` query parameter. | `"0000"` |
| params.endpoint | Required unless `pixelId` is set | String | ID endpoint URL. Replaces the default pixel URL; the query string is appended after a `?`. | `"https://example.com/ups/fed"` |
| params['1p'] | Optional | Boolean, Number or String | Flags the request as first-party. `1`, `'1'` or `true` sends `1p=1`; anything else, including omitting it, sends `1p=0`. | `true` |
| params.he | Optional | String | The SHA-256 hashed user email address which has been lowercased prior to hashing. | `"ed8ddbf5a171981db8ef938596ca297d5e3f84bcc280041c5880dba3baf9c1d4"` |
| params.puid | Optional | String | A domain-specific user identifier such as a first-party cookie. If not passed, a puid value will be auto-generated and stored in local and / or cookie storage. | `"ab9iibf5a231ii1db8ef911596ca297d5e3f84biii00041c5880dba3baf9c1da"` |

## Yahoo ConnectID Examples

```javascript
// [Sample #1]: Using a hashed email only.

pbjs.setConfig({
    userSync: {
        userIds: [{
            name: "connectId",
            params: {
              pixelId: "0000",
              he: "ed8ddbf5a171981db8ef938596ca297d5e3f84bcc280041c5880dba3baf9c1d4"
            }
        }]
    }
})
```

```javascript
// [Sample #2]: Neither a hashed email nor a publisher user identifier is passed.

pbjs.setConfig({
    userSync: {
        userIds: [{
            name: "connectId",
            params: {
              pixelId: "0000",
            }
        }]
    }
})
```

```javascript
// [Sample #3]: Using a hashed email and a publisher user identifier such as a first-party cookie.

pbjs.setConfig({
    userSync: {
        userIds: [{
            name: "connectId",
            params: {
              pixelId: "0000",
              he: "ed8ddbf5a171981db8ef938596ca297d5e3f84bcc280041c5880dba3baf9c1d4"
         puid: "ab9iibf5a231ii1db8ef911596ca297d5e3f84biii00041c580dba3baf9c1da"
            }
        }]
    }
})
```

## Implementation Verification

Follow the steps below to check that ConnectIDs are being successfully retrieved and included on ad requests.

1. Open a Prebid-enabled page on the website.
2. Open the browser console and enter pbjs.getUserIds().
3. Verify connectId is in the list.
   - If connectId is not in the list, the correct pixelId parameter is likely not being passed. Verify you are using the correct value provided by Yahoo. Reach out to [connectid.support@yahooinc.com](mailto:connectid.support@yahooinc.com) for assistance.
4. Verify that ConnectID is successfully included in the ad requests.
   - Go to the Network tab and search for an ad call event to any of the SSPs that you are using (e.g., “prebid-client”).
   - Navigate to the Payload tab. Check that yahoo.com is listed as a source in the user.ext.eids array.
5. Repeat steps 1-4 after an email is provided via login or some other mechanism used to collect user registration on the website.

## Honoring Privacy Choices

Yahoo ConnectID provides multiple mechanisms for users to manage their privacy choices. Users can manage their choices via [ConnectID Control Portal](http://connectid.yahoo.com), on the [Yahoo Privacy Dashboard](https://legal.yahoo.com/us/en/yahoo/privacy/dashboard/index.html) and [NAI’s Audience Matched Opt Out page](https://optout.networkadvertising.org/optout/email).  No further actions are required by Publishers as Yahoo will ensure that privacy choices selected by users via one of these methods are honored. We will automatically stop generating ConnectIDs for users who have opted-out.

When desired, additional privacy control can be provided to your users. Within your privacy policy or website privacy settings, Create an Easy Opt-in Opt-out Toggle for ConnectID.

Finally, ConnectID follows all global privacy laws (such as the CCPA) and industry frameworks (such as NAI, DAA and IAB). Yahoo will auto-detect most privacy signals present on the page (including those set by Prebid libraries) and not generate a ConnectID for users that have opted-out.

## Yahoo ConnectID Optional Parameters

Please note that the storage related parameters are optional. We recommend that you omit them, since ConnectID module is pre-configured with the most optimal storage parameters already.

{: .table .table-bordered .table-striped }

| Param under userSync.userIds[] | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| storage | Optional | Object | Defines where and for how long the results of the call to get a user ID will be stored. | |
| storage.type | Optional | String | Defines where the resolved user ID will be stored (either 'cookie' or 'html5' local storage). | `'cookie'` |
| storage.name | Optional | String | The name of the cookie or html5 local storage where the resolved user ID will be stored. | `'connectId'` |
| storage.expires | Optional | Integer | How long (in days) the user ID information will be stored. | `15` |
| storage.serverSet | Optional | Boolean | Set to `true` only when a first-party server re-sets the `connectId` cookie on your registrable domain, for example to give it a longer expiry than browsers allow cookies written from script. The module then doesn't write the `connectId` cookie again when it already holds the value the module would write, so the server's expiry stands; a new or changed ID is written as usual. The User ID module then keeps no copy of its own (and removes one stored earlier), so the module checks the ID on every page view and refreshes it on its own schedule. | `true` |

The module stores the ID as a JSON object under the `connectId` key, in a cookie on the site's registrable domain (for 365 days) and in localStorage; the object changes only when the ID is fetched. The time the ID was last used is stored separately, under `connectId_lastUsed`, in the same places, and is updated on every page view.

**Only enable `storage.serverSet` if a first-party server renews the `connectId` cookie.** Without it, the module rewrites the cookie on every page view, which restarts Safari's 7-day limit on cookies written from script; with it, an unchanged cookie keeps the expiry it was last given. When `storage` is set, the User ID module requires `storage.name` and `storage.type`.
