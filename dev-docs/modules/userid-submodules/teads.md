---
layout: userid
title: Teads ID
description: Teads ID User ID sub-module
useridmodule: teadsIdSystem
pbjs_version_notes: please avoid using v7.20.0 and v7.21.0
bidRequestUserId: teadsId
eidsource: teads.com
example: '"1111"'
---


The Teads ID is a first-party identifier designed for publishers using the Teads adapter. For more information please contact [innov-ssp@teads.com](mailto:innov-ssp@teads.com)

## Teads ID Configuration

First, add the Teads ID module to your Prebid.js build:

```shell
gulp build --modules=userId,teadsIdSystem
```

Then configure the teadsId in your `userSync` configuration.  

{: .table .table-bordered .table-striped }

| Param under userSync.userIds[] | Scope | Type | Description | Example |
| --- | --- | --- | --- | --- |
| name | Required | String | `"teadsId"` | `"teadsId"` |
| params | Required | Object | Details for Teads initialization. | |
| params.pubId | Required | Number | Teads Publisher Id provided by Teads | 1234 |
| storage.serverSet | Optional | Boolean | Set to `true` only when a first-party server re-sets the `_tfpvi` cookie on your site's host, for example to give it a longer expiry than browsers allow cookies written from script. The module then doesn't write `_tfpvi` again when it already holds the ID Teads returns, so the server's expiry stands; a new or changed ID is written as usual, and the cookie is still deleted when Teads returns no ID. The User ID module then keeps no copy of its own (and removes one stored earlier), so the module still asks Teads on every page view. When `storage` is set, the User ID module also requires `storage.name` (use a name the module doesn't store itself, such as `"teadsId"`) and `storage.type`. | `true` |

Replace the `pubId` value by your Publisher Teads Id that you will find in TODO

## Teads ID Example

```javascript
pbjs.setConfig({
    userSync: {
        userIds: [{
            name: 'teadsId',
            params: {
                pubId: 1234
            }
        }]
    }
});
```

This will add a `userId.teadsId` property to all bidRequests. This will be read by the Teads bid adapter, and any other adapters that support EIDs:

```javascript
{
  teadsId: '2e3a00de-3800-11ed-a261-0242ac120002'
}
```

## Teads ID storage

The module stores the ID itself in the `_tfpvi` cookie, host-only, for 365 days, and rewrites it whenever Teads returns an ID.

{: .alert.alert-warning :}
Only enable `storage.serverSet` if a first-party server renews `_tfpvi`. Without it, the module rewrites the cookie on every page view, which restarts Safari's 7-day limit on cookies written from script; with it, an unchanged cookie keeps the expiry it was last given.
