export class HttpError extends Error {
  public status: number;
  constructor(status: number, message?: string) {
    super(message || 'Error');
    this.status = status;
    this.name = 'HttpError';
  }
}

export function isHttpError(err: unknown): err is HttpError {
  return !!err && typeof err === 'object' && 'status' in (err as any) && typeof (err as any).status === 'number';
}
