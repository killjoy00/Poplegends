# Pop Legends animation direction (0.8)

Six alpha WebP sprites are derived from the approved expressive character sheet. Each keeps its recognizable silhouette, outfit, expression and accessories. In battle the sprite stands at the lower left, near the danger line. Motion uses 12 contiguous horizontal source bands, with upper-body flex and foot-relative transforms; each hero has a distinct rhythm, lean, casting effect and jump amplitude. The character panel uses the same sprite. A three-panel intro reveals the cast with staggered arrivals. Victory and defeat use a short full-body results sequence.

- Enter/aim/ready: subtle entrance, anticipation and an armed-shot ring.
- Shoot: fast recoil followed by settle; existing physics and projectile animation are unchanged.
- Match/miss: positive hop or restrained slump, followed by idle.
- Signature: distinct flame, snow, lightning, arrows, leaf or vortex effect along the lower action stage.
- Guardian: ten attack visual families (vine, slime, snow, breath, hammer, gears, gust, lightning, prism, vortex). Portrait stage shows entrance, impact, attack, and defeat motion.
- Cascades/overdrive: bounded sparks and rings, delayed by actual cell positions, and a short visual hold before the existing reward dialog. No artificial scores or rewards.
- Environments: restrained leaf, snow, ember, cloud and star motion. The existing illustrations and bubble sprites are unchanged.

The director is deterministic for a supplied visual clock; it is not serialized and cannot modify the simulation. Reduced motion returns idle poses and suppresses cinematic effects; CSS likewise honors the in-game and OS setting. Drawing loops are bounded, use cached images, and reuse the existing high-density canvas. Full skeletal rigs, custom multi-angle sprite frames, lip/eye animation, and physical device performance validation remain future work.
