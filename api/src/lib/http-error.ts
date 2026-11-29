export class HttpError extends Error {
  status: number;
  codigo?: string;

  // codigo sirve para que la app reconozca el error (por ejemplo LIMITE_PLAN)
  constructor(status: number, message: string, codigo?: string) {
    super(message);
    this.status = status;
    this.codigo = codigo;
  }
}
