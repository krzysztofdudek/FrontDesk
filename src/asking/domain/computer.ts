/** What this computer was told about its desk, in its `computer.json`. */
export type Computer = {
  /** Where questions go. Null: this computer has no desk, and they stay in the chat. */
  server: { address: string; keyFile: string } | null;
  /** The name by which the desk knows this computer. */
  name: string | null;
  /** The private network that the policy of the page names. Without it this computer cannot compare the page. */
  network: string | null;
  /** The whole addresses of the pages on which a person's key may sign. They come from this file alone: a desk that was changed would name its own. Without one this computer can check no signature. */
  pages: readonly string[];
  /** The name by which every answer names the desk of this computer. Without it this computer can check no signature: another desk may have a question of the same number. */
  desk: string | null;
  /** The area to which the questions of this computer belong. The desk goes by its own settings: a computer never tells it another one. */
  area: string | null;
  /** How the titles of threads end that stay for good and have one successor, such as ` • Lead`. What stands before it is the project. Null: no thread here is a lead. */
  lasting: string | null;
  /** The whole title of the thread that coordinates the area, on the one computer where it works. It comes from this file alone: a desk that was changed could name any thread and read its talk. Null: this computer takes no words and brings no talk. */
  coordinator: string | null;
  /** Whether the page may talk with the threads of this computer. */
  talks: boolean;
  /** Whether the person's words from the page and through Maya are a yes here, for a client's systems and a text that goes out. It changes only what agents read. */
  yesEverywhere: boolean;
  /** The folder where this computer keeps copies of its desk. Null: it keeps none. */
  copies: string | null;
};
/** What is wrong with the file, and in which field; null when it is the file as a whole. */
export type Bad = { field: string | null; why: 'no-json' | 'no-object' | 'missing' | 'unknown-form' | 'no-address' | 'no-path' | 'no-name' | 'no-network-name' | 'no-pages' | 'not-alone' | 'no-desk-name' | 'no-area-name' | 'no-ending' | 'no-title' | 'no-folder' };
/** Where questions go from here. A file that is missing, one that is bad and one that cannot be opened are three things, and none passes for another. */
export type Where =
  | { is: 'desk'; computer: Computer & { server: NonNullable<Computer['server']> }; passedOver: readonly string[] }
  | { is: 'no-server'; passedOver: readonly string[] }
  | { is: 'no-file' }
  | { is: 'bad-file'; bad: Bad }
  | { is: 'closed-file' };
