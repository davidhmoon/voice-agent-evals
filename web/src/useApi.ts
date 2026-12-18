// A small hook that loads JSON from the server for a page.
import { useEffect, useState } from "react";

export function useApi<Data>(path: string) {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let ignore = false; // set when the page moves on, so a late answer is dropped
    setData(undefined);
    setError(undefined);

    async function load() {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`The server answered with error ${response.status}.`);
      const json = await response.json();
      if (!ignore) setData(json);
    }
    load().catch((err: Error) => {
      if (!ignore) setError(err.message);
    });

    return () => {
      ignore = true;
    };
  }, [path]);

  return { data, error };
}
