import { gasCall } from './gasRpc';
import type { RpcContracts, RpcName } from './rpcContracts';

export function callRpc<K extends RpcName>(name: K, ...args: RpcContracts[K]['args']): Promise<RpcContracts[K]['result']> {
  return gasCall<RpcContracts[K]['result']>(name, ...args);
}
