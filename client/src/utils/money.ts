// formats kobo as naira
export function naira(kobo: number): string {
  return (
    'NGN ' +
    (kobo / 100).toLocaleString('en-NG', { maximumFractionDigits: 2 })
  );
}
