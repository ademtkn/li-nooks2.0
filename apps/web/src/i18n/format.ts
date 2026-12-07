export type Params = Record<string, string | number>;

/** `{name}` yer tutucularını doldurur; verilmeyen yer tutucu olduğu gibi kalır. */
export const format = (message: string, params?: Params): string =>
  params
    ? message.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match))
    : message;
