export type Sent = { headers: Readonly<Record<string, string>>; body: Uint8Array };
/** Why nobody heard the desk. `no such name`: nothing on the network of this computer has the name in its address. `unknown certificate`: somebody is there, and this computer cannot tell that it is the desk. 'could not ask': all else, most often a desk that is off. */
export type Unheard = 'no such name' | 'unknown certificate' | 'could not ask';
/** The desk of this computer, across the network. */
export type DeskLine = {
  /** Whether it is up, and what its clock shows. Anybody may ask that. Where nothing comes it is asked a second time, unless `once`. */
  health(once?: boolean): Promise<{ at: string } | Unheard>;
  /** Brings a signed call to one of the doors for computers. After 'could not ask' nobody knows whether it arrived. */
  send(door: string, sent: Sent): Promise<{ status: number; bytes: Uint8Array } | 'could not ask'>;
};
