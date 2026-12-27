export const messageInput = {
  text: {
    trim: true,
    isString: {
      errorMessage: "Message must be string",
    },
    isLength: {
      options: {
        min: 2,
        max: 2000,
      },
      errorMessage: "the message must be between 2 to 2000 characters",
    },
  },
};
