import {
  AddressType,
  PhantomProvider,
  useAccounts,
  useConnect,
  useDisconnect,
  useSolana,
} from '@phantom/react-native-sdk';
import { Transaction } from '@solana/web3.js';
import type { ReactNode } from 'react';
import { PHANTOM_APP_ID } from '@/lib/wallet';

export type Account = 'google' | 'apple';

export const canConnect = true;

/** Sits around the whole app, because Phantom opens a browser and comes back. */
export const WalletProvider = ({ children }: { children: ReactNode }) => (
  <PhantomProvider
    config={{
      providers: ['google', 'apple'],
      appId: PHANTOM_APP_ID,
      scheme: 'getstaked',
      addressTypes: [AddressType.solana],
      authOptions: { redirectUrl: 'getstaked://phantom-auth-callback' },
    }}
    appName="Get Staked"
  >
    {children}
  </PhantomProvider>
);

export function usePhantomWallet() {
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();
  const { isConnected, addresses } = useAccounts();
  const { solana } = useSolana();
  const open = isConnected ? addresses.find((one) => one.addressType === AddressType.solana) : undefined;
  return {
    /** The wallet Phantom has open on this phone, if any. */
    address: open?.address ?? null,
    /** Opens Phantom and gives back the wallet's address. */
    connect: async (account: Account): Promise<string> => {
      // The kit stays connected on this phone even when somebody else logs in.
      if (isConnected) await disconnect();
      const { addresses } = await connect({ provider: account });
      const found = addresses.find((one) => one.addressType === AddressType.solana);
      if (!found) throw new Error('Phantom sent no Solana address');
      return found.address;
    },
    /** Asks Phantom to approve and send a transaction. Test network only. */
    send: async (transaction: string): Promise<void> => {
      // Phantom starts on the real network. If it can't be switched, nothing is sent at all.
      const devnet = solana as unknown as { switchNetwork?: (network: 'devnet') => Promise<void> };
      if (!devnet.switchNetwork) throw new Error('Phantom can’t use the test network');
      await devnet.switchNetwork('devnet');
      await solana.signAndSendTransaction(Transaction.from(Buffer.from(transaction, 'base64')));
    },
    disconnect: async () => {
      if (isConnected) await disconnect();
    },
  };
}
