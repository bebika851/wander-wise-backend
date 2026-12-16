export class unauthorizedError extends Error {
  constructor(message = "you are not authorized to access the resource") {
    super(message);
    this.name = "unauthorizedError";
    this.statusCode = 401;
  }
}

//export default NotFoundError;
