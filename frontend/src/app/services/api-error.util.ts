import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/insurance.models';

export interface ExtractedApiError {
  message: string;
  fieldErrors?: Record<string, string>;
}

export function extractApiError(err: unknown): ExtractedApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        message: 'Unable to reach the server. Please verify the backend service is running and try again.'
      };
    }

    const body = err.error;

    if (body && typeof body === 'object') {
      const apiError = body as ApiError;
      const fieldErrors =
        apiError.fieldErrors &&
        typeof apiError.fieldErrors === 'object' &&
        Object.keys(apiError.fieldErrors).length > 0
          ? apiError.fieldErrors
          : undefined;

      const message =
        apiError.message?.trim() ||
        (fieldErrors ? 'Please correct the highlighted validation errors.' : '') ||
        apiError.error?.trim() ||
        `Request failed with status ${err.status}.`;

      return fieldErrors ? { message, fieldErrors } : { message };
    }

    if (typeof body === 'string' && body.trim().length > 0) {
      return { message: body.trim() };
    }

    return {
      message: err.message || `Request failed with status ${err.status}.`
    };
  }

  if (err instanceof Error && err.message.trim().length > 0) {
    return { message: err.message.trim() };
  }

  return { message: 'An unexpected error occurred. Please try again.' };
}
