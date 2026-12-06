export class UnauthorizedError extends Error {
  readonly statusCode = 401;

  constructor(message = "Autenticação obrigatória.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  readonly statusCode = 403;

  constructor(message = "Acesso negado.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class AppDomainError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(code: string, message: string, statusCode = 400) {
    super(message);
    this.name = "AppDomainError";
    this.code = code;
    this.statusCode = statusCode;
  }
}
