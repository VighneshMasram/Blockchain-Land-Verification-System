import hashlib
import json
import os
from typing import Any

from dotenv import load_dotenv
from web3 import Web3

load_dotenv()

SEPOLIA_CHAIN_ID = 11155111

CONTRACT_ABI = [
    {
        "inputs": [],
        "name": "owner",
        "outputs": [{"internalType": "address", "name": "", "type": "address"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [
            {"internalType": "string", "name": "recordId", "type": "string"},
            {"internalType": "bytes32", "name": "dataHash", "type": "bytes32"},
        ],
        "name": "anchorLandRecord",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "string", "name": "recordId", "type": "string"}],
        "name": "getAnchor",
        "outputs": [
            {"internalType": "bytes32", "name": "dataHash", "type": "bytes32"},
            {"internalType": "address", "name": "anchoredBy", "type": "address"},
            {"internalType": "uint256", "name": "anchoredAt", "type": "uint256"},
            {"internalType": "bool", "name": "exists", "type": "bool"},
        ],
        "stateMutability": "view",
        "type": "function",
    },
]


class RecordAlreadyAnchoredError(RuntimeError):
    pass


def build_anchor_payload(record: Any) -> dict[str, Any]:
    created_at = record.created_at
    document_hashes = sorted(
        document.file_hash for document in record.documents if document.file_hash
    )
    payload = {
        "record_id": record.record_id,
        "owner_name": record.owner_name,
        "plot_number": record.plot_number,
        "survey_number": record.survey_number,
        "description": record.description,
        "land_map": record.land_map,
        "created_by": record.created_by,
        "created_at": created_at.isoformat() if created_at else None,
        "document_hashes": document_hashes,
        "status": record.status,
    }
    if record.latitude is not None and record.longitude is not None:
        try:
            boundary_geojson = json.loads(record.land_map) if record.land_map else None
        except (TypeError, json.JSONDecodeError):
            boundary_geojson = record.land_map
        payload.pop("land_map")
        payload["latitude"] = record.latitude
        payload["longitude"] = record.longitude
        payload["boundary_geojson"] = boundary_geojson
    return payload


def compute_payload_hash(payload: dict[str, Any]) -> str:
    canonical_payload = json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )
    digest = hashlib.sha256(canonical_payload.encode("utf-8")).hexdigest()
    return f"0x{digest}"


def _get_web3() -> Web3:
    rpc_url = os.getenv("SEPOLIA_RPC_URL", "").strip()
    if not rpc_url:
        raise RuntimeError("SEPOLIA_RPC_URL is not configured")

    try:
        configured_chain_id = int(os.getenv("SEPOLIA_CHAIN_ID", str(SEPOLIA_CHAIN_ID)))
    except ValueError as exc:
        raise RuntimeError("SEPOLIA_CHAIN_ID must be 11155111") from exc
    if configured_chain_id != SEPOLIA_CHAIN_ID:
        raise RuntimeError("This application only supports Sepolia (chain ID 11155111)")

    web3 = Web3(
        Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 30})
    )
    if not web3.is_connected():
        raise RuntimeError("Unable to connect to the configured Sepolia RPC")
    actual_chain_id = web3.eth.chain_id
    if actual_chain_id != SEPOLIA_CHAIN_ID:
        raise RuntimeError(
            f"Configured RPC is connected to chain {actual_chain_id}, not Sepolia"
        )
    return web3


def _get_contract(web3: Web3):
    address = os.getenv("LAND_REGISTRY_CONTRACT_ADDRESS", "").strip()
    if not address:
        raise RuntimeError("LAND_REGISTRY_CONTRACT_ADDRESS is not configured")

    try:
        checksum_address = Web3.to_checksum_address(address)
    except ValueError as exc:
        raise RuntimeError("LAND_REGISTRY_CONTRACT_ADDRESS is invalid") from exc
    if not web3.eth.get_code(checksum_address):
        raise RuntimeError("No contract is deployed at LAND_REGISTRY_CONTRACT_ADDRESS")

    return web3.eth.contract(address=checksum_address, abi=CONTRACT_ABI)


def anchor_record_on_chain(record: Any) -> dict[str, Any]:
    if record.status != "approved":
        raise RuntimeError("Only approved land records can be anchored")

    private_key = os.getenv("DEPLOYER_PRIVATE_KEY", "").strip()
    if not private_key:
        raise RuntimeError("DEPLOYER_PRIVATE_KEY is not configured")

    web3 = _get_web3()
    contract = _get_contract(web3)
    account = web3.eth.account.from_key(private_key)
    contract_owner = Web3.to_checksum_address(contract.functions.owner().call())
    if account.address != contract_owner:
        raise RuntimeError("Configured deployer key is not the LandRegistry owner")

    payload = build_anchor_payload(record)
    payload_hash = compute_payload_hash(payload)
    _, _, _, already_anchored = contract.functions.getAnchor(record.record_id).call()
    if already_anchored:
        raise RecordAlreadyAnchoredError("This land record is already anchored on Sepolia")

    anchor_call = contract.functions.anchorLandRecord(
        record.record_id, bytes.fromhex(payload_hash[2:])
    )
    estimated_gas = anchor_call.estimate_gas({"from": account.address})
    latest_block = web3.eth.get_block("latest")
    base_fee = latest_block.get("baseFeePerGas")
    if base_fee is not None:
        minimum_priority_fee = Web3.to_wei(1, "gwei")
        try:
            priority_fee = max(web3.eth.max_priority_fee, minimum_priority_fee)
        except Exception:
            priority_fee = minimum_priority_fee
        fee_fields = {
            "type": 2,
            "maxPriorityFeePerGas": priority_fee,
            "maxFeePerGas": max(
                base_fee * 2 + priority_fee,
                Web3.to_wei(3, "gwei"),
            ),
        }
    else:
        fee_fields = {
            "gasPrice": max(web3.eth.gas_price, Web3.to_wei(1, "gwei")),
        }

    transaction = anchor_call.build_transaction(
        {
            "from": account.address,
            "nonce": web3.eth.get_transaction_count(account.address, "pending"),
            "chainId": SEPOLIA_CHAIN_ID,
            "gas": estimated_gas + estimated_gas // 5,
            **fee_fields,
        }
    )

    signed_transaction = account.sign_transaction(transaction)
    raw_transaction = getattr(signed_transaction, "raw_transaction", None)
    if raw_transaction is None:
        raw_transaction = signed_transaction.rawTransaction
    tx_hash = web3.eth.send_raw_transaction(raw_transaction)
    receipt = web3.eth.wait_for_transaction_receipt(tx_hash, timeout=180)
    if receipt["status"] != 1:
        raise RuntimeError("Sepolia rejected the land record anchor transaction")

    return {
        "transaction_hash": Web3.to_hex(tx_hash),
        "block_number": receipt["blockNumber"],
        "payload_hash": payload_hash,
        "payload": payload,
    }


def get_anchor_from_chain(record_id: str) -> dict[str, Any]:
    web3 = _get_web3()
    contract = _get_contract(web3)
    data_hash, anchored_by, anchored_at, exists = (
        contract.functions.getAnchor(record_id).call()
    )
    return {
        "record_id": record_id,
        "data_hash": Web3.to_hex(data_hash),
        "anchored_by": anchored_by,
        "anchored_at": anchored_at,
        "exists": exists,
    }