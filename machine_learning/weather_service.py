
import json
import gzip
import pandas as pd
import time
import threading

from urllib.request import urlopen, Request
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError
from datetime import datetime, timezone, timedelta


# Kuching, Sarawak coordinates
LATITUDE = 1.5533
LONGITUDE = 110.3592

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"

VISUAL_CROSSING_URL = (
    "https://weather.visualcrossing.com/"
    "VisualCrossingWebServices/rest/services/timeline"
)

# Cache settings
CACHE_DURATION = 1800  # 30 minutes
RETRY_DELAY = 60

_weather_cache = None
_weather_cache_time = 0
_retry_after_until = 0

_weather_lock = threading.Lock()


# Retrieve weather data from Open-Meteo
def get_open_meteo_data():

    params = {
        "latitude": LATITUDE,
        "longitude": LONGITUDE,
        "hourly": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "wind_speed_10m"
        ),
        "daily": "precipitation_sum",
        "temperature_unit": "celsius",
        "wind_speed_unit": "ms",
        "precipitation_unit": "mm",
        "timezone": "Asia/Kuching",
        "past_days": 15,
        "forecast_days": 7
    }

    url = OPEN_METEO_URL + "?" + urlencode(params)

    with urlopen(url, timeout=30) as response:
        data = json.load(response)

    data["weather_source"] = "Open-Meteo"

    return data


# Retrieve backup weather data from Visual Crossing
def get_visual_crossing_data():

    malaysia_timezone = timezone(timedelta(hours=8))

    today = datetime.now(malaysia_timezone).date()

    start_date = today - timedelta(days=15)
    end_date = today + timedelta(days=6)

    location = f"{LATITUDE},{LONGITUDE}"

    params = {
        "unitGroup": "metric",
        "include": "days",
        "elements": (
            "datetime,temp,humidity,windspeed,precip"
        ),
        "contentType": "json"
    }

    url = (
        f"{VISUAL_CROSSING_URL}/"
        f"{location}/"
        f"{start_date}/{end_date}?"
        f"{urlencode(params)}"
    )

    request = Request(
        url,
        headers={
            "Accept-Encoding": "gzip"
        }
    )

    with urlopen(request, timeout=60) as response:

        response_data = response.read()

        if response.headers.get(
            "Content-Encoding", ""
        ).lower() == "gzip":

            response_data = gzip.decompress(response_data)

    visual_data = json.loads(
        response_data.decode("utf-8")
    )

    days = visual_data.get("days", [])

    if len(days) < 22:
        raise ValueError(
            "Visual Crossing returned incomplete daily weather data"
        )

    # Convert backup data into the existing Open-Meteo format
    hourly_data = {
        "time": [],
        "temperature_2m": [],
        "relative_humidity_2m": [],
        "wind_speed_10m": []
    }

    daily_data = {
        "time": [],
        "precipitation_sum": []
    }

    for day in days:

        date = day["datetime"]

        # One daily average record is sufficient for daily grouping
        hourly_data["time"].append(
            date + "T12:00:00"
        )

        hourly_data["temperature_2m"].append(
            float(day["temp"])
        )

        hourly_data["relative_humidity_2m"].append(
            float(day["humidity"])
        )

        # Convert Visual Crossing km/h into m/s
        hourly_data["wind_speed_10m"].append(
            float(day["windspeed"]) / 3.6
        )

        daily_data["time"].append(date)

        daily_data["precipitation_sum"].append(
            float(day["precip"])
        )

    result = {
        "hourly": hourly_data,
        "daily": daily_data,
        "weather_source": "Visual Crossing"
    }

    print("Weather data retrieved from Visual Crossing.")

    return result


