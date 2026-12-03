/* Déclarations minimales des modules hôtes UXP (fournis par Photoshop à l'exécution). */
declare module 'photoshop' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ps: any;
  export = ps;
}
declare module 'uxp' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const uxp: any;
  export = uxp;
}
declare function require(name: 'photoshop' | 'uxp' | 'os'): any; // eslint-disable-line @typescript-eslint/no-explicit-any
