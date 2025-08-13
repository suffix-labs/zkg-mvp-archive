type Chain = "";
type BigNumber = "";
type AssetType = "ETH" | "ERC20";
type Address = "";
type TxHash = string;
type NormalizedStatus = ""

interface BridgeConfig {
  l1Provider: any
  l2Provider: any
}

interface TransferParams {
  from: Chain
  to: Chain
  amount: BigNumber
  asset: AssetType
  tokenAddress?: Address // only needed when ERC20
}

interface StatusParams {
  from: Chain
  to: Chain
  txHash: TxHash
}

class UnifiedBridge {
  async transfer(params: TransferParams): Promise<TxHash> {
    return ""
  }
  async status(params: StatusParams): Promise<NormalizedStatus>  {
    return ""
  }
}
