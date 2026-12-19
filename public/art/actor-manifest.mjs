import { rigFull } from "./hero-rigs.mjs";
export const actorSprites = Object.freeze({
  tansy: {
    url: "./art/actors/tansy.webp",
    width: 288,
    height: 320,
    sha256: "270447cac3bbb314092fa634733534ee65c948346127aeb2f5f893c0cbcfa646",
  },
  rook: {
    url: "./art/actors/rook.webp",
    width: 289,
    height: 320,
    sha256: "7dba7291ff925e0ed411b21303f6856e34eb290b7f727be162eef04d3f47a392",
  },
  volt: {
    url: "./art/actors/volt.webp",
    width: 239,
    height: 309,
    sha256: "97e407339a0c6705ef9861c673b0ce544272893103795e9b506d4567d0bfff08",
  },
  moss: {
    url: "./art/actors/moss.webp",
    width: 224,
    height: 320,
    sha256: "ce287d24a08bfe635ebfcdfacbbb28778918c9ba09a5832ef965e1e5700b1d83",
  },
  ember: {
    url: "./art/actors/ember.webp",
    width: 277,
    height: 320,
    sha256: "33232ed62a90c2c51b89009f4fb2df343b4dd0f433b3a88dba333f4ba6dceb97",
  },
  lumi: {
    url: "./art/actors/lumi.webp",
    width: 206,
    height: 320,
    sha256: "5bbbde02951bd0bda3558d19ebdaa840ca8c5cd6272695358aa65981f8b1a515",
  },
  pip: {
    url: "./art/actors/pip.webp",
    width: 211,
    height: 320,
    sha256: "c2f52819022bf7658c43cc46bdfe92c413702e584944dcbe8c91f390b7ac67ea",
  },
  nyx: {
    url: "./art/actors/nyx.webp",
    width: 231,
    height: 320,
    sha256: "fe08b9f537bc56e2cdcd86c6ea6a8b5ea1b43e393855f48002360b766a6b21dd",
  },
});
export const actorURL = (id) => actorSprites[id]?.url;

// Use the same approved artwork in battle and non-battle character scenes.
export function setHeroScene(img, id) {
  const url = actorURL(id);
  if (url) {
    img.addEventListener(
      "error",
      () => {
        img.src = rigFull(id);
      },
      { once: true }
    );
    img.src = url;
  } else img.src = rigFull(id);
}
