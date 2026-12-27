export const adminInputSchema = {
  username: {
    isString: {
      errorMessage: "username must be String",
    },
    isLength: {
      max: 50,
      min: 6,
      errorMessage: "Username must be between 6 to 50 length",
    },
  },
  auth: {
    isString: {
      errorMessage: "auth must be String",
    },
    isLength: {
      max: 50,
      min: 6,
      errorMessage: "auth must be between 6 to 50 length",
    },
  },
  secret: {
    isString: {
      errorMessage: "secret must be String",
    },
    isLength: {
      max: 50,
      min: 6,
      errorMessage: "secret must be between 6 to 50 length",
    },
  },

  password: {
    isString: {
      errorMessage: "password must be String",
    },
    isLength: {
      max: 50,
      min: 6,
      errorMessage: "password must be between 6 to 50 length",
    },
  },
};
