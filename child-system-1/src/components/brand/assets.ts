const BASE = "https://media.base44.com/images/public/6b047a0ec47e0c574f31ab25/";

export const ASSETS = {
  hero: BASE + "60eb935f2834c7549ae3b27beb7522d8_generated_37b0e9be.png",
  portrait: BASE + "a59f82bac785fb69f1d923c34fad344b_generated_8f992b58.png",
  cream: BASE + "2336a7b8bdcc0670dd5f44b86f215f30_generated_da3533df.png",
  rose: BASE + "e27c3474db789a1fd9a877eeb4c3ea87_generated_840eeb23.png",
  black: BASE + "3282c8dbd5578a31ad7ffb1d0b146d27_generated_a6ae590c.png",
  brown: BASE + "29191a06c2c3eb94c9b8a320255fe546_generated_ff6ab1e7.png",
  clothing: BASE + "60923634bcff705ba35c3a5cbbe40497_generated_131af813.png",
  skincare: BASE + "c011f4af3f336d3439bba342b40039a9_generated_87ce18fc.png",
};

export const LEATHERS = [
  { id: "cream", label: "Cream", swatch: "#FEF5EE", image: ASSETS.cream },
  { id: "rose", label: "Rose", swatch: "#E7A7A7", image: ASSETS.rose },
  { id: "black", label: "Black", swatch: "#2A211F", image: ASSETS.black },
  { id: "brown", label: "Brown", swatch: "#5A3A2A", image: ASSETS.brown },
];

export const CHARMS = [
  { id: "leaf", label: "Silver leaf" },
  { id: "shell", label: "Shell cluster" },
  { id: "loop", label: "Leather loop" },
  { id: "star", label: "Brass star" },
];
