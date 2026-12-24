import type { ReactNode } from 'react';

export type Account = 'google' | 'apple';

// Phantom's kit only runs on a phone. The web preview gets this stand-in.
export const canConnect = false;

export const WalletProvider = ({ children }: { children: ReactNode }) => children;

export function usePhantomWallet() {
  return {
    /** The wallet Phantom has open on this phone, if any. */
    address: null as string | null,
    connect: async (_account: Account): Promise<string> => {
      throw new Error('Phantom only connects on a phone');
    },
    disconnect: async () => {},
    send: async (_transaction: string): Promise<void> => {
      throw new Error('Phantom only sends from a phone');
    },
  };
}
