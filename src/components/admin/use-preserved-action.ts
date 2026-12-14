"use client";

import { type FormEvent, useActionState, useTransition } from "react";

/**
 * Seperti `useActionState`, namun pengiriman lewat `startTransition` mencegah React 19
 * memanggil `form.reset()` yang mengembalikan `<select>` ke opsi pertama setelah aksi selesai.
 */
export function usePreservedActionState<State>(
  action: (state: Awaited<State>, payload: FormData) => State | Promise<State>,
  initialState: Awaited<State>,
) {
  const [state, dispatch, actionPending] = useActionState(action, initialState);
  const [transitionPending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => {
      dispatch(formData);
    });
  }

  return [state, dispatch, onSubmit, actionPending || transitionPending] as const;
}
