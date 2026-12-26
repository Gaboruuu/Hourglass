/**
 * ImageManager.ts
 * Centralized manager for importing and accessing image assets.
 */

const images = {
  // logo: require("./logo.png"),
  // background: require("./background.jpg"),
  // icon: require("./icon.png"),

  // Permanent Event Images
  "elysia_realm.webp": require("@/assets/permanent/elysia_realm.webp"),
  "spiral_abyss.webp": require("@/assets/permanent/spiral_abyss.webp"),
  "imaginarium_theater.webp": require("@/assets/permanent/imaginarium_theater.webp"),
  "tower_of_adversity.webp": require("@/assets/permanent/tower_of_adversity.webp"),
  "shiyu_defense.webp": require("@/assets/permanent/shiyu_defense.webp"),
  "whimpering_wastes.webp": require("@/assets/permanent/whimpering_wastes.webp"),
  "superstring_dimension.webp": require("@/assets/permanent/superstring_dimension.webp"),
  "memory_of_chaos.webp": require("@/assets/permanent/memory_of_chaos.webp"),
  "pure_fiction.webp": require("@/assets/permanent/pure_fiction.webp"),
  "apocalyptic_shadow.webp": require("@/assets/permanent/apocalyptic_shadow.webp"),
  "anomaly_arbitration.webp": require("@/assets/permanent/anomaly_arbitration.webp"),

  //Event Images
  // "zenless_bg.webp": require("@/assets/events/zenless_bg.webp"),
  "placeholder.webp": require("@/assets/events/placeholder.webp"),

  // Main Events
  "hsr_main_1.webp": require("@/assets/events/hsr_main_1.webp"),
  // "hsr_main_2.webp": require("@/assets/events/hsr_main_2.webp"),
  // "hsr_main_3.webp": require("@/assets/events/hsr_main_3.webp"),
  "hi3_main_1.webp": require("@/assets/events/hi3_main_1.webp"),
  // "hi3_main_2.webp": require("@/assets/events/hi3_main_2.webp"),
  // "hi3_main_3.webp": require("@/assets/events/hi3_main_3.webp"),
  "zzz_main_1.webp": require("@/assets/events/zzz_main_1.webp"),
  // "zzz_main_2.webp": require("@/assets/events/zzz_main_2.webp"),
  // "zzz_main_3.webp": require("@/assets/events/zzz_main_3.webp"),
  "pgr_main_1.webp": require("@/assets/events/pgr_main_1.webp"),
  // "pgr_main_2.webp": require("@/assets/events/pgr_main_2.webp"),
  // "pgr_main_3.webp": require("@/assets/events/pgr_main_3.webp"),
  "gi_main_1.webp": require("@/assets/events/gi_main_1.webp"),
  // "gi_main_2.webp": require("@/assets/events/gi_main_2.webp"),
  // "gi_main_3.webp": require("@/assets/events/gi_main_3.webp"),
  "wuwa_main_1.webp": require("@/assets/events/wuwa_main_1.webp"),
  // "wuwa_main_2.webp": require("@/assets/events/wuwa_main_2.webp"),
  // "wuwa_main_3.webp": require("@/assets/events/wuwa_main_3.webp"),

  // // Side Events
  "hsr_side_1.webp": require("@/assets/events/hsr_side_1.webp"),
  // "hsr_side_2.webp": require("@/assets/events/hsr_side_2.webp"),
  // "hsr_side_3.webp": require("@/assets/events/hsr_side_3.webp"),
  "hi3_side_1.webp": require("@/assets/events/hi3_side_1.webp"),
  // "hi3_side_2.webp": require("@/assets/events/hi3_side_2.webp"),
  // "hi3_side_3.webp": require("@/assets/events/hi3_side_3.webp"),
  "zzz_side_1.webp": require("@/assets/events/zzz_side_1.webp"),
  // "zzz_side_2.webp": require("@/assets/events/zzz_side_2.webp"),
  // "zzz_side_3.webp": require("@/assets/events/zzz_side_3.webp"),
  "pgr_side_1.webp": require("@/assets/events/pgr_side_1.webp"),
  // "pgr_side_2.webp": require("@/assets/events/pgr_side_2.webp"),
  // "pgr_side_3.webp": require("@/assets/events/pgr_side_3.webp"),
  "gi_side_1.webp": require("@/assets/events/gi_side_1.webp"),
  // "gi_side_2.webp": require("@/assets/events/gi_side_2.webp"),
  // "gi_side_3.webp": require("@/assets/events/gi_side_3.webp"),
  "wuwa_side_1.webp": require("@/assets/events/wuwa_side_1.webp"),
  // "wuwa_side_2.webp": require("@/assets/events/wuwa_side_2.webp"),
  // "wuwa_side_3.webp": require("@/assets/events/wuwa_side_3.webp"),
};

export default images;
