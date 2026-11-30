import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      immutable: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100000,
    },

    sequence: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    status: {
      type: String,
      enum: ["completed", "stopped", "failed"],
      default: "completed",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

messageSchema.index(
  {
    conversationId: 1,
    sequence: 1,
  },
  {
    unique: true,
  }
);

messageSchema.index({
  userId: 1,
  conversationId: 1,
});

const Message = mongoose.model(
  "Message",
  messageSchema
);

export default Message;