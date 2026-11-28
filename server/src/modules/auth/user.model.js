
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { AUTH_CONFIG } from "../../config/auth.config.js";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      select: false,
      validate: {
        validator(value) {
          return (
            value.length >= AUTH_CONFIG.MIN_PASSWORD_LENGTH &&
            Buffer.byteLength(value, "utf8") <=
              AUTH_CONFIG.MAX_PASSWORD_BYTES
          );
        },
        message: "Invalid password length",
      },
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,

    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        return ret;
      },
    },
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(
    this.password,
    AUTH_CONFIG.PASSWORD_SALT_ROUNDS
  );
});

userSchema.methods.comparePassword = async function (
  candidatePassword
) {
  return bcrypt.compare(
    candidatePassword,
    this.password
  );
};

const User = mongoose.model("User", userSchema);

export default User;
