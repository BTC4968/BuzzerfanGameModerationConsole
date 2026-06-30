// Shape of the JSON body returned by the backend on 400/401/403/404/409/500.
// `error` carries the same text as `message`.
export interface ApiError {
  readonly message: string;
  readonly error: string;
}
