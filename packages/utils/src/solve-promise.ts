/** Go-style result tuple: const [err, data] = await solvePromise(p) */
export const solvePromise = async <T, E = Error>(
  promise: Promise<T>,
): Promise<[E, undefined] | [null, T]> => {
  try {
    return [null, await promise];
  } catch (error) {
    return [error as E, undefined];
  }
};
