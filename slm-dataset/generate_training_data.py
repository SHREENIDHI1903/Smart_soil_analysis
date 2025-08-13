#!/usr/bin/env python3
"""
generate_training_data.py
Generates a JSONL file with synthetic instruction->response pairs for soil/material
recommendations. Includes all Indian states+UTs and one city from ~120 countries.

Usage:
    python generate_training_data.py --n 200
Output:
    data/train.jsonl
"""

import json
import random
import os
import argparse
from datetime import datetime

random.seed(42)

INDIAN_STATES_UTS = [
    # 28 states
    "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat",
    "Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh",
    "Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab",
    "Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand",
    "West Bengal",
    # 8 UTs
    "Andaman and Nicobar Islands","Chandigarh","Dadra and Nagar Haveli and Daman and Diu",
    "Delhi","Jammu and Kashmir","Ladakh","Lakshadweep","Puducherry"
]

# Representative city per country (120+). You can expand later.
COUNTRY_CITY_PAIRS = [
    ("United States","New York"),("United Kingdom","London"),("Canada","Toronto"),
    ("Australia","Sydney"),("Germany","Berlin"),("France","Paris"),("Spain","Madrid"),
    ("Italy","Rome"),("Netherlands","Amsterdam"),("Sweden","Stockholm"),
    ("Norway","Oslo"),("Finland","Helsinki"),("Denmark","Copenhagen"),("Switzerland","Zurich"),
    ("Austria","Vienna"),("Belgium","Brussels"),("Portugal","Lisbon"),("Ireland","Dublin"),
    ("Poland","Warsaw"),("Czech Republic","Prague"),("Greece","Athens"),("Turkey","Istanbul"),
    ("Russia","Moscow"),("Ukraine","Kyiv"),("Romania","Bucharest"),("Bulgaria","Sofia"),
    ("Hungary","Budapest"),("Slovakia","Bratislava"),("Slovenia","Ljubljana"),
    ("Croatia","Zagreb"),("Serbia","Belgrade"),("Bosnia and Herzegovina","Sarajevo"),
    ("Albania","Tirana"),("North Macedonia","Skopje"),("Montenegro","Podgorica"),
    ("Belarus","Minsk"),("Estonia","Tallinn"),("Latvia","Riga"),("Lithuania","Vilnius"),
    ("Iceland","Reykjavik"),("New Zealand","Auckland"),("Japan","Tokyo"),("South Korea","Seoul"),
    ("China","Shanghai"),("Taiwan","Taipei"),("Hong Kong","Hong Kong"),("Singapore","Singapore"),
    ("Malaysia","Kuala Lumpur"),("Indonesia","Jakarta"),("Philippines","Manila"),("Thailand","Bangkok"),
    ("Vietnam","Ho Chi Minh City"),("Cambodia","Phnom Penh"),("Laos","Vientiane"),("Myanmar","Yangon"),
    ("Sri Lanka","Colombo"),("Nepal","Kathmandu"),("Bhutan","Thimphu"),("Maldives","Malé"),
    ("Pakistan","Karachi"),("Bangladesh","Dhaka"),("Afghanistan","Kabul"),("Iran","Tehran"),
    ("Iraq","Baghdad"),("Saudi Arabia","Riyadh"),("United Arab Emirates","Dubai"),
    ("Qatar","Doha"),("Bahrain","Manama"),("Oman","Muscat"),("Kuwait","Kuwait City"),
    ("Egypt","Cairo"),("South Africa","Johannesburg"),("Nigeria","Lagos"),("Kenya","Nairobi"),
    ("Ethiopia","Addis Ababa"),("Ghana","Accra"),("Senegal","Dakar"),("Morocco","Casablanca"),
    ("Algeria","Algiers"),("Tunisia","Tunis"),("Libya","Tripoli"),("Sudan","Khartoum"),
    ("Uganda","Kampala"),("Tanzania","Dar es Salaam"),("Angola","Luanda"),("Mozambique","Maputo"),
    ("Zimbabwe","Harare"),("Zambia","Lusaka"),("Botswana","Gaborone"),("Namibia","Windhoek"),
    ("Madagascar","Antananarivo"),("Cameroon","Yaoundé"),("Ivory Coast","Abidjan"),
    ("DR Congo","Kinshasa"),("Republic of Congo","Brazzaville"),("Portugal","Porto"),
    ("Mexico","Mexico City"),("Brazil","São Paulo"),("Argentina","Buenos Aires"),
    ("Chile","Santiago"),("Peru","Lima"),("Colombia","Bogotá"),("Venezuela","Caracas"),
    ("Ecuador","Quito"),("Bolivia","La Paz"),("Paraguay","Asunción"),("Uruguay","Montevideo"),
    ("Costa Rica","San José"),("Panama","Panama City"),("Cuba","Havana"),("Dominican Republic","Santo Domingo"),
    ("Jamaica","Kingston"),("Trinidad and Tobago","Port of Spain"),("Honduras","Tegucigalpa"),
    ("El Salvador","San Salvador"),("Guatemala","Guatemala City")
]

