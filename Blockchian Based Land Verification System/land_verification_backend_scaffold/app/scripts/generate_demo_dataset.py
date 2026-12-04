"""Generate synthetic Indian land-registry demo data and optional SQLAlchemy seeds."""

from __future__ import annotations

import argparse
import csv
import hashlib
import html
import json
import random
import shutil
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from app.core.security import hash_password
import qrcode
import qrcode.image.svg

BASE_DIR = Path(__file__).resolve().parents[2]
DEFAULT_OUTPUT_DIR = BASE_DIR / "database" / "demo_dataset"
UPLOAD_DIR = BASE_DIR / "uploads" / "demo_dataset"
DEMO_PASSWORD = "Demo@2026!"
SEED = 20261029

REGIONS = [
    {"state": "Maharashtra", "district": "Satara", "taluka": "Karad", "village": "Karad", "pincode": "415110", "lat": 17.289115, "lon": 74.181315},
    {"state": "Maharashtra", "district": "Pune", "taluka": "Haveli", "village": "Pune", "pincode": "411001", "lat": 18.520430, "lon": 73.856743},
    {"state": "Maharashtra", "district": "Nagpur", "taluka": "Nagpur Urban", "village": "Nagpur", "pincode": "440001", "lat": 21.145800, "lon": 79.088158},
    {"state": "Maharashtra", "district": "Nashik", "taluka": "Nashik", "village": "Nashik", "pincode": "422001", "lat": 19.997454, "lon": 73.789803},
    {"state": "Maharashtra", "district": "Kolhapur", "taluka": "Karveer", "village": "Kolhapur", "pincode": "416003", "lat": 16.705000, "lon": 74.243300},
    {"state": "Karnataka", "district": "Belagavi", "taluka": "Belagavi", "village": "Belagavi", "pincode": "590001", "lat": 15.849700, "lon": 74.497700},
    {"state": "Karnataka", "district": "Mysuru", "taluka": "Mysuru", "village": "Mysuru", "pincode": "570001", "lat": 12.295800, "lon": 76.639400},
    {"state": "Gujarat", "district": "Ahmedabad", "taluka": "Daskroi", "village": "Ahmedabad", "pincode": "380001", "lat": 23.022500, "lon": 72.571400},
    {"state": "Gujarat", "district": "Surat", "taluka": "Choryasi", "village": "Surat", "pincode": "395003", "lat": 21.170200, "lon": 72.831100},
    {"state": "Telangana", "district": "Hyderabad", "taluka": "Shaikpet", "village": "Hyderabad", "pincode": "500001", "lat": 17.385000, "lon": 78.486700},
    {"state": "Telangana", "district": "Warangal", "taluka": "Hanamkonda", "village": "Hanamkonda", "pincode": "506001", "lat": 17.968900, "lon": 79.594100},
    {"state": "Madhya Pradesh", "district": "Indore", "taluka": "Indore", "village": "Indore", "pincode": "452001", "lat": 22.719600, "lon": 75.857700},
    {"state": "Madhya Pradesh", "district": "Bhopal", "taluka": "Huzur", "village": "Bhopal", "pincode": "462001", "lat": 23.259900, "lon": 77.412600},
    {"state": "Goa", "district": "North Goa", "taluka": "Tiswadi", "village": "Panaji", "pincode": "403001", "lat": 15.490900, "lon": 73.827800},
    {"state": "Goa", "district": "South Goa", "taluka": "Salcete", "village": "Margao", "pincode": "403601", "lat": 15.283200, "lon": 73.986200},
    {"state": "Uttar Pradesh", "district": "Lucknow", "taluka": "Lucknow", "village": "Lucknow", "pincode": "226001", "lat": 26.846695, "lon": 80.946166},
]

SAMPLE_USERS = [
    {"name": "Vighnesh Masram", "email": "vighnesh@example.com", "phone": "9876543210", "aadhaar": "XXXX-XXXX-4521"},
    {"name": "Rahul Patil", "email": "rahul@example.com", "phone": "9876500011", "aadhaar": "XXXX-XXXX-7825"},
    {"name": "Priya Sharma", "email": "priya@example.com", "phone": "9876502222", "aadhaar": "XXXX-XXXX-5634"},
    {"name": "Amit Kumar", "email": "amit@example.com", "phone": "9876511111", "aadhaar": "XXXX-XXXX-9832"},
    {"name": "Sneha Deshmukh", "email": "sneha@example.com", "phone": "9876512222", "aadhaar": "XXXX-XXXX-9845"},
]

