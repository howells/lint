import { howellsJsPlugins } from "./boundaries.mjs";
import { ultraciteThree } from "./ultracite-js-plugins.mjs";

// For Three.js without React. Extend it after core; React and Next include it.
export default {
  ...ultraciteThree,
  jsPlugins: [...howellsJsPlugins, ...ultraciteThree.jsPlugins],
};
