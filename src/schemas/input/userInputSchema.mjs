export const userInputSchema = {
  username: {
    trim: true,
    isString: { errorMessage: "username Must be string value" },

    isLength: {
      options: { min: 5, max: 20 },
      errorMessage: "username must be between 5 to 20 character",
    },
  },
  password: {
    isString: { errorMessage: "Password must be string" },
    isLength: {
      options: { min: 6, max: 100 },
      errorMessage: "Password must be of 6 to 100 length",
    },
  },
  email: {
    isEmail: {
      errorMessage: "This must be a valid email Address",
    },
  },
};
