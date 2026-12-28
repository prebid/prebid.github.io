window.pbjs = window.pbjs || { que: [] };
pbjs.que.push(() => {
    pbjs.setConfig({
       debugging: {
           enabled: true,
           // Every bid request gets the test creative, whichever bidder and params the example uses.
           intercept: [{
               when: {},
               then: {
                     ad: '<html><body><img src="https://files.prebid.org/creatives/prebid300x250.png" width="300" height="250" /></body></html>'
               }
           }]
       }
    })
 })