SOIL_TYPES = ["Clay", "Sandy", "Loam", "Silt", "Peaty", "Chalky"]

# heuristic ranges by soil type (ph mean, moisture mean)
SOIL_CHARACTERISTICS = {
    "Clay": {"ph": (5.0, 7.0), "moisture": (25, 55)},
    "Sandy": {"ph": (6.0, 8.0), "moisture": (5, 25)},
    "Loam": {"ph": (6.0, 7.5), "moisture": (10, 40)},
    "Silt": {"ph": (5.5, 7.5), "moisture": (15, 45)},
    "Peaty": {"ph": (4.5, 6.5), "moisture": (40, 80)},
    "Chalky": {"ph": (7.5, 8.5), "moisture": (5, 25)}
}

# generic cost-class baselines by country-income bracket (very approximate)
COST_BASE = {
    "high": {"min": 3000, "max": 7000},    # INR/sq.ft equivalent for high cost countries/cities
    "medium": {"min": 1500, "max": 3500},
    "low": {"min": 700, "max": 1600}
}

# helper utilities
def sample_float(a, b, nd=1):
    return round(random.uniform(a, b), nd)

def choose_cost_class(location_name):
    # heuristic: capitals/large cities -> medium/high, small towns -> low/medium
    low_keywords = ["islands", "isle", "village", "town"]
    loc = location_name.lower()
    # USA/Europe/Australia/Japan etc -> medium/high
    high_countries = ["united states","united kingdom","canada","australia","germany","france","switzerland","norway","sweden","denmark","netherlands","japan","south korea","singapore"]
    for c in high_countries:
        if c in loc:
            return "high"
    # otherwise pick medium with some chance
    return random.choices(["low","medium","high"], [0.2,0.6,0.2])[0]

def synthesize_recommendation(soil_type, ph, moisture, temp, rainfall, location):
    # Simple engineering heuristics for recommendations.
    materials = []
    foundation = "Shallow foundation (strip/isolated)"
    cost_class = "medium"
    rationale_parts = []

    if soil_type == "Clay":
        materials = ["Stabilized CSEB (compressed earth blocks) with lime", "Fly-ash bricks"]
        if moisture > 35:
            foundation = "Raft foundation with waterproofing and good drainage"
            rationale_parts.append("High moisture + clayey soil -> use raft foundation to distribute loads and prevent differential settlement.")
        else:
            foundation = "Strip foundation with soil stabilization"
            rationale_parts.append("Clay requires stabilization to reduce swelling and shrinkage.")
    elif soil_type == "Sandy":
        materials = ["Hollow concrete blocks", "RCC columns with lightweight masonry"]
        foundation = "Isolated footings or shallow strip foundations with compaction"
        rationale_parts.append("Sandy soil drains well; use footings with compaction.")
    elif soil_type == "Loam":
        materials = ["Burnt clay bricks", "Reinforced masonry"]
        foundation = "Shallow strip foundation with proper compaction and drainage"
        rationale_parts.append("Loam is balanced; normal shallow foundations suffice with drainage.")
    elif soil_type == "Silt":
        materials = ["Stabilized masonry units", "RCC elements"]
        foundation = "Raft or pile foundation depending on load & moisture"
        rationale_parts.append("Silty soils can be compressible; consider raft or piles if moisture high.")
    elif soil_type == "Peaty":
        materials = ["Lightweight materials, engineered fills", "Raised plinths, treated timber for temporary"]
        foundation = "Pile foundation or deep foundations"
        rationale_parts.append("Peaty soils are highly compressible and organic; deep foundations recommended.")
    elif soil_type == "Chalky":
        materials = ["Standard masonry or AAC blocks", "Concrete elements"]
        foundation = "Shallow foundations; ensure chemical compatibility"
        rationale_parts.append("Chalky soils are alkaline; consider material compatibility and shallow foundations.")

    # pH-based tweaks
    if ph < 5.5:
        rationale_parts.append("Low pH suggests acidity—use corrosion-resistant reinforcement and consider lime stabilization.")
    elif ph > 8.0:
        rationale_parts.append("High pH (alkaline) — check material compatibility, cement hydration may be affected.")

    # rainfall / temp considerations
    if rainfall > 1200:
        rationale_parts.append("High annual rainfall: include prolonged drainage, damp-proofing and raised plinths.")
    if temp and temp > 35:
        rationale_parts.append("High temperature: consider thermal expansion, UV-stable exterior finishes.")

    # cost class heuristic
    if "indian" in location.lower() or any(st.lower() in location.lower() for st in INDIAN_STATES_UTS):
        cost_class = random.choice(["low","medium"])  # India tends to low/medium baseline in INR
    else:
        # approximate by country economic bracket from location string
        if any(x in location.lower() for x in ["united states","canada","uk","germany","france","australia","sweden","norway","switzerland","netherlands","japan","korea","singapore"]):
            cost_class = "high"
        else:
            cost_class = random.choices(["low","medium","high"], [0.25,0.6,0.15])[0]

    base = COST_BASE[cost_class]
    # jitter inside the base range:
    min_cost = random.randint(int(base["min"]*0.9), int(base["min"]*1.1))
    max_cost = random.randint(int(base["max"]*0.9), int(base["max"]*1.1))
    # ensure sensible bounds
    if min_cost > max_cost:
        min_cost, max_cost = max_cost, min_cost+100

    # compose textual output
    out_lines = []
    out_lines.append("Materials: " + "; ".join(materials) + ".")
    out_lines.append("Foundation: " + foundation + ".")
    out_lines.append(f"Estimated cost: ₹{min_cost}–₹{max_cost} per sq.ft (approx, {cost_class}).")
    out_lines.append("Rationale: " + " ".join(rationale_parts))

    output_text = " ".join(out_lines)
    return output_text, cost_class, min_cost, max_cost

