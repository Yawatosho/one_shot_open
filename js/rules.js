const Rules = (() => {
  const settings = {
    min: 240, max: 600, step: 4, margin: .08, great: .025, good: .085,
    timing: { lift: 380, spread: 1340, focus: 2300, pop: 2510, verdict: 2940 }
  };
  function question(random = Math.random) {
    const {min,max,step,margin} = settings;
    const total = min + Math.floor(random() * (1 + (max-min)/step)) * step;
    const inset = Math.max(2,Math.ceil(total*margin));
    const target = inset + Math.floor(random() * (total-2*inset+1));
    return {total,target};
  }
  // Only complete interior spreads. The covers are not numbered pages.
  function open({total,target}, ratio) {
    const left = Math.max(2,Math.min(total-2,2*Math.round(ratio * total / 2)));
    const right = left+1;
    const error = Math.max(left-target, target-right, 0);
    const rank = !error ? 'perfect' : error<=2 ? 'near' :
      error<=total*settings.great ? 'great' : error<=total*settings.good ? 'medium' : 'far';
    return {left,right,error,rank,nearest:target<=left ? left : right};
  }
  return {settings,question,open};
})();
if (typeof module !== 'undefined') module.exports=Rules;