SAMPLE_LANDS = [
    {"owner_id": 1, "survey_number": "SR-2026-101", "plot_number": "23", "area": "2.45 Acres", "village": "Karad", "taluka": "Karad", "district": "Satara", "state": "Maharashtra", "pincode": "415110", "latitude": 17.289115, "longitude": 74.181315, "status": "approved", "sample_hash": "0x8fd52cba70d2d61b77acde6d81b671f351bbef7736c9cfa6324d2c1100efab92", "boundary": [[17.289115, 74.181315], [17.289280, 74.181420], [17.289160, 74.181650], [17.288980, 74.181520], [17.289115, 74.181315]]},
    {"owner_id": 2, "survey_number": "SR-2026-102", "plot_number": "54", "area": "1.25 Acres", "village": "Pune", "taluka": "Haveli", "district": "Pune", "state": "Maharashtra", "pincode": "411001", "latitude": 18.520430, "longitude": 73.856743, "status": "pending", "sample_hash": "0xa6fda57292ef35bb5d8e08a5c913874fa7b29194ce46f0c9a54f8b0ef381fa82", "boundary": [[18.520430, 73.856743], [18.520610, 73.856830], [18.520500, 73.857040], [18.520310, 73.856960], [18.520430, 73.856743]]},
    {"owner_id": 3, "survey_number": "SR-2026-103", "plot_number": "91", "area": "3 Acres", "village": "Nagpur", "taluka": "Nagpur Urban", "district": "Nagpur", "state": "Maharashtra", "pincode": "440001", "latitude": 21.145800, "longitude": 79.088158, "status": "approved", "sample_hash": "0x41a5cf6a294fc3e6b1d3d7a50a998cbef88de8b5b0f25f24f27cb774e53cbd71"},
    {"owner_id": 4, "survey_number": "SR-2026-104", "plot_number": "8", "area": "0.75 Acre", "village": "Lucknow", "taluka": "Lucknow", "district": "Lucknow", "state": "Uttar Pradesh", "pincode": "226001", "latitude": 26.846695, "longitude": 80.946166, "status": "rejected", "sample_hash": "0x19d8bcdb441fc274cf90dc5eb98e3d817bb62bcae9e4f66375de10281c2b69f2"},
    {"owner_id": 5, "survey_number": "SR-2026-105", "plot_number": "65", "area": "5 Acres", "village": "Nashik", "taluka": "Nashik", "district": "Nashik", "state": "Maharashtra", "pincode": "422001", "latitude": 19.997454, "longitude": 73.789803, "status": "approved", "sample_hash": "0x94ce0dfd59f0c60bdb6b437e54b2cb5b773e2ef1f4f87d21c4bd701ab4fef819"},
]

ADMIN_TITLES = [
    ("District Collector", "collector@trueland.gov.in", "District Admin"),
    ("Tehsildar", "tehsildar@trueland.gov.in", "Revenue Officer"),
    ("Land Inspector", "inspector@trueland.gov.in", "Verifier"),
    ("Assistant Collector", "assistant.collector@trueland.gov.in", "Collector"),
    ("Survey Officer", "survey.officer@trueland.gov.in", "Survey Officer"),
    ("Deputy Tehsildar", "deputy.tehsildar@trueland.gov.in", "Tehsildar"),
    ("Record Officer", "record.officer@trueland.gov.in", "Revenue Officer"),
    ("Circle Officer", "circle.officer@trueland.gov.in", "Verifier"),
    ("Sub-Registrar", "sub.registrar@trueland.gov.in", "Registrar"),
    ("State Administrator", "state.admin@trueland.gov.in", "Super Admin"),
]

FIRST_NAMES = ["Aarav", "Aditi", "Ananya", "Arjun", "Dev", "Isha", "Kavya", "Meera", "Neel", "Nisha", "Om", "Rohan", "Saanvi", "Tanvi", "Vedant", "Yash"]
LAST_NAMES = ["Patil", "Sharma", "Deshmukh", "Kumar", "Reddy", "Kulkarni", "Joshi", "Naik", "More", "Pawar", "Singh", "Mehta", "Jadhav", "Rao"]
DOCUMENT_TYPES = [
    ("sale_deed", "Sale Deed"),
    ("7_12_extract", "7_12_Extract"),
    ("property_tax", "Property_Tax"),
    ("aadhaar", "Aadhaar"),
]
STATUS_COUNTS = {"approved": 150, "pending": 50, "rejected": 25, "transferred": 25}
SAMPLE_HASHES = {land["survey_number"]: land["sample_hash"] for land in SAMPLE_LANDS}


