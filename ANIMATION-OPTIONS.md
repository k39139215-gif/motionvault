# Animation saving options

For reusable code in your own React app, start by identifying the animation type.

- **CSS hover, transitions, loops:** MotionVault captures matching readable CSS and selected DOM. [CSS Scan](https://getcssscan.com/) is another option for HTML/CSS, hover and pseudo-class inspection/export.
- **Component export:** [DivMagic](https://divmagic.com/) offers component exports including React/HTML/CSS. Its export claims do not establish recovery of arbitrary JavaScript animations.
- **Inspect timing:** [Chrome DevTools Animations](https://developer.chrome.com/docs/devtools/css/animations) can inspect CSS animations/transitions, Web Animations and View Transitions. Custom requestAnimationFrame animation is outside its documented scope.
- **Lottie:** obtain the original permitted `.json`/`.lottie` asset, dependent images/fonts and appropriate player. MotionVault does not extract or convert Lottie.
- **GSAP / scroll scenes / canvas / WebGL:** use the original licensed source or reconstruct the animation. DOM and a screenshot do not expose complete state machines, physics or rendering code.
- **Video recording:** retains appearance for reference or video playback. It does not become editable hover/scroll code. A recording fallback is not implemented in MotionVault 0.1.0.

Official product/documentation pages were checked during the 2026-10-04 research pass. No subscriptions were purchased; pricing is intentionally omitted. Source licenses and asset permissions still apply.
