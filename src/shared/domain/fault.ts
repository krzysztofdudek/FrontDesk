/** What only a defect can cause. Nobody catches it but the door. */
export const fault = (what: string) => Object.assign(new Error(what), { name: 'Fault' });