def iso_datetime(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat()


def stable_hash(value: str) -> str:
    return "0x" + hashlib.sha256(value.encode("utf-8")).hexdigest()


def make_users(rng: random.Random) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    citizens: list[dict[str, Any]] = []
    for user_id in range(1, 101):
        region = REGIONS[(user_id - 1) % len(REGIONS)]
        sample = SAMPLE_USERS[user_id - 1] if user_id <= len(SAMPLE_USERS) else None
        name = sample["name"] if sample else f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_NAMES)}"
        email = sample["email"] if sample else f"citizen{user_id:03d}@demo.trueland.gov.in"
        phone = sample["phone"] if sample else str(9000000000 + user_id)
        aadhaar = sample["aadhaar"] if sample else f"XXXX-XXXX-{rng.randrange(1000, 10000)}"
        created_at = iso_datetime(datetime(2025, 1, 1, tzinfo=timezone.utc) + timedelta(days=user_id * 2))
        citizens.append({
            "user_id": user_id,
            "name": name,
            "email": email,
            "phone": phone,
            "aadhaar": aadhaar,
            "pan": f"XXXXX{1000 + user_id:04d}A",
            "date_of_birth": date(1970 + user_id % 28, 1 + user_id % 12, 1 + user_id % 27).isoformat(),
            "gender": "Female" if user_id % 2 == 0 else "Male",
            "address": f"{10 + user_id} Demo Road, {region['village']}",
            "village": region["village"],
            "taluka": region["taluka"],
            "district": region["district"],
            "state": region["state"],
            "pincode": region["pincode"],
            "profile_image_url": f"uploads/demo_dataset/assets/profiles/user_{user_id:03d}.svg",
            "wallet_address": "0x" + hashlib.sha256(f"demo-wallet-{user_id}".encode()).hexdigest()[:40],
            "role": "user",
            "admin_title": None,
            "created_at": created_at,
        })

    admins: list[dict[str, Any]] = []
    for offset, (name, email, title) in enumerate(ADMIN_TITLES, start=1):
        user_id = 100 + offset
        region = REGIONS[(offset * 3) % len(REGIONS)]
        admins.append({
            "user_id": user_id,
            "name": name,
            "email": email,
            "phone": str(9100000000 + offset),
            "aadhaar": None,
            "pan": None,
            "date_of_birth": None,
            "gender": None,
            "address": f"District Land Records Office, {region['district']}",
            "village": region["village"],
            "taluka": region["taluka"],
            "district": region["district"],
            "state": region["state"],
            "pincode": region["pincode"],
            "profile_image_url": None,
            "wallet_address": "0x" + hashlib.sha256(f"demo-admin-wallet-{user_id}".encode()).hexdigest()[:40],
            "role": "admin",
            "admin_title": title,
            "created_at": iso_datetime(datetime(2025, 1, 1, tzinfo=timezone.utc) + timedelta(days=user_id)),
        })
    return citizens, admins


def make_polygon(latitude: float, longitude: float, size: float) -> list[list[float]]:
    return [
        [round(latitude, 6), round(longitude, 6)],
        [round(latitude + size * 0.72, 6), round(longitude + size * 0.46, 6)],
        [round(latitude + size * 0.18, 6), round(longitude + size * 1.16, 6)],
        [round(latitude - size * 0.58, 6), round(longitude + size * 0.76, 6)],
        [round(latitude, 6), round(longitude, 6)],
    ]


def to_geojson(boundary_lat_lon: list[list[float]]) -> dict[str, Any]:
    return {
        "type": "Polygon",
        "coordinates": [[[longitude, latitude] for latitude, longitude in boundary_lat_lon]],
    }


def make_statuses(rng: random.Random) -> list[str]:
    fixed = [land["status"] for land in SAMPLE_LANDS]
    remaining = [status for status, count in STATUS_COUNTS.items() for _ in range(count - fixed.count(status))]
    rng.shuffle(remaining)
    return fixed + remaining


