export const productInputSchema = {
  title: {
    isString: {
      errorMessage: "title must be string",
    },
  },
  description: {
    isString: {
      errorMessage: "description must be string value",
    },
    isLength: {
      errorMessage: "Description must be between 10 to 200 charcters long",
      min: 10,
      max: 200,
    },
  },
};
