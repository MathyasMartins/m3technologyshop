/** Erro de negócio com status HTTP; a mensagem é segura para exibir ao cliente. */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (message: string) => new AppError(400, message);
export const unauthorized = (message = "Autenticação necessária.") => new AppError(401, message);
export const forbidden = (message = "Acesso negado.") => new AppError(403, message);
export const notFound = (message = "Recurso não encontrado.") => new AppError(404, message);
export const conflict = (message: string) => new AppError(409, message);