def make_lands(citizens: list[dict[str, Any]], rng: random.Random) -> list[dict[str, Any]]:
    owner_ids = [user_id for user_id in range(1, 51) for _ in range(3)]
    owner_ids.extend(user_id for user_id in range(51, 101) for _ in range(2))
    statuses = make_statuses(rng)
    lands: list[dict[str, Any]] = []

    for index in range(250):
        land_id = 101 + index
        if index < len(SAMPLE_LANDS):
            source = dict(SAMPLE_LANDS[index])
            boundary = source.get("boundary")
            if boundary is None:
                boundary = make_polygon(source["latitude"], source["longitude"], 0.00016 + index * 0.00001)
            status = source["status"]
            region = {key: source[key] for key in ("state", "district", "taluka", "village", "pincode", "latitude", "longitude")}
            owner_id = source["owner_id"]
            survey_number = source["survey_number"]
            plot_number = source["plot_number"]
            area = source["area"]
            sample_hash = source["sample_hash"]
        else:
            owner_id = owner_ids[index]
            region = REGIONS[(index * 7 + owner_id) % len(REGIONS)]
            size = 0.00012 + (index % 7) * 0.000025
            latitude = region["lat"] + ((index % 9) - 4) * 0.00031
            longitude = region["lon"] + ((index % 11) - 5) * 0.00029
            region = {**region, "latitude": round(latitude, 6), "longitude": round(longitude, 6)}
            boundary = make_polygon(latitude, longitude, size)
            status = statuses[index]
            survey_number = f"SR-2026-{land_id}"
            plot_number = str(1 + (index * 13) % 99)
            area = f"{rng.choice(['0.50', '0.75', '1.25', '1.80', '2.45', '3.00', '5.00'])} Acres"
            sample_hash = None

        owner = citizens[owner_id - 1]
        record_id = f"LR-2026-{land_id}"
        land_type = rng.choice(["Agricultural", "Residential", "Commercial", "Industrial", "Government", "Forest"])
        geojson = to_geojson(boundary)
        created_at = iso_datetime(datetime(2025, 2, 1, tzinfo=timezone.utc) + timedelta(days=index))
        synthetic_hash = sample_hash or stable_hash(f"demo-anchor-{record_id}")
        lands.append({
            "land_id": land_id,
            "record_id": record_id,
            "owner_id": owner_id,
            "owner_name": owner["name"],
            "plot_number": plot_number,
            "survey_number": survey_number,
            "area": area,
            "land_type": land_type,
            "village": region["village"],
            "taluka": region["taluka"],
            "district": region["district"],
            "state": region["state"],
            "pincode": region["pincode"],
            "latitude": region["latitude"],
            "longitude": region["longitude"],
            "zoom": 17,
            "marker": "Owner Location",
            "boundary_lat_lon": boundary,
            "boundary_geojson": geojson,
            "description": f"Synthetic {land_type.lower()} parcel near {region['village']}, {region['district']}.",
            "status": status,
            "blockchain_hash": synthetic_hash,
            "blockchain_hash_is_synthetic": True,
            "synthetic_transaction_hash": synthetic_hash,
            "block_number": None,
            "verified_at": None,
            "market_value": f"INR {rng.randrange(8, 95) * 100000:,}",
            "tax_status": rng.choice(["Paid", "Paid", "Due", "Under Review"]),
            "encumbrance_status": rng.choice(["Clear", "Clear", "Under Review"]),
            "risk_score": round(rng.uniform(3, 37), 1),
            "fraud_flag": False,
            "last_inspection_at": (date(2025, 1, 1) + timedelta(days=index * 3)).isoformat() if index % 4 else None,
            "ipfs_hash": "DEMO-IPFS-" + hashlib.sha256(record_id.encode()).hexdigest()[:32],
            "qr_payload": f"LAND-RECORD:{record_id}",
            "qr_code_url": f"uploads/demo_dataset/assets/qr/land_{land_id}.svg",
            "digital_signature": "DEMO-SIGNATURE-" + hashlib.sha256((record_id + "signature").encode()).hexdigest()[:24],
            "property_image_url": f"uploads/demo_dataset/assets/land/land_{land_id}.svg",
            "satellite_image_url": f"uploads/demo_dataset/assets/satellite/land_{land_id}_satellite.svg",
            "created_at": created_at,
        })
    return lands


def allocate_transfers(lands: list[dict[str, Any]], users: list[dict[str, Any]], rng: random.Random) -> list[dict[str, Any]]:
    order = list(range(len(lands)))
    rng.shuffle(order)
    counts = {land["land_id"]: 0 for land in lands}
    for index in order[:160]:
        counts[lands[index]["land_id"]] = 1
    for index in order[:40]:
        counts[lands[index]["land_id"]] += 1

    history: list[dict[str, Any]] = []
    for land in lands:
        owner = users[land["owner_id"] - 1]
        for transfer_index in range(counts[land["land_id"]]):
            prior_owner_id = 1 + ((land["owner_id"] + land["land_id"] + transfer_index * 11) % len(users))
            if prior_owner_id == land["owner_id"]:
                prior_owner_id = (prior_owner_id % len(users)) + 1
            prior_owner = users[prior_owner_id - 1]
            transferred_at = datetime(2023, 1, 1, tzinfo=timezone.utc) + timedelta(days=land["land_id"] + transfer_index * 73)
            history.append({
                "transfer_id": len(history) + 1,
                "land_id": land["land_id"],
                "old_owner_id": prior_owner_id,
                "old_owner": prior_owner["name"],
                "new_owner_id": owner["user_id"],
                "new_owner": owner["name"],
                "reason": rng.choice(["Sale", "Inheritance", "Gift", "Court Order"]),
                "transferred_at": iso_datetime(transferred_at),
                "transaction_hash": stable_hash(f"demo-transfer-{land['land_id']}-{transfer_index}"),
                "is_synthetic": True,
            })
    return history


