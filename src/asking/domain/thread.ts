/** Whether another thread started this one. T3 says so in the name that it gives such a thread. */
export const isChild = (thread: string | null) => /(^|:)delegated-task:/.test(thread ?? '');