# Retrieve weather data with automatic fallback
def get_weather_data():

    global _weather_cache
    global _weather_cache_time
    global _retry_after_until

    with _weather_lock:

        current_time = time.monotonic()

        # Reuse cached weather data
        if (
            _weather_cache is not None
            and current_time - _weather_cache_time < CACHE_DURATION
        ):

            print("Using cached weather data.")

            return _weather_cache

        # Check whether Open-Meteo is still rate-limited
        if current_time < _retry_after_until:

            remaining_time = int(
                _retry_after_until - current_time
            ) + 1

            print(
                "Open-Meteo is temporarily rate-limited. "
                "Using backup weather API."
            )

            primary_available = False

        else:

            remaining_time = 0
            primary_available = True

        # Try primary weather provider
        if primary_available:

            try:

                data = get_open_meteo_data()

                _weather_cache = data
                _weather_cache_time = time.monotonic()
                _retry_after_until = 0

                print("Weather data retrieved from Open-Meteo.")

                return data

            except HTTPError as error:

                print(
                    f"Open-Meteo HTTP error: {error.code}"
                )

                # Record the retry period after HTTP 429
                if error.code == 429:

                    retry_after = error.headers.get(
                        "Retry-After"
                    )

                    try:
                        retry_seconds = int(retry_after)
                    except (TypeError, ValueError):
                        retry_seconds = RETRY_DELAY

                    _retry_after_until = (
                        time.monotonic()
                        + max(retry_seconds, RETRY_DELAY)
                    )

            except (URLError, TimeoutError, OSError) as error:

                print(
                    f"Open-Meteo connection failed: {error}"
                )

        # Use backup provider
        try:

            data = get_visual_crossing_data()

            _weather_cache = data
            _weather_cache_time = time.monotonic()

            print(
                "Backup weather provider is active."
            )

            return data

        except Exception as error:

            print(
                f"Visual Crossing backup failed: {error}"
            )

            raise URLError(
                "Both Open-Meteo and Visual Crossing "
                "failed to retrieve weather data."
            )


# Prepare weather data
def prepare_weather_data(data):

    # Convert daily weather data
    hourly = pd.DataFrame(data["hourly"])

    hourly["date"] = pd.to_datetime(
        hourly["time"]
    ).dt.normalize()

    # Calculate daily averages
    daily_weather = hourly.groupby("date")[
        [
            "temperature_2m",
            "relative_humidity_2m",
            "wind_speed_10m"
        ]
    ].mean()

    # Prepare daily rainfall data
    daily_rainfall = pd.DataFrame(data["daily"])

    daily_rainfall["date"] = pd.to_datetime(
        daily_rainfall["time"]
    )

    daily_rainfall = daily_rainfall.set_index("date")

    # Combine daily weather and rainfall
    combined = daily_weather.join(
        daily_rainfall[["precipitation_sum"]]
    )

    # Get today's date in Malaysia
    malaysia_timezone = timezone(timedelta(hours=8))

    today = pd.Timestamp(
        datetime.now(malaysia_timezone).date()
    )

    # Separate recent weather and forecast
    recent_weather = combined[
        combined.index < today
    ].tail(15)

    forecast = daily_rainfall[
        daily_rainfall.index >= today
    ].head(7)

    # Check data completeness
    if len(recent_weather) != 15:
        raise ValueError("Insufficient recent weather data")

    if recent_weather.isnull().any().any():
        raise ValueError("Recent weather data is incomplete")

    if len(forecast) != 7:
        raise ValueError("Incomplete seven-day forecast")

    if forecast["precipitation_sum"].isnull().any():
        raise ValueError("Missing rainfall forecast values")

    return recent_weather, forecast


# Test the weather service
if __name__ == "__main__":

    print("=== KUCHING WEATHER SERVICE ===")

    print("\nRetrieving weather data...")

    data = get_weather_data()

    print("\nWeather source:", data["weather_source"])

    recent_weather, forecast = prepare_weather_data(data)

    print("\n=== RECENT 15-DAY WEATHER DATA ===")
    print(recent_weather.round(2).to_string())

    print("\n=== LATEST COMPLETED DAY ===")
    print(recent_weather.iloc[-1].round(2))

    print("\n=== 7-DAY RAINFALL FORECAST ===")
    print(
        forecast[["precipitation_sum"]]
        .round(2)
        .to_string()
    )

    print("\nWeather data retrieved successfully!")
