// Adventures saved before the new Guardian moves keep the Slime King in World 1.
import * as E from "../public/engine.mjs";
export const oldGuardians = E.guardians.map((pair, world) =>
  world ? pair : [pair[0], E.guardianById("slime")]
);
export const everyGuardian = [...E.guardians.flat(), E.guardianById("slime")];
