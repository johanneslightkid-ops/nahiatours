import React from 'react';

/**
 * The painted animals, leaves and suns of the old design, retired.
 *
 * N&I Transport is a grown-up, photograph-led site: nothing here draws any
 * more. The names stay exported so every page that still places one keeps
 * compiling; each renders nothing. Delete a call site whenever its file is
 * next touched.
 */

export const INK = '#0B1F3A';

export interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Retired: React.FC<IllustrationProps & Record<string, any>> = () => null;

export const MonsteraLeaf = Retired;
export const PalmFrond = Retired;
export const Fern = Retired;
export const BananaLeaf = Retired;
export const Heliconia = Retired;
export const Hibiscus = Retired;
export const Pineapple = Retired;
export const Cocktail = Retired;
export const Sailboat = Retired;
export const Conch = Retired;
export const Starfish = Retired;
export const FoamLine = Retired;
export const WaveBand = Retired;
export const SunBurst = Retired;
export const Cloud = Retired;
export const PalmTree = Retired;
export const Parrot = Retired;
export const Toucan = Retired;
export const Hummingbird = Retired;
export const Frigatebird = Retired;
export const Birds = Retired;
export const Flamingo = Retired;
export const Pelican = Retired;
export const ParrotFish = Retired;
export const AngelFish = Retired;
export const Fish = Retired;
export const SeaTurtle = Retired;
export const Humpback = Retired;
export const EagleRay = Retired;
export const Seahorse = Retired;
export const Coral = Retired;
export const SeaFan = Retired;
export const Seaweed = Retired;
export const Bubbles = Retired;

export default {
  MonsteraLeaf,
  PalmFrond,
  Fern,
  BananaLeaf,
  Heliconia,
  Hibiscus,
  Pineapple,
  Cocktail,
  Sailboat,
  Conch,
  Starfish,
  FoamLine,
  WaveBand,
  SunBurst,
  Cloud,
  PalmTree,
  Parrot,
  Toucan,
  Hummingbird,
  Frigatebird,
  Birds,
  Flamingo,
  Pelican,
  ParrotFish,
  AngelFish,
  Fish,
  SeaTurtle,
  Humpback,
  EagleRay,
  Seahorse,
  Coral,
  SeaFan,
  Seaweed,
  Bubbles,
};
