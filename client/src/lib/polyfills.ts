/**
 * Safari 17.0-17.3 (and older browsers) do not ship Promise.withResolvers,
 * which pdf.js 4.x uses. Adding it here keeps PDF import working on the
 * oldest macOS we support (14.0).
 */
type Resolver<T> = {
  promise: Promise<T>;
  resolve: (value: T | PromiseLike<T>) => void;
  reject: (reason?: unknown) => void;
};

const promiseCtor = Promise as unknown as {
  withResolvers?: <T>() => Resolver<T>;
};

if (typeof promiseCtor.withResolvers !== "function") {
  promiseCtor.withResolvers = function withResolvers<T>(): Resolver<T> {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

export {};
