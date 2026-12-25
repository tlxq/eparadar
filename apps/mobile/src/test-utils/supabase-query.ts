export type QueryResult = { data?: unknown; error: unknown; count?: number | null };

const CHAIN = [
  'select',
  'insert',
  'delete',
  'order',
  'range',
  'limit',
  'gt',
  'or',
  'eq',
  'in',
  'single',
  'maybeSingle',
];

export function fakeQuery(result: QueryResult) {
  const builder: Record<string, unknown> = {
    then: (resolve: (value: QueryResult) => unknown) => resolve(result),
  };
  for (const name of CHAIN) builder[name] = () => builder;
  return builder;
}