def generate_example(location_label):
    # location_label: e.g., "Bengaluru, Karnataka, India" or "London, United Kingdom"
    # Choose soil
    soil = random.choice(SOIL_TYPES)
    ph_low, ph_high = SOIL_CHARACTERISTICS[soil]["ph"]
    moisture_low, moisture_high = SOIL_CHARACTERISTICS[soil]["moisture"]

    # sample values
    ph = sample_float(ph_low, ph_high, 1)
    moisture = sample_float(moisture_low, moisture_high, 1)

    # heuristics for temp/rainfall ranges by broad region keywords
    loc_lower = location_label.lower()
    if any(x in loc_lower for x in ["india","bengaluru","chennai","mumbai","delhi","kolkata","hyderabad","pune","bangalore"]):
        temp = sample_float(20, 34, 1)
        rainfall = sample_float(600, 2000, 0)
    elif any(x in loc_lower for x in ["sydney","australia","auckland"]):
        temp = sample_float(10, 26, 1)
        rainfall = sample_float(500, 1400, 0)
    elif any(x in loc_lower for x in ["london","paris","germany","sweden","norway","finland"]):
        temp = sample_float(4, 20, 1)
        rainfall = sample_float(500, 1200, 0)
    elif any(x in loc_lower for x in ["new york","canada","toronto","usa","mexico"]):
        temp = sample_float(-2, 28, 1)
        rainfall = sample_float(600, 1400, 0)
    elif any(x in loc_lower for x in ["dubai","riyadh","doha","kuwait"]):
        temp = sample_float(25, 42, 1)
        rainfall = sample_float(10, 200, 0)
    elif any(x in loc_lower for x in ["nairobi","lagos","accra","cairo"]):
        temp = sample_float(20, 34, 1)
        rainfall = sample_float(200, 1000, 0)
    else:
        temp = sample_float(10, 30, 1)
        rainfall = sample_float(200, 1600, 0)

    # compose instruction and generate output using heuristics
    instruction = (
        f"Given soilType={soil}, pH={ph}, moisture={moisture}%, temperature={temp}°C, "
        f"rainfall={int(rainfall)}mm, location={location_label}, suggest construction materials, foundation type, "
        f"an approximate cost per sq.ft (INR) and a short rationale."
    )

    output_text, cost_class, min_cost, max_cost = synthesize_recommendation(soil, ph, moisture, temp, rainfall, location_label)

    example = {
        "instruction": instruction,
        "input": "",
        "output": output_text,
        "meta": {
            "soilType": soil,
            "ph": ph,
            "moisture": moisture,
            "temperature": temp,
            "rainfall_annual_mm": int(rainfall),
            "location_label": location_label,
            "cost_class": cost_class,
            "cost_min": min_cost,
            "cost_max": max_cost,
            "generated_at": datetime.utcnow().isoformat() + "Z"
        }
    }

    return example

def main(n_examples=200, out_path="data/train.jsonl"):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    examples = []

    # include 1 example for each Indian state/UT
    for st in INDIAN_STATES_UTS:
        loc_label = f"{st}, India"
        examples.append(generate_example(loc_label))

    # include one city per country from the list
    for country, city in COUNTRY_CITY_PAIRS:
        loc_label = f"{city}, {country}"
        examples.append(generate_example(loc_label))

    # now fill remaining examples by sampling randomly from list above
    pool = [e["meta"]["location_label"] for e in examples]
    while len(examples) < n_examples:
        chosen = random.choice(pool)
        examples.append(generate_example(chosen))

    # write to jsonl
    with open(out_path, "w", encoding="utf-8") as f:
        for e in examples:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")

    print(f"Wrote {len(examples)} examples to {out_path}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--n", type=int, default=200, help="Total number of examples to generate")
    parser.add_argument("--out", type=str, default="data/train.jsonl", help="Output JSONL path")
    args = parser.parse_args()
    main(n_examples=args.n, out_path=args.out)
