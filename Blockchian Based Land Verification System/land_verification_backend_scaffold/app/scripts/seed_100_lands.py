import json
import random

from app.db.session import SessionLocal
from app.models.land_record import LandRecord
from app.models.user import User

FIRST_NAMES = [
    "Amit", "Rahul", "Vijay", "Suresh", "Neha", "Pooja", "Ravi", "Nitin", "Sanjay", "Anjali",
    "Kiran", "Meena", "Pankaj", "Harshal", "Priya", "Rohit", "Sneha", "Ajay", "Mohan", "Sunita",
]

LAST_NAMES = [
    "Patil", "Sharma", "Deshmukh", "Yadav", "Thakur", "Kumar", "Joshi", "Mishra", "Singh", "Gupta",
    "Nair", "Reddy", "Chavan", "More", "Jadhav", "Bhosale", "Pawar", "Mane", "Gaikwad", "Kulkarni",
]

VILLAGES = [
    "Karad", "Satara", "Kolhapur", "Sangli", "Yavatmal", "Wardha", "Nagpur", "Nashik", "Pune", "Nanded",
]

LAND_TYPES = [
    "Residential plot near main road",
    "Agricultural land with irrigation access",
    "Commercial plot in market area",
    "Open plot for future housing",
    "Farmland near canal line",
    "Residential land near school",
    "Agricultural field with borewell",
    "Plot near highway junction",
    "Mixed-use land parcel",
    "Village boundary land parcel",
]


def make_owner() -> str:
    return f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"


def make_plot_number() -> str:
    base = random.randint(1, 99)
    suffix = random.choice(["A", "B", "C", "D", "E", "F"])
    return f"{base}/{suffix}"


def make_survey_number(i: int) -> str:
    return str(1000 + i)


def make_land_map() -> str:
    x = round(random.uniform(73.0, 74.5), 6)
    y = round(random.uniform(18.0, 20.0), 6)
    w = round(random.uniform(0.001, 0.01), 6)
    h = round(random.uniform(0.001, 0.01), 6)

    polygon = [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
        [x, y],
    ]

    return json.dumps(
        {
            "type": "Polygon",
            "coordinates": [polygon],
        }
    )


def seed():
    db = SessionLocal()
    try:
        users = db.query(User).all()
        created_by_ids = [u.id for u in users] or [None]

        existing_ids = {row[0] for row in db.query(LandRecord.record_id).all()}

        added = 0
        for i in range(1, 101):
            record_id = f"LR-{1000 + i}"
            if record_id in existing_ids:
                continue

            owner_name = make_owner()
            plot_number = make_plot_number()
            survey_number = make_survey_number(i)
            village = random.choice(VILLAGES)
            land_type = random.choice(LAND_TYPES)
            status = random.choice(["pending", "rejected"])
            land_map = make_land_map()
            ring = json.loads(land_map)["coordinates"][0][:-1]
            longitude = sum(point[0] for point in ring) / len(ring)
            latitude = sum(point[1] for point in ring) / len(ring)

            land = LandRecord(
                record_id=record_id,
                owner_name=owner_name,
                plot_number=plot_number,
                survey_number=survey_number,
                description=f"{land_type} located in {village}.",
                land_map=land_map,
                latitude=latitude,
                longitude=longitude,
                status=status,
                blockchain_hash=None,
                created_by=random.choice(created_by_ids),
            )

            db.add(land)
            added += 1

        db.commit()
        print(f"Seed complete. Added {added} land records.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()