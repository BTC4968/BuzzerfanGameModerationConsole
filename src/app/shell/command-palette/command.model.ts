export interface Command {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly group: string;
  readonly keywords?: readonly string[];
  readonly run: () => void;
}