def make_transactions(lands: list[dict[str, Any]], transfers: list[dict[str, Any]]) -> list[dict[str, Any]]:
    transactions: list[dict[str, Any]] = []
    for land in lands:
        if land["status"] not in {"approved", "transferred"}:
            continue
        transactions.append({
            "transaction_id": len(transactions) + 1,
            "land_id": land["land_id"],
            "record_id": land["record_id"],
            "transaction_type": "land_record_anchor",
            "transaction_hash": land["synthetic_transaction_hash"],
            "block_number": 9000000 + land["land_id"],
            "gas_used": 85000 + (land["land_id"] % 20000),
            "network": "Ethereum Sepolia (synthetic demo data; not on-chain)",
            "contract_address": None,
            "timestamp": land["created_at"],
            "anchored": False,
            "is_synthetic": True,
        })
    for transfer in transfers:
        transactions.append({
            "transaction_id": len(transactions) + 1,
            "land_id": transfer["land_id"],
            "record_id": f"LR-2026-{transfer['land_id']}",
            "transaction_type": "ownership_transfer",
            "transaction_hash": transfer["transaction_hash"],
            "block_number": 9100000 + transfer["transfer_id"],
            "gas_used": 70000 + (transfer["transfer_id"] % 15000),
            "network": "Ethereum Sepolia (synthetic demo data; not on-chain)",
            "contract_address": None,
            "timestamp": transfer["transferred_at"],
            "anchored": False,
            "is_synthetic": True,
        })
    return transactions


def make_pdf(lines: list[str]) -> bytes:
    def escape_pdf(value: str) -> str:
        return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    commands = ["BT", "/F1 17 Tf", "50 775 Td", f"({escape_pdf(lines[0])}) Tj", "/F1 10 Tf"]
    for line in lines[1:]:
        commands.extend(["0 -24 Td", f"({escape_pdf(line[:100])}) Tj"])
    commands.append("ET")
    stream = "\n".join(commands).encode("ascii", errors="replace")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
    ]
    output = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for object_id, obj in enumerate(objects, start=1):
        offsets.append(len(output))
        output.extend(f"{object_id} 0 obj\n".encode("ascii"))
        output.extend(obj + b"\nendobj\n")
    xref_offset = len(output)
    output.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    output.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        output.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    output.extend(f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode("ascii"))
    return bytes(output)


