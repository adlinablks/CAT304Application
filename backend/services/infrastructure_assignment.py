# Supported infrastructure report categories
ALLOWED_CATEGORIES = [
    "Landslide",
    "Burst Pipe",
    "Drainage Issues",
    "Broken Culvert",
    "Damaged River Bank",
    "Silt Accumulation",
    "Poor Water Supply Quality",
    "Other"
]


# Authority IDs from the shared authorities_locations table
JPS = 2
JKR = 3
DBKU = 4
MBKS = 5
SARAWAK_WATER = 6
JBALB = 8


# Organisations eligible for infrastructure maintenance
MAINTENANCE_AUTHORITY_IDS = (
    JPS,
    JKR,
    DBKU,
    MBKS,
    SARAWAK_WATER,
    JBALB
)


# Category-based authority assignment rules
CATEGORY_AUTHORITY_MAP = {
    "Landslide": (
        JKR,
        DBKU,
        MBKS
    ),

    "Burst Pipe": (
        SARAWAK_WATER,
        JBALB
    ),

    "Drainage Issues": (
        JPS,
        DBKU,
        MBKS
    ),

    "Broken Culvert": (
        JPS,
        JKR,
        DBKU,
        MBKS
    ),

    "Damaged River Bank": (
        JPS,
    ),

    "Silt Accumulation": (
        JPS,
        DBKU,
        MBKS
    ),

    "Poor Water Supply Quality": (
        SARAWAK_WATER,
        JBALB
    ),

    "Other": MAINTENANCE_AUTHORITY_IDS
}


# Return eligible authority IDs for a report category
def get_eligible_authority_ids(category):

    # Support previously verified reports with the old category
    if category == "Poor Water Quality":
        category = "Poor Water Supply Quality"

    return CATEGORY_AUTHORITY_MAP.get(category, ())


# Check whether an authority is eligible for a report
def is_eligible_authority(category, authority_id):

    return authority_id in get_eligible_authority_ids(category)