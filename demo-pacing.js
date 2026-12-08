(function(root){'use strict';
// HTML pitch pacing only. Prices, recipes, task conditions and rewards are unchanged.
const isBrowser=typeof document!=='undefined';
const pacing={cookScale:isBrowser?0.68:0.3,browserCookScale:0.68,renovate:0.9,opening:0.9,firstCookGuide:0.3,deliveryGuide:0.12,businessGuide:0.15,closeGuide:0.1,dispatch:0.2,arriveBase:isBrowser?0.95:0.65,arriveStagger:isBrowser?0.22:0.15,satisfaction:isBrowser?0.85:1.15,departure:isBrowser?0.95:0.35};
root.DEMO_PACING=Object.freeze(pacing);
if(typeof module!=='undefined')module.exports=root.DEMO_PACING;
})(globalThis);
