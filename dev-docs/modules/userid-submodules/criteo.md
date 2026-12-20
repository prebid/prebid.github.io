---
layout: userid
title: Criteo ID for Exchanges
description: Criteo ID for Exchanges User ID sub-module
useridmodule: criteoIdSystem
bidRequestUserId: criteoId
eidsource: criteo.com
example: '"1111"'
---


Criteo is the leading advertising platform for the Open Internet. The Criteo ID for Exchanges module enables publishers to access Criteo’s unique demand - more than 20.000 advertisers & brands -  to monetize their exchange inventory with an optimal take rate across all browsing environments.
Note that direct access to that demand is also available through [Criteo Direct Bidder](https://www.criteo.com/products/criteo-direct-bidder/), in which case this module is unnecessary.

The Criteo privacy policy is at [www.criteo.com/privacy/](https://www.criteo.com/privacy/).

Add it to your Prebid.js package with:

```bash
gulp build --modules=criteoIdSystem
```

## Criteo ID Configuration

The Criteo ID module does not require any configuration parameters. It should work as-is provided that bidders use it in their adapters.

{: .alert.alert-info :}
NOTE: For optimal performance, the Criteo Id module should be called at every opportunity. It embeds its own optimal caching mechanism. It's best not to use `params.storage` with this module as it may only lower the performances. If you are using multiple id systems, however, you may use it for the other id systems that supports it.

## Criteo ID Example

```javascript
pbjs.setConfig({
    userSync: {
        userIds: [{
            name: "criteo",
        }]
    }
});
```

## Keeping the Criteo cookies server-set

The module stores the Criteo ID in `cto_bidid` and Criteo's bundle in `cto_bundle`, as cookies on the site's registrable domain (for 390 days) and in localStorage, and rewrites them whenever Criteo returns them. If a first-party server re-sets these cookies, for example to give them a longer expiry than browsers allow cookies written from script, set `storage.serverSet`:

{: .table .table-bordered .table-striped }

| Param under userSync.userIds[] | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| storage.serverSet | Optional | Boolean | Set to `true` only when a first-party server re-sets the `cto_bidid` and `cto_bundle` cookies on your registrable domain. The module then doesn't write a cookie again when it already holds the value the module would write, so the server's expiry stands; a new or changed value is written as usual, a missing ID is still deleted, and localStorage is written as usual. The User ID module then keeps no copy of its own (and removes one stored earlier), so the module still calls Criteo on every page view. | `true` |
| storage.name | Required with `storage` | String | The User ID module requires it whenever `storage` is set. Use a name the module doesn't store itself, such as `"criteoId"`. | `"criteoId"` |
| storage.type | Required with `storage` | String | `"cookie"` or `"html5"` limits where the module stores `cto_bidid` and `cto_bundle`; `"cookie&html5"` uses both. | `"cookie&html5"` |

```javascript
pbjs.setConfig({
    userSync: {
        userIds: [{
            name: "criteo",
            storage: { type: "cookie&html5", name: "criteoId", serverSet: true }
        }]
    }
});
```

{: .alert.alert-warning :}
Only enable `storage.serverSet` if a first-party server renews `cto_bidid` and `cto_bundle`. Without it, the module rewrites the cookies whenever Criteo returns them, which restarts Safari's 7-day limit on cookies written from script; with it, an unchanged cookie keeps the expiry it was last given. It helps only while Criteo returns the same values the browser sent.
