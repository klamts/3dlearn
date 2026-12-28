import { ScenarioId } from '../../types/scenario';
import { BuiltScenarioScene, SceneBuildContext } from '../helpers';
import { buildBinturongScene } from './binturongScene';
import { buildBlackoutScene } from './blackoutScene';
import { buildBloomsTaxonomyScene } from './bloomsTaxonomyScene';
import { buildBridgeScene } from './bridgeScene';
import { buildChoirHarmonyScene } from './choirHarmonyScene';
import { buildClothesFoldedDrawerScene } from './clothesFoldedDrawerScene';
import { buildCloudUpScene } from './cloudUpScene';
import { buildCoastlineScene } from './coastlineScene';
import { buildCricketsScene } from './cricketsScene';
import { buildDoneThingsNeatlyScene } from './doneThingsNeatlyScene';
import { buildEbikeMotorToastScene } from './ebikeMotorToastScene';
import { buildFloodMudAreaScene } from './floodMudAreaScene';
import { buildFloodScene } from './floodScene';
import { buildFreezingWinterScene } from './freezingWinterScene';
import { buildHeatwaveWorkoutScene } from './heatwaveWorkoutScene';
import { buildHurricaneLandfallScene } from './hurricaneLandfallScene';
import { buildHurricaneTallahasseeScene } from './hurricaneTallahasseeScene';
import { buildKeepPlantsAliveWalkScene } from './keepPlantsAliveWalkScene';
import { buildLightningStrikeScene } from './lightningStrikeScene';
import { buildLowGradeFeverScene } from './lowGradeFeverScene';
import { buildNightStormScene } from './nightStormScene';
import { buildPileCleanClothesScene } from './pileCleanClothesScene';
import { buildPillowcaseRightSideOutScene } from './pillowcaseRightSideOutScene';
import { buildPilotSpeedAltitudeScene } from './pilotSpeedAltitudeScene';
import { buildRequestRetrieveNeatlyScene } from './requestRetrieveNeatlyScene';
import { buildSergerPulloutTrayScene } from './sergerPulloutTrayScene';
import { buildShoreVsCoastScene } from './shoreVsCoastScene';
import { buildSortOutMagicBugsScene } from './sortOutMagicBugsScene';
import { buildSortOutMessyDrawerScene } from './sortOutMessyDrawerScene';
import { buildSpicesAlphabeticallyScene } from './spicesAlphabeticallyScene';
import { buildSprint43SpeedScene } from './sprint43SpeedScene';
import { buildSurprisePartyChargeScene } from './surprisePartyChargeScene';
import { buildTieUpNeatlyScene } from './tieUpNeatlyScene';
import { buildTruckGarageFixedScene } from './truckGarageFixedScene';
import { buildUphillCyclingScene } from './uphillCyclingScene';
import { buildWaitInRainScene } from './waitInRainScene';
import { buildWavesBoatAshoreScene } from './wavesBoatAshoreScene';
import { buildWhatBeenUpToScene } from './whatBeenUpToScene';
import { buildWildfireScene } from './wildfireScene';

export type SceneFactory = (ctx: SceneBuildContext) => BuiltScenarioScene;

/**
 * Central scalable scene registry.
 * Adding a new 3D scenario only requires:
 * 1) Creating its builder module in src/three/scenes/
 * 2) Registering it here by ScenarioId
 * 3) Adding its bilingual metadata entry in src/data/scenarios.ts
 */
export const SCENE_REGISTRY: Record<ScenarioId, SceneFactory> = {
  flood: buildFloodScene,
  wildfire: buildWildfireScene,
  bridge: buildBridgeScene,
  blackout: buildBlackoutScene,
  coastline: buildCoastlineScene,
  binturong: buildBinturongScene,
  crickets: buildCricketsScene,
  night_storm: buildNightStormScene,
  cloud_up: buildCloudUpScene,
  wait_in_rain: buildWaitInRainScene,
  lightning_strike: buildLightningStrikeScene,
  hurricane_landfall: buildHurricaneLandfallScene,
  shore_vs_coast: buildShoreVsCoastScene,
  hurricane_tallahassee: buildHurricaneTallahasseeScene,
  freezing_winter: buildFreezingWinterScene,
  low_grade_fever: buildLowGradeFeverScene,
  choir_harmony: buildChoirHarmonyScene,
  flood_mud_area: buildFloodMudAreaScene,
  heatwave_workout: buildHeatwaveWorkoutScene,
  sprint_43_speed: buildSprint43SpeedScene,
  uphill_cycling_speed: buildUphillCyclingScene,
  pilot_speed_altitude: buildPilotSpeedAltitudeScene,
  ebike_motor_toast: buildEbikeMotorToastScene,
  waves_boat_ashore: buildWavesBoatAshoreScene,
  pillowcase_right_side_out: buildPillowcaseRightSideOutScene,
  surprise_party_charge: buildSurprisePartyChargeScene,
  what_have_you_been_up_to: buildWhatBeenUpToScene,
  keep_plants_alive_walk: buildKeepPlantsAliveWalkScene,
  serger_pullout_tray: buildSergerPulloutTrayScene,
  truck_at_garage_fixed: buildTruckGarageFixedScene,
  clothes_folded_drawer: buildClothesFoldedDrawerScene,
  sort_out_messy_drawer: buildSortOutMessyDrawerScene,
  sort_out_magic_bugs: buildSortOutMagicBugsScene,
  done_things_neatly: buildDoneThingsNeatlyScene,
  pile_clean_clothes: buildPileCleanClothesScene,
  request_retrieve_neatly: buildRequestRetrieveNeatlyScene,
  tie_up_neatly: buildTieUpNeatlyScene,
  spices_organized_alphabetically: buildSpicesAlphabeticallyScene,
  blooms_taxonomy: buildBloomsTaxonomyScene,
};
