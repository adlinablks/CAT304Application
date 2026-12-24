
import json
import pandas as pd
import time
import threading

from urllib.request import urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError
from datetime import datetime, timezone, timedelta

# Kuching, Sarawak coordinates
LATITUDE = 1.5533
LONGITUDE = 110.3592

API_URL = "https://api.open-meteo.com/v1/forecast"

# Cache settings
CACHE_DURATION = 600  # 10 minutes
RETRY_DELAY = 60  # Default waiting time after HTTP 429

_weather_cache = None
_weather_cache_time = 0
_retry_after_until = 0

_weather_lock = threading.Lock()


# Retrieve weather data
def get_weather_data():

    global _weather_cache
    global _weather_cache_time
    global _retry_after_until

    # Prevent multiple requests from fetching weather simultaneously
    with _weather_lock:

        current_time = time.monotonic()

        # Return cached weather data if it is still valid
        if (
            _weather_cache is not None
            and current_time - _weather_cache_time < CACHE_DURATION
        ):
            print("Using cached weather data.")
            return _weather_cache

        # Avoid repeatedly calling Open-Meteo after HTTP 429
        if current_time < _retry_after_until:

            remaining_time = int(
                _retry_after_until - current_time
            ) + 1

            raise URLError(
                f"Weather API rate limit reached. "
                f"Please try again in {remaining_time} seconds."
            )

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

        url = API_URL + "?" + urlencode(params)

        try:

            with urlopen(url, timeout=30) as response:
                data = json.load(response)

            # Save successful response in cache
            _weather_cache = data
            _weather_cache_time = time.monotonic()
            _retry_after_until = 0

            print("Weather data retrieved from Open-Meteo.")

            return data

        except HTTPError as error:

            # Handle Open-Meteo rate limiting
            if error.code == 429:

                retry_after = error.headers.get("Retry-After")

                try:
                    retry_seconds = int(retry_after)
                except (TypeError, ValueError):
                    retry_seconds = RETRY_DELAY

                # Do not retry earlier than the requested waiting period
                _retry_after_until = (
                    time.monotonic() + max(retry_seconds, RETRY_DELAY)
                )

                print(
                    "Open-Meteo rate limit reached. "
                    f"Retry after {max(retry_seconds, RETRY_DELAY)} seconds."
                )

            raise


# Prepare weather data
def prepare_weather_data(data):

    # Convert hourly weather data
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
    print("Data source: Open-Meteo")
