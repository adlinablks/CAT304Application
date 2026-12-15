
-- KWIFT Module 03: Authorities Locator
-- Initial seed data and location coordinates
-- Reference date: 6 December 2026

BEGIN;

-- ==========================================
-- 1. LOCAL AUTHORITIES
-- ==========================================

INSERT INTO public.authorities_locations
(
    name, category, area, address, hours,
    contact, status, latitude, longitude
)
SELECT *
FROM (
    VALUES
    (
        'Dewan Bandaraya Kuching Utara (DBKU)',
        'authority',
        'Petra Jaya',
        'Bukit Siol, Jalan Semariang, Petra Jaya, 93050 Kuching, Sarawak',
        'Contact office to confirm operating hours',
        '082-512200',
        'Not verified',
        1.5878000,
        110.3414000
    ),
    (
        'Majlis Bandaraya Kuching Selatan (MBKS)',
        'authority',
        'Padungan',
        'Jalan Padungan, 93675 Kuching, Sarawak',
        'Mon-Thu: 8am-1pm, 2pm-5pm; Fri: 8am-11.45am, 2.15pm-5pm',
        '082-354200',
        'Not verified',
        1.5503904,
        110.3637332
    ),
    (
        'Jabatan Kerja Raya Sarawak (JKR)',
        'authority',
        'Kuching',
        'Wisma Saberkas, Jalan Tun Abang Haji Openg, 93582 Kuching, Sarawak',
        'Mon-Thu: 8am-1pm, 2pm-5pm; Fri: 8am-11.45am, 2.15pm-5pm',
        '082-203100 / 082-203101',
        'Not verified',
        1.53709,
        110.34011
    ),
    (
        'Jabatan Pengairan dan Saliran Sarawak (JPS)',
        'authority',
        'Kuching',
        'Wisma Saberkas, Jalan Tun Abang Haji Openg, 93626 Kuching, Sarawak',
        'Mon-Fri: 8am-5pm; confirm counter hours',
        '082-243241',
        'Not verified',
        1.53709,
        110.34011
    ),
    (
        'Jabatan Bomba dan Penyelamat Malaysia Sarawak',
        'authority',
        'Tabuan Jaya',
        'Jalan Setia Raja, Tabuan Jaya, 93350 Kuching, Sarawak',
        'Operations centre: 24 hours',
        '082-365994 / 082-362160',
        'Not verified',
        NULL::double precision,
        NULL::double precision
    )
) AS seed
(
    name, category, area, address, hours,
    contact, status, latitude, longitude
)
WHERE NOT EXISTS (
    SELECT 1
    FROM public.authorities_locations AS existing
    WHERE existing.name = seed.name
);


-- ==========================================
-- 2. WATER SUPPLY PROVIDERS
-- ==========================================

-- These are water supply agencies.
-- They are not confirmed water collection centres.

-- Official sources:
-- https://sarawakwater.com/
-- https://jbalb.sarawak.gov.my/web/subpage/webpage_view/113

-- Approximate mapped premises coordinates:
-- https://mapcarta.com/W102488973
-- https://mapcarta.com/W272513685

INSERT INTO public.authorities_locations
(
    name, category, area, address, hours,
    contact, status, latitude, longitude
)
SELECT *
FROM (
    VALUES
    (
        'Sarawak Water - Southern Region',
        'water_provider',
        'Batu Lintang',
        'Jalan Batu Lintang, 93200 Kuching, Sarawak',
        'Customer service counter relocated to UTC Kuching on 1 July 2026. Contact provider before visiting.',
        '1-300-88-2020',
        'Not verified',
        1.53543,
        110.34919
    ),
    (
        'Jabatan Bekalan Air Luar Bandar (JBALB) Sarawak',
        'water_provider',
        'Jalan Simpang Tiga',
        'Mezzanine and Level 1, Bangunan ST3, No. 55, Jalan Simpang Tiga, 93350 Kuching, Sarawak',
        'Office: Mon-Thu 8am-1pm, 2pm-5pm; Fri 8am-11.45am, 2.15pm-5pm; Careline: 24/7',
        '082-262211 (Careline) / 082-263000 (General)',
        'Not verified',
        1.53605,
        110.35586
    )
) AS seed
(
    name, category, area, address, hours,
    contact, status, latitude, longitude
)
WHERE NOT EXISTS (
    SELECT 1
    FROM public.authorities_locations AS existing
    WHERE existing.name = seed.name
);


-- ==========================================
-- 3. RECLASSIFY EXISTING WATER PROVIDER
-- ==========================================

UPDATE public.authorities_locations
SET category = 'water_provider'
WHERE name = 'Sarawak Water - Southern Region'
AND category = 'authority';


-- ==========================================
-- 4. UPDATE JKR AND JPS COORDINATES
-- ==========================================

-- Both agencies share the same office building.

UPDATE public.authorities_locations
SET latitude = 1.53709,
    longitude = 110.34011
WHERE name IN (
    'Jabatan Kerja Raya Sarawak (JKR)',
    'Jabatan Pengairan dan Saliran Sarawak (JPS)'
)
AND latitude IS NULL
AND longitude IS NULL;


-- ==========================================
-- 5. UPDATE SARAWAK WATER COORDINATES
-- ==========================================

UPDATE public.authorities_locations
SET latitude = 1.53543,
    longitude = 110.34919
WHERE name = 'Sarawak Water - Southern Region'
AND category = 'water_provider'
AND latitude IS NULL
AND longitude IS NULL;


-- ==========================================
-- 6. UPDATE JBALB COORDINATES
-- ==========================================

UPDATE public.authorities_locations
SET latitude = 1.53605,
    longitude = 110.35586
WHERE name = 'Jabatan Bekalan Air Luar Bandar (JBALB) Sarawak'
AND category = 'water_provider'
AND latitude IS NULL
AND longitude IS NULL;


-- ==========================================
-- 7. UPDATE SARAWAK WATER SERVICE INFORMATION
-- ==========================================

-- Customer service counter relocation:
-- https://dayakdaily.com/sarawak-water-customer-service-counter-to-relocate-to-service-sarawak-centre-kuching-on-july-1/

UPDATE public.authorities_locations
SET hours = 'Customer service counter relocated to UTC Kuching on 1 July 2026. Contact provider before visiting.'
WHERE name = 'Sarawak Water - Southern Region'
AND category = 'water_provider'
AND hours = 'Contact provider to confirm service hours';


COMMIT;
