const path = require("path");
const base = require("../tailwind.config.js");
const R = path.resolve(__dirname, "..");
module.exports = { ...base, content: [R + "/components/**/*.{js,jsx}", R + "/app/**/*.{js,jsx}", __dirname + "/*.{js,jsx}"] };
