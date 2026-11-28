
import "dotenv/config";

import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { validateAuthConfig } from "./config/auth.config.js";
import User from "./modules/auth/user.model.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    validateAuthConfig();

    await connectDatabase();

    await User.init();

    console.log("User model initialized successfully");

    app.listen(PORT, () => {
      console.log(
        `Nexus AI server running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
};

startServer();
