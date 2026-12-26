/** Table — sunete scurte, generate în browser: lemn pe lemn, zaruri. */
(function () {
  'use strict';
  let ac;
  function knock(f, dur, gain, at) {
    const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const K = {
    move: () => knock(260, .07, .2), hit: () => { knock(180, .1, .28); knock(330, .06, .14, .05); }, off: () => knock(420, .08, .14),
    dice: () => { for (let i = 0; i < 6; i++) knock(700 + Math.random() * 900, .03, .07, i * .055 + Math.random() * .02); },
    good: () => { knock(660, .14, .1); knock(990, .2, .09, .1); }, bad: () => knock(150, .2, .16), end: () => [392, 494, 587, 784].forEach((f, i) => knock(f, .3, .1, i * .1)),
  };
  window.sfx = k => {
    if (!Store.settings.sound || !(navigator.userActivation ? navigator.userActivation.hasBeenActive : true)) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); K[k](); } catch { /* fără sunet */ }
  };
})();
