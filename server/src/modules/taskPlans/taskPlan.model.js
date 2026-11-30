import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },

  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000,
  },

  priority: {
    type: String,
    enum: ["low", "medium", "high"],
    required: true,
  },

  estimatedMinutes: {
    type: Number,
    required: true,
    min: 1,
    max: 1440,
    validate: Number.isInteger,
  },

  completed: {
    type: Boolean,
    default: false,
  },

  completedAt: {
    type: Date,
    default: null,
  },
});

const taskPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    goal: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    tasks: {
      type: [taskSchema],
      required: true,
      validate: {
        validator: (tasks) =>
          tasks.length >= 1 && tasks.length <= 15,

        message: "A plan must contain 1 to 15 tasks",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

taskPlanSchema.index({
  userId: 1,
  updatedAt: -1,
});

const TaskPlan = mongoose.model(
  "TaskPlan",
  taskPlanSchema
);

export default TaskPlan;