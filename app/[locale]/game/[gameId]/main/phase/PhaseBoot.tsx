"use client";

import BeamTrace from "../../../../../../src/components/BeamTrace/BeamTrace";

// TV only: on a phase change the screen goes dark, the beam traces every
// window frame of the new phase in its own colour, then the content fades up
// as the traced lines decay.
export default function PhaseBoot() {
  return <BeamTrace targets=".nf" shade />;
}
