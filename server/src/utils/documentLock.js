const activeUsers = new Set();

export const acquireDocumentLock = (userId) => {
  const key = String(userId).toLowerCase();

  if (activeUsers.has(key)) {
    const error = new Error(
      "Another document operation is in progress"
    );

    error.statusCode = 409;

    throw error;
  }

  activeUsers.add(key);

  return () => {
    activeUsers.delete(key);
  };
};
