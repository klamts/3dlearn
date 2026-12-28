export type ScenarioId =
  | 'flood'
  | 'wildfire'
  | 'bridge'
  | 'blackout'
  | 'coastline'
  | 'binturong'
  | 'crickets'
  | 'night_storm'
  | 'cloud_up'
  | 'wait_in_rain'
  | 'lightning_strike'
  | 'hurricane_landfall'
  | 'shore_vs_coast'
  | 'hurricane_tallahassee'
  | 'freezing_winter'
  | 'low_grade_fever'
  | 'choir_harmony'
  | 'flood_mud_area'
  | 'heatwave_workout'
  | 'sprint_43_speed'
  | 'uphill_cycling_speed'
  | 'pilot_speed_altitude'
  | 'ebike_motor_toast'
  | 'waves_boat_ashore'
  | 'pillowcase_right_side_out'
  | 'surprise_party_charge'
  | 'what_have_you_been_up_to'
  | 'keep_plants_alive_walk'
  | 'serger_pullout_tray'
  | 'truck_at_garage_fixed'
  | 'clothes_folded_drawer'
  | 'sort_out_messy_drawer'
  | 'sort_out_magic_bugs'
  | 'done_things_neatly'
  | 'pile_clean_clothes'
  | 'request_retrieve_neatly'
  | 'tie_up_neatly'
  | 'spices_organized_alphabetically'
  | 'blooms_taxonomy';

export type ScenarioCategory = 'nature' | 'incident' | 'journey';

export type CefrLevel = 'A2' | 'B1' | 'B2';

export type LearningMode = 'explore' | 'vocab' | 'hunt' | 'quiz';

export interface VocabItem {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  /** Optional hint shown in 3D Object Hunt mode */
  huntHintVi: string;
  /** Camera position to smoothly focus when inspecting this item */
  focusPos?: [number, number, number];
  /** Camera target to smoothly look at when inspecting this item */
  focusTarget?: [number, number, number];
}

export interface TimelinePhase {
  id: string;
  /** Start progress 0..1 */
  start: number;
  /** End progress 0..1 */
  end: number;
  labelVi: string;
  captionEn: string;
  captionVi: string;
}

export interface FillBlankQuestion {
  sentenceParts: [string, string];
  answer: string;
  options: string[];
  explanationVi: string;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  orderLabel: string;
  titleVi: string;
  category: ScenarioCategory;
  level: CefrLevel;
  /** Shared target verb/word linking multiple scenarios (e.g. "recede") */
  focusWord: string;
  focusWordVi: string;
  sentenceEn: string;
  sentenceVi: string;
  grammarPattern: string;
  grammarNoteVi: string;
  defaultProgress: number;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  /** Word tokens highlighted inside the main sentence */
  keyWords: { word: string; vocabId?: string; glossVi: string }[];
  phases: TimelinePhase[];
  vocab: VocabItem[];
  /** Scrambled sentence builder tokens */
  builderWords: string[];
  fillBlank: FillBlankQuestion;
}

export interface ProgressState {
  xp: number;
  streak: number;
  discoveredVocab: Record<string, string[]>; // scenarioId -> vocabIds[]
  huntCompleted: Record<string, string[]>; // scenarioId -> vocabIds[]
  quizCompleted: Record<string, boolean>; // scenarioId -> completed builder/fill
  bookmarkedIds: string[]; // saved/pinned scenario IDs
}
