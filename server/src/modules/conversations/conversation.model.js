 import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      default: "New Conversation",
      maxlength: 200,
    },

    mode: {
      type: String,
      enum: ["general", "coding", "writing"],
      default: "general",
    },

    memorySummary: {
      type: String,
      default: "",
      maxlength: 6000,
    },

    summarizedThroughSequence: {
      type: Number,
      default: 0,
      min: 0,
    },

    messageCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    nextSequence: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isInteger,
    },

    lastMessageAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

conversationSchema.index({
  userId: 1,
  updatedAt: -1,
});

const Conversation = mongoose.model(
  "Conversation",
  conversationSchema
);

export default Conversation;