def write_svg(path: Path, title: str, subtitle: str, variant: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    safe_title = html.escape(title)
    safe_subtitle = html.escape(subtitle)
    if variant == "profile":
        shapes = '<circle cx="120" cy="90" r="43" fill="#d5e7db"/><path d="M38 230c8-49 37-73 82-73s74 24 82 73" fill="#315d4a"/>'
    elif variant == "satellite":
        shapes = '<path d="M0 50h240M0 100h240M0 150h240M40 0v240M90 0v240M140 0v240M190 0v240" stroke="#b9c9b8" stroke-width="2"/><polygon points="64,68 150,53 185,147 100,177" fill="#7f9b72" stroke="#365d48" stroke-width="4"/>'
    else:
        shapes = '<path d="M0 60h240M0 120h240M0 180h240M60 0v240M120 0v240M180 0v240" stroke="#d5ddd7" stroke-width="2"/><polygon points="66,62 154,48 190,140 106,180" fill="#b7d9bb" stroke="#245a3a" stroke-width="4"/><circle cx="120" cy="112" r="7" fill="#c73632"/>'
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280">
<rect width="240" height="280" rx="8" fill="#f2f5ef"/>{shapes}
<rect y="220" width="240" height="60" fill="#ffffff"/>
<text x="12" y="245" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#173528">{safe_title}</text>
<text x="12" y="265" font-family="Arial,sans-serif" font-size="10" fill="#52655a">{safe_subtitle}</text>
<text x="120" y="205" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#8b3c2d">SYNTHETIC DEMO</text>
</svg>'''
    path.write_text(svg, encoding="utf-8")


def sql_value(value: Any) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=True, separators=(",", ":"))
    return "'" + str(value).replace("'", "''") + "'"


def write_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, indent=2, ensure_ascii=True) + "\n", encoding="utf-8")


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    if not rows:
        return
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0].keys()), extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def create_document_assets(output_dir: Path, users: list[dict[str, Any]], lands: list[dict[str, Any]]) -> list[dict[str, Any]]:
    assets = output_dir / "assets"
    documents_dir = output_dir / "documents"
    documents_dir.mkdir(parents=True, exist_ok=True)
    for user in users:
        write_svg(assets / "profiles" / f"user_{user['user_id']:03d}.svg", user["name"], user["district"], "profile")
    documents: list[dict[str, Any]] = []
    for land in lands:
        write_svg(assets / "land" / f"land_{land['land_id']}.svg", land["record_id"], land["village"], "land")
        write_svg(assets / "satellite" / f"land_{land['land_id']}_satellite.svg", land["district"], land["state"], "satellite")
        qr_path = assets / "qr" / f"land_{land['land_id']}.svg"
        qr_path.parent.mkdir(parents=True, exist_ok=True)
        qr_code = qrcode.make(land["qr_payload"], image_factory=qrcode.image.svg.SvgPathImage)
        qr_code.save(str(qr_path))
        for document_type, label in DOCUMENT_TYPES:
            file_name = f"{land['record_id']}_{label}.pdf"
            file_path = documents_dir / file_name
            is_verified = land["status"] in {"approved", "transferred"}
            pdf_data = make_pdf([
                "SYNTHETIC DEMO - NOT A LEGAL DOCUMENT",
                f"Document: {label.replace('_', ' ')}",
                f"Land Record: {land['record_id']} | Survey: {land['survey_number']}",
                f"Owner: {land['owner_name']} | Plot: {land['plot_number']}",
                f"Location: {land['village']}, {land['district']}, {land['state']}",
                f"Area: {land['area']} | Demo status: {land['status']}",
                "All data on this page is fabricated for software demonstration only.",
            ])
            file_path.write_bytes(pdf_data)
            documents.append({
                "document_id": len(documents) + 1,
                "land_id": land["land_id"],
                "record_id": land["record_id"],
                "document": label.replace("_", " ") + ".pdf",
                "file_name": file_name,
                "file_url": f"uploads/demo_dataset/documents/{file_name}",
                "document_type": document_type,
                "file_hash": hashlib.sha256(pdf_data).hexdigest(),
                "verified": is_verified,
                "is_synthetic": True,
            })
    destination = UPLOAD_DIR
    destination.mkdir(parents=True, exist_ok=True)
    shutil.copytree(assets, destination / "assets", dirs_exist_ok=True)
    shutil.copytree(documents_dir, destination / "documents", dirs_exist_ok=True)
    return documents


def make_notifications(users: list[dict[str, Any]], lands: list[dict[str, Any]]) -> list[dict[str, Any]]:
    events = ["Land approved", "Document uploaded", "Ownership transferred", "Verification started", "Blockchain synced"]
    return [{
        "notification_id": index + 1,
        "user_id": users[index % len(users)]["user_id"],
        "land_id": lands[index % len(lands)]["land_id"],
        "event": events[index % len(events)],
        "message": f"{events[index % len(events)]} for {lands[index % len(lands)]['record_id']} (synthetic demo event).",
        "created_at": iso_datetime(datetime(2025, 5, 1, tzinfo=timezone.utc) + timedelta(hours=index * 7)),
        "is_read": index % 3 == 0,
        "is_synthetic": True,
    } for index in range(500)]


def make_audit_logs(users: list[dict[str, Any]], admins: list[dict[str, Any]], lands: list[dict[str, Any]]) -> list[dict[str, Any]]:
    actions = ["Login", "Logout", "Created Land", "Updated Land", "Uploaded Document", "Approved Record", "Rejected Record"]
    actors = users + admins
    return [{
        "audit_id": index + 1,
        "actor_user_id": actors[index % len(actors)]["user_id"],
        "actor_name": actors[index % len(actors)]["name"],
        "action": actions[index % len(actions)],
        "land_id": lands[index % len(lands)]["land_id"],
        "details": f"Synthetic audit event {index + 1}; not an actual user action.",
        "created_at": iso_datetime(datetime(2025, 6, 1, tzinfo=timezone.utc) + timedelta(minutes=index * 19)),
        "is_synthetic": True,
    } for index in range(1000)]


def insert_sql(table: str, columns: list[str], rows: list[list[Any]]) -> list[str]:
    column_sql = ", ".join(columns)
    return [f"INSERT INTO {table} ({column_sql}) VALUES ({', '.join(sql_value(value) for value in row)});" for row in rows]


def write_sql(output_dir: Path, citizens: list[dict[str, Any]], admins: list[dict[str, Any]], lands: list[dict[str, Any]], documents: list[dict[str, Any]], password_hash: str) -> None:
    users = citizens + admins
    user_columns = ["id", "full_name", "email", "phone", "hashed_password", "role", "admin_title", "masked_aadhaar", "masked_pan", "date_of_birth", "gender", "address", "village", "taluka", "district", "state", "pincode", "profile_image_url", "wallet_address", "created_at"]
    user_rows = [[u["user_id"], u["name"], u["email"], u["phone"], password_hash, u["role"], u["admin_title"], u["aadhaar"], u["pan"], u["date_of_birth"], u["gender"], u["address"], u["village"], u["taluka"], u["district"], u["state"], u["pincode"], u["profile_image_url"], u["wallet_address"], u["created_at"]] for u in users]
    land_columns = ["id", "record_id", "owner_name", "plot_number", "survey_number", "area", "land_type", "village", "taluka", "district", "state", "pincode", "description", "land_map", "latitude", "longitude", "map_zoom", "map_marker", "property_image_url", "satellite_image_url", "market_value", "tax_status", "encumbrance_status", "risk_score", "fraud_flag", "last_inspection_at", "ipfs_hash", "qr_code_url", "digital_signature", "status", "blockchain_hash", "block_number", "verified_at", "created_by", "created_at"]
    land_rows = [[land["land_id"], land["record_id"], land["owner_name"], land["plot_number"], land["survey_number"], land["area"], land["land_type"], land["village"], land["taluka"], land["district"], land["state"], land["pincode"], land["description"], land["boundary_geojson"], land["latitude"], land["longitude"], land["zoom"], land["marker"], land["property_image_url"], land["satellite_image_url"], land["market_value"], land["tax_status"], land["encumbrance_status"], land["risk_score"], land["fraud_flag"], land["last_inspection_at"], land["ipfs_hash"], land["qr_code_url"], land["digital_signature"], land["status"], None, None, None, land["owner_id"], land["created_at"]] for land in lands]
    document_columns = ["id", "land_record_id", "file_name", "file_url", "file_hash", "document_type", "is_verified", "uploaded_at"]
    document_rows = [[doc["document_id"], doc["land_id"], doc["file_name"], doc["file_url"], doc["file_hash"], doc["document_type"], doc["verified"], "2025-10-01T00:00:00+00:00"] for doc in documents]
    lines = ["-- Synthetic demo dataset. Requires an empty PostgreSQL database with current app migrations applied.", "-- No synthetic hash below is a real Sepolia transaction. Live blockchain fields remain NULL.", "BEGIN;"]
    lines.extend(insert_sql("users", user_columns, user_rows))
    lines.extend(insert_sql("land_records", land_columns, land_rows))
    lines.extend(insert_sql("documents", document_columns, document_rows))
    lines.extend([
        "SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1));",
        "SELECT setval(pg_get_serial_sequence('land_records', 'id'), COALESCE((SELECT MAX(id) FROM land_records), 1));",
        "SELECT setval(pg_get_serial_sequence('documents', 'id'), COALESCE((SELECT MAX(id) FROM documents), 1));",
        "COMMIT;",
    ])
    (output_dir / "dummy_data.sql").write_text("\n".join(lines) + "\n", encoding="utf-8")


def seed_database(citizens: list[dict[str, Any]], admins: list[dict[str, Any]], lands: list[dict[str, Any]], documents: list[dict[str, Any]], password_hash: str) -> None:
    from app.db.migrations import (
        migrate_demo_metadata_columns,
        migrate_land_blockchain_columns,
        migrate_land_location_columns,
        migrate_legacy_document_timestamp,
    )
    from app.db.session import Base, SessionLocal, engine
    from app.models import Document, LandRecord, User

    migrate_legacy_document_timestamp(engine)
    migrate_land_location_columns(engine)
    migrate_land_blockchain_columns(engine)
    migrate_demo_metadata_columns(engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        if db.query(User).count() or db.query(LandRecord).count() or db.query(Document).count():
            raise RuntimeError("Refusing to seed a non-empty database. Use a new demo DATABASE_URL.")

        user_rows = []
        for item in citizens + admins:
            user_rows.append(User(
                id=item["user_id"], full_name=item["name"], email=item["email"], phone=item["phone"],
                hashed_password=password_hash, role=item["role"], admin_title=item["admin_title"],
                masked_aadhaar=item["aadhaar"],
                masked_pan=item["pan"], date_of_birth=date.fromisoformat(item["date_of_birth"]) if item["date_of_birth"] else None,
                gender=item["gender"], address=item["address"], village=item["village"], taluka=item["taluka"],
                district=item["district"], state=item["state"], pincode=item["pincode"],
                profile_image_url=item["profile_image_url"], wallet_address=item["wallet_address"],
                created_at=datetime.fromisoformat(item["created_at"]),
            ))
        db.add_all(user_rows)
        db.flush()

        land_rows = []
        for item in lands:
            land_rows.append(LandRecord(
                id=item["land_id"], record_id=item["record_id"], owner_name=item["owner_name"],
                plot_number=item["plot_number"], survey_number=item["survey_number"], area=item["area"],
                land_type=item["land_type"], village=item["village"], taluka=item["taluka"],
                district=item["district"], state=item["state"], pincode=item["pincode"],
                description=item["description"], land_map=json.dumps(item["boundary_geojson"], separators=(",", ":")),
                latitude=item["latitude"], longitude=item["longitude"], map_zoom=item["zoom"],
                map_marker=item["marker"], property_image_url=item["property_image_url"],
                satellite_image_url=item["satellite_image_url"], market_value=item["market_value"],
                tax_status=item["tax_status"], encumbrance_status=item["encumbrance_status"],
                risk_score=item["risk_score"], fraud_flag=item["fraud_flag"],
                last_inspection_at=datetime.fromisoformat(item["last_inspection_at"]) if item["last_inspection_at"] else None,
                ipfs_hash=item["ipfs_hash"], qr_code_url=item["qr_code_url"],
                digital_signature=item["digital_signature"], status=item["status"],
                blockchain_hash=None, block_number=None, verified_at=None,
                created_by=item["owner_id"], created_at=datetime.fromisoformat(item["created_at"]),
            ))
        db.add_all(land_rows)
        db.flush()

        document_rows = [Document(
            id=item["document_id"], land_record_id=item["land_id"], file_name=item["file_name"],
            file_url=item["file_url"], file_hash=item["file_hash"], document_type=item["document_type"],
            is_verified=item["verified"], uploaded_at=datetime(2025, 10, 1, tzinfo=timezone.utc),
        ) for item in documents]
        db.add_all(document_rows)
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def generate(output_dir: Path, should_seed: bool) -> None:
    rng = random.Random(SEED)
    output_dir.mkdir(parents=True, exist_ok=True)
    citizens, admins = make_users(rng)
    lands = make_lands(citizens, rng)
    transfers = allocate_transfers(lands, citizens, rng)
    transactions = make_transactions(lands, transfers)
    documents = create_document_assets(output_dir, citizens, lands)
    notifications = make_notifications(citizens, lands)
    audit_logs = make_audit_logs(citizens, admins, lands)
    password_hash = hash_password(DEMO_PASSWORD)

    all_users = citizens + admins
    write_json(output_dir / "users.json", all_users)
    write_json(output_dir / "citizens.json", citizens)
    write_json(output_dir / "admins.json", admins)
    write_json(output_dir / "lands.json", lands)
    write_json(output_dir / "documents.json", documents)
    write_json(output_dir / "transactions.json", transactions)
    write_json(output_dir / "villages.json", REGIONS)
    write_json(output_dir / "transfer_history.json", transfers)
    write_json(output_dir / "notifications.json", notifications)
    write_json(output_dir / "audit_logs.json", audit_logs)
    write_csv(output_dir / "users.csv", all_users)
    write_csv(output_dir / "lands.csv", lands)
    write_csv(output_dir / "documents.csv", documents)
    write_sql(output_dir, citizens, admins, lands, documents, password_hash)
    (output_dir / "README.md").write_text(
        "# Synthetic Demo Dataset\n\n"
        "Record data is generated from fixed seed `20261029` by `app/scripts/generate_demo_dataset.py`; the bcrypt password hash is salted on each run.\n\n"
        "- 100 citizens and 10 admin accounts; shared demo login password: `Demo@2026!`.\n"
        "- 250 parcels and 1,000 watermarked placeholder PDFs; 500 notifications and 1,000 audit examples.\n"
        "- All Aadhaar values are masked. All people, properties, transfers, PDFs, IPFS values, signatures, and hashes are synthetic.\n"
        "- Transaction hashes in JSON are display-only examples. They are not real Sepolia transactions. SQL/database `blockchain_hash`, `block_number`, and `verified_at` values remain NULL.\n"
        "- `dummy_data.sql` targets the current app tables (`users`, `land_records`, `documents`) after migrations, and requires an empty database.\n"
        "- Transfer history, notifications, and audit logs are JSON-only because this app does not currently define corresponding database models.\n\n"
        "To regenerate from the backend folder: `python -m app.scripts.generate_demo_dataset`.\n\n"
        "To import into PostgreSQL from the backend folder: `psql -U postgres -d land_registry -f database/demo_dataset/dummy_data.sql`. The destination must be empty and use the current app schema.\n\n"
        "To seed a dedicated empty database through SQLAlchemy, set `DATABASE_URL` and run `python -m app.scripts.generate_demo_dataset --seed-db`.\n",
        encoding="utf-8",
    )

    if should_seed:
        seed_database(citizens, admins, lands, documents, password_hash)
    print(f"Generated {len(citizens)} citizens, {len(admins)} admins, {len(lands)} parcels, {len(documents)} PDFs, {len(transactions)} synthetic transaction examples.")
    print(f"Dataset directory: {output_dir}")
    print(f"App upload assets: {UPLOAD_DIR}")
    if should_seed:
        print("Seeded the configured empty database. The live blockchain fields were left unset.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR)
    parser.add_argument("--seed-db", action="store_true", help="seed the configured database; refuses non-empty tables")
    args = parser.parse_args()
    generate(args.output_dir.resolve(), args.seed_db)


if __name__ == "__main__":
    main()