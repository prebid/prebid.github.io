---
layout: userid
title: Anonymised ID
description: Anonymised ID User ID sub-module
useridmodule: anonymisedIdSystem
enable_download: false
bidRequestUserId: anonymisedId
eidsource: anonymised.io
example: '"01f6a483-86fa-406b-a7c2-45f6d4a89469"'
---

{: .alert.alert-warning :}
Anonymised has withdrawn the Anonymised ID sub-module. It no longer provides an ID and will be removed in Prebid.js 12.0. Remove `anonymisedIdSystem` from your build and `anonymisedId` from `userSync.userIds`.

The sub-module passed the identifier assigned by the [Anonymised Marketing Tag](https://support.anonymised.io/integrate/marketing-tag?t=LPukVCXzSIcRoal5jggyeg) to the bid stream under the EID source `anonymised.io`.

The [Anonymised RTD Provider](/dev-docs/modules/anonymisedRtdProvider.html) is not affected.

For questions, please contact an [Anonymised representative](mailto:support@anonymised.io).
