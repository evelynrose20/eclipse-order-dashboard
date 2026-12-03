// The persisted membership rank codes are intentionally unchanged.
// Garlean-era database titles are mapped to the current public Hydra names.
export const HYDRA_MEMBERSHIP_TITLES=Object.freeze({
 freshscales:'Petitioner',
 voidscales:'Nightsworn'
});
export const displayHydraRank=(title,code,track)=>track==='membership'
 ?(HYDRA_MEMBERSHIP_TITLES[code]||({Peregrinus:'Petitioner',Civis:'Nightsworn',Tiro:'Petitioner'})[title]||title)
 :title;
