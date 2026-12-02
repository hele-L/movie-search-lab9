/* ======================================================
    Lab 10 - watchlistItem.js starter
====================================================== */

const mongoose = require("mongoose");

const watchlistItemSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    imdbID: {
      type: String,
      required: true
    },
    Title: {
      type: String,
      required: true,
      trim: true
    },
    Year: {
      type: String,
      default: ""
    },
    Type: {
      type: String,
      default: "movie"
    },
    Poster: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

watchlistItemSchema.index({ username: 1, imdbID: 1 }, { unique: true });

module.exports = mongoose.model("WatchlistItem", watchlistItemSchema);