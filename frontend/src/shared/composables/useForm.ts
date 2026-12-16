import { reactive, ref } from 'vue';
import type { z } from 'zod';
import { fieldErrors, toMessage } from '@/shared/utils/errors';

/** Validates with a shared schema, then submits, showing both client and server errors. */
export function useForm<S extends z.ZodType>(
  schema: S,
  initial: z.output<S> & object,
  submit: (values: z.output<S>) => Promise<unknown>,
) {
  const values = reactive({ ...initial });
  const errors = ref<Record<string, string>>({});
  const formError = ref<string | null>(null);
  const submitting = ref(false);

  async function handleSubmit() {
    if (submitting.value) return false;
    errors.value = {};
    formError.value = null;

    const result = schema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.value[issue.path.join('.')] ??= issue.message;
      }
      return false;
    }

    submitting.value = true;
    try {
      await submit(result.data);
      return true;
    } catch (error) {
      errors.value = fieldErrors(error);
      if (Object.keys(errors.value).length === 0) formError.value = toMessage(error);
      return false;
    } finally {
      submitting.value = false;
    }
  }

  function reset() {
    Object.assign(values, initial);
    errors.value = {};
    formError.value = null;
  }

  return { values, errors, formError, submitting, handleSubmit, reset };
}
