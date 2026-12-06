// Branch & active entity state selectors
import { SUPERCLUSTERS, LOCAL_GROUP_GALAXIES, VIRGO_CLUSTER_GALAXIES, NEARBY_STARS_NEBULAE, SOLAR_SYSTEM_DATA, EARTH_SITES } from './data.js';

export function getActiveSupercluster(state) {
  return SUPERCLUSTERS[state.branch.sc] || SUPERCLUSTERS[0];
}
export function isLaniakeaBranch(state) {
  return state.branch.sc === 0;
}
export function isMilkyWayBranch(state) {
  return isLaniakeaBranch(state) && state.branch.localGal === 0;
}
export function getActiveLocalGalaxy(state) {
  if (isLaniakeaBranch(state)) return LOCAL_GROUP_GALAXIES[state.branch.localGal] || LOCAL_GROUP_GALAXIES[0];
  if (state.branch.sc === 1) return VIRGO_CLUSTER_GALAXIES[state.branch.localGal] || VIRGO_CLUSTER_GALAXIES[0];
  return null;
}
export function getBlackHoleType(state) {
  if (isMilkyWayBranch(state) && state.branch.galCore === 3) return 'sgra';
  if (state.branch.sc === 1 && state.branch.localGal === 0 && state.branch.galCore === 0) return 'm87';
  if (state.branch.sc === 4 && state.branch.galCore === 0) return 'ngc4889';
  return null;
}
export function isBlackHoleBranch(state) {
  return getBlackHoleType(state) !== null;
}
export function getActiveNearbyStar(state) {
  if (!isMilkyWayBranch(state) || state.branch.galCore !== 0) return null;
  return NEARBY_STARS_NEBULAE[state.branch.star] || NEARBY_STARS_NEBULAE[0];
}
export function isSolarSystemBranch(state) {
  return isMilkyWayBranch(state) && state.branch.galCore === 0 && state.branch.star === 0;
}
export function getActiveSolarPlanet(state) {
  return isSolarSystemBranch(state) ? (SOLAR_SYSTEM_DATA[state.branch.planet] || SOLAR_SYSTEM_DATA[0]) : null;
}
export function isRealEarthBranch(state) {
  return isSolarSystemBranch(state) && state.branch.planet === 0;
}
export function getActiveEarthSite(state) {
  return isRealEarthBranch(state) ? (EARTH_SITES[state.branch.site] || EARTH_SITES[0]) : null;
}
export function isRealTaiwanBranch(state) {
  return isRealEarthBranch(state) && state.branch.site === 0;
}
export function isWorldWonderBranch(state) {
  return isRealEarthBranch(state) && state.branch.site >= 1 && state.branch.site < EARTH_SITES.length;
}
