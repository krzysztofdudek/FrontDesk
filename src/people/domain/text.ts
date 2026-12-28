/** What stands beside an answer or words as their signature, as it is stored. Now the key is "none" and the proof is empty. */
export type Signed = { key: string; proof: { authenticatorData: string; clientDataJSON: string; signature: string } | Record<string, never>; session?: null | { public: string; from: string; until: string; signature: string } };
/** An answer as `docs/signed-answer.md`, part 1, spells it. */
export type Text = { form: string; desk: string; area: string | null; item: string; kind: string; print: string; pick: number | null; agreed: string | null; words: string | null; files: readonly { sha256: string; bytes: number; type: string; name: string; says: string | null }[]; person: string; key: string; at: string };
export type Proof = { text: Text; signed: Signed